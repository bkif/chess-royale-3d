import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { AnimatePresence, motion } from 'framer-motion';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import * as THREE from 'three';
import {
  getBoardThemeById,
  getCharacterById,
  getPieceSkinById,
} from '../assets/registry';
import { ChessPieceMesh } from '../components/three/ChessPieceMesh';
import { CustomCharacterModel } from '../components/three/CustomModelLoader';
import { useChessStore } from '../engine/chessStore';
import { soundEngine } from '../engine/soundEngine';

const INTRO_DURATION = 7.2;

interface ShotDefinition {
  id: number;
  start: number;
  end: number;
  headline: string;
  subline: string;
  accent: string;
}

const EDIT_SHOTS: ShotDefinition[] = [
  {
    id: 0,
    start: 0,
    end: 1.4,
    headline: 'ROIS CONTRE ROIS',
    subline: 'ARÈNE TACTIQUE 1V1',
    accent: '#38bdf8',
  },
  {
    id: 1,
    start: 1.4,
    end: 2.8,
    headline: 'CHAQUE COUP COMPTE',
    subline: 'VITESSE • PRÉCISION • CONTRÔLE',
    accent: '#a855f7',
  },
  {
    id: 2,
    start: 2.8,
    end: 4.1,
    headline: 'BRISEZ LA DÉFENSE',
    subline: 'CAPTURE EN APPROCHE',
    accent: '#f43f5e',
  },
  {
    id: 3,
    start: 4.1,
    end: 5.5,
    headline: 'IMPACT FATAL',
    subline: 'SLOW-MOTION CINÉMATIQUE',
    accent: '#fb7185',
  },
  {
    id: 4,
    start: 5.5,
    end: INTRO_DURATION,
    headline: 'CHESSROYALE 3D',
    subline: 'SAISON 01 • EDITION ARENA',
    accent: '#facc15',
  },
];

interface ShardData {
  dir: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  scale: number;
}

interface Intro3DStageProps {
  onShotChange: (shotIndex: number) => void;
  onProgress: (progress: number, flashIntensity: number) => void;
  onFinish: () => void;
}

function Intro3DStage({ onShotChange, onProgress, onFinish }: Intro3DStageProps) {
  const { camera } = useThree();
  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const selectedPieceSkinId = useChessStore((s) => s.selectedPieceSkinId);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);

  const character = getCharacterById(selectedCharacterId);
  const pieceSkin = getPieceSkinById(selectedPieceSkinId);
  const boardTheme = getBoardThemeById(selectedBoardThemeId);

  const elapsedRef = useRef(0);
  const lastShotRef = useRef(-1);
  const finishedRef = useRef(false);

  const attackerRef = useRef<THREE.Group>(null);
  const victimRef = useRef<THREE.Group>(null);
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const chromaticOffsetRef = useRef(new THREE.Vector2(0.001, 0.001));

  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const shardCount = 44;
  const shards = useMemo<ShardData[]>(() => {
    return Array.from({ length: shardCount }, (_, idx) => {
      const angle = (idx / shardCount) * Math.PI * 2 + (idx % 5) * 0.25;
      const lift = 0.6 + ((idx * 17) % 10) * 0.18;
      const speed = 1.6 + ((idx * 13) % 7) * 0.45;
      return {
        dir: new THREE.Vector3(Math.cos(angle) * speed, lift * speed * 0.65, Math.sin(angle) * speed),
        rotSpeed: new THREE.Vector3(
          ((idx % 5) - 2) * 3.5,
          ((idx % 7) - 3) * 3.2,
          ((idx % 3) - 1) * 4,
        ),
        scale: 0.08 + (idx % 4) * 0.035,
      };
    });
  }, []);

  // Build dramatic miniature chess board tiles for the edit
  const boardTiles = useMemo(() => {
    const tiles: Array<{ x: number; z: number; light: boolean }> = [];
    for (let r = -3; r <= 3; r += 1) {
      for (let c = -3; c <= 3; c += 1) {
        tiles.push({ x: c * 1.1, z: r * 1.1, light: (r + c) % 2 === 0 });
      }
    }
    return tiles;
  }, []);

  useFrame((_, rawDelta) => {
    if (finishedRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    if (t >= INTRO_DURATION) {
      finishedRef.current = true;
      onFinish();
      return;
    }

    // Determine active shot
    const shotIdx = EDIT_SHOTS.findIndex((s) => t >= s.start && t < s.end);
    const activeIdx = shotIdx === -1 ? EDIT_SHOTS.length - 1 : shotIdx;

    if (activeIdx !== lastShotRef.current) {
      lastShotRef.current = activeIdx;
      onShotChange(activeIdx);
      // Sync Web Audio beat hit on every hard cut
      if (activeIdx === 0) soundEngine.play('introBassHit');
      if (activeIdx === 1) soundEngine.play('introWhoosh');
      if (activeIdx === 2) soundEngine.play('introDrop');
      if (activeIdx === 3) soundEngine.play('introShatter');
      if (activeIdx === 4) soundEngine.play('introReveal');
    }

    const shot = EDIT_SHOTS[activeIdx];
    const shotProgress = Math.min(1, Math.max(0, (t - shot.start) / (shot.end - shot.start)));

    // Sharp flash decay at cut boundaries + impact moment
    let flash = Math.max(0, 1 - shotProgress * 6.5) * 0.45;
    let shakeAmt = 0.015;
    let chroma = 0.0015;

    // Camera choreography across 5 high-energy edit cuts
    if (activeIdx === 0) {
      // Shot 1: Brutal snap zoom onto the White King
      const ease = 1 - Math.pow(1 - shotProgress, 3);
      camera.position.set(
        THREE.MathUtils.lerp(4.6, 1.35, ease),
        THREE.MathUtils.lerp(2.3, 1.48, ease),
        THREE.MathUtils.lerp(5.2, 1.95, ease),
      );
      lookTarget.set(0, 1.05, 0);
      shakeAmt = (1 - ease) * 0.14;
      chroma = 0.002 + (1 - ease) * 0.006;
    } else if (activeIdx === 1) {
      // Shot 2: Low razor-sharp travelling across aligned pieces
      const xPos = THREE.MathUtils.lerp(-3.8, 3.6, shotProgress);
      camera.position.set(xPos, 0.72 + Math.sin(shotProgress * Math.PI) * 0.18, 2.25);
      lookTarget.set(xPos * 0.45, 0.65, -0.4);
      shakeAmt = 0.025;
      chroma = 0.0035;
    } else if (activeIdx === 2) {
      // Shot 3: High-tension sweep tracking the attacking White Queen lunging toward the Black King
      const angle = THREE.MathUtils.lerp(-0.95, 0.55, shotProgress);
      const radius = THREE.MathUtils.lerp(4.2, 2.5, shotProgress);
      camera.position.set(Math.sin(angle) * radius, 1.65 - shotProgress * 0.35, Math.cos(angle) * radius);
      lookTarget.set(0, 0.85, -0.4);
      shakeAmt = 0.04 + shotProgress * 0.05;
      chroma = 0.004 + shotProgress * 0.004;
    } else if (activeIdx === 3) {
      // Shot 4: Slow-motion capture impact + freeze-frame feel + heavy chromatic spike
      const slowEase = Math.pow(shotProgress, 0.55);
      const orbit = 0.4 + slowEase * 0.65;
      camera.position.set(Math.sin(orbit) * 2.7, 1.35 + slowEase * 0.25, Math.cos(orbit) * 2.7);
      lookTarget.set(0, 0.78, -0.2);
      shakeAmt = Math.max(0, 1 - shotProgress * 1.4) * 0.22;
      chroma = 0.003 + Math.sin(shotProgress * Math.PI) * 0.012;
      if (shotProgress < 0.15) flash = 0.75 * (1 - shotProgress / 0.15);
    } else {
      // Shot 5: Epic pull-back reveal with hero character + title bloom
      const ease = 1 - Math.pow(1 - shotProgress, 2.6);
      camera.position.set(
        THREE.MathUtils.lerp(-0.8, 0.2, ease),
        THREE.MathUtils.lerp(1.4, 2.65, ease),
        THREE.MathUtils.lerp(3.2, 6.8, ease),
      );
      lookTarget.set(0, 1.35, -0.8);
      shakeAmt = Math.max(0, 1 - shotProgress * 3.5) * 0.16;
      chroma = 0.0018 + Math.max(0, 1 - shotProgress * 2.5) * 0.007;
    }

    // Apply micro camera shake
    if (shakeAmt > 0.001) {
      camera.position.x += (Math.random() - 0.5) * shakeAmt;
      camera.position.y += (Math.random() - 0.5) * shakeAmt;
    }
    camera.lookAt(lookTarget);

    // Update chromatic aberration vector cleanly
    chromaticOffsetRef.current.set(chroma, chroma * 0.65);

    // Animate attacking Queen & victim Black King during shots 2 -> 4
    if (attackerRef.current && victimRef.current) {
      if (t < 2.8) {
        attackerRef.current.position.set(-2.2, 0.05, 1.4);
        attackerRef.current.rotation.set(0, 0, 0);
        victimRef.current.position.set(0, 0.05, -0.2);
        victimRef.current.rotation.set(0, 0, 0);
        victimRef.current.visible = true;
      } else if (t < 4.1) {
        const lungeP = (t - 2.8) / 1.3;
        const ease = lungeP * lungeP;
        attackerRef.current.position.set(
          THREE.MathUtils.lerp(-2.2, -0.18, ease),
          0.05 + Math.sin(lungeP * Math.PI) * 0.85,
          THREE.MathUtils.lerp(1.4, -0.1, ease),
        );
        attackerRef.current.rotation.z = -Math.sin(lungeP * Math.PI) * 0.35;
        victimRef.current.position.set(0, 0.05, -0.2);
        victimRef.current.visible = true;
      } else {
        const impactElapsed = t - 4.1;
        // Slow-motion curve for impact debris
        const slowT = impactElapsed < 1.4 ? impactElapsed * 0.42 : 0.588 + (impactElapsed - 1.4) * 1.4;
        attackerRef.current.position.set(0, 0.05, -0.2);
        attackerRef.current.rotation.set(0, slowT * 0.5, 0);
        victimRef.current.visible = impactElapsed < 0.12;
        if (victimRef.current.visible) {
          victimRef.current.rotation.z = impactElapsed * 4;
        }
      }
    }

    // Animate impact shockwave ring & shattered shards during shots 3 & 4
    const impactElapsed = t - 4.1;
    if (shockwaveRef.current) {
      if (impactElapsed >= 0 && impactElapsed < 1.8) {
        shockwaveRef.current.visible = true;
        const p = impactElapsed / 1.8;
        const s = 0.4 + p * 5.2;
        shockwaveRef.current.scale.set(s, s, 1);
        const mat = shockwaveRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.max(0, (1 - p) * 0.85);
      } else {
        shockwaveRef.current.visible = false;
      }
    }

    if (shardsRef.current) {
      if (impactElapsed >= 0) {
        shardsRef.current.visible = true;
        // Slow-motion expansion during shot 4, accelerates on reveal
        const simTime = impactElapsed < 1.4 ? impactElapsed * 0.36 : 0.504 + (impactElapsed - 1.4) * 1.1;
        for (let i = 0; i < shardCount; i += 1) {
          const s = shards[i];
          const px = s.dir.x * simTime;
          const py = Math.max(0.08, 0.65 + s.dir.y * simTime - 2.6 * simTime * simTime);
          const pz = -0.2 + s.dir.z * simTime;
          const fade = Math.max(0, 1 - impactElapsed / 2.6);
          dummyObj.position.set(px, py, pz);
          dummyObj.rotation.set(
            s.rotSpeed.x * simTime,
            s.rotSpeed.y * simTime,
            s.rotSpeed.z * simTime,
          );
          dummyObj.scale.setScalar(s.scale * fade);
          dummyObj.updateMatrix();
          shardsRef.current.setMatrixAt(i, dummyObj.matrix);
        }
        shardsRef.current.instanceMatrix.needsUpdate = true;
      } else {
        shardsRef.current.visible = false;
      }
    }

    onProgress(t / INTRO_DURATION, flash);
  });

  return (
    <>
      <color attach="background" args={['#050712']} />
      <fog attach="fog" args={['#050712', 6, 22]} />

      <ambientLight intensity={0.45} />
      <spotLight position={[5, 9, 5]} angle={0.45} penumbra={0.6} intensity={110} color="#38bdf8" castShadow />
      <spotLight position={[-6, 7, -4]} angle={0.5} penumbra={0.7} intensity={95} color="#e879f9" />
      <pointLight position={[0, 2.2, 0]} intensity={14} color="#f43f5e" distance={8} />

      {/* Dramatic reflective chessboard floor */}
      <group position={[0, 0, 0]}>
        {boardTiles.map((tile, i) => (
          <mesh key={i} position={[tile.x, -0.05, tile.z]} receiveShadow>
            <boxGeometry args={[1.06, 0.1, 1.06]} />
            <meshStandardMaterial
              color={tile.light ? boardTheme.lightSquare : boardTheme.darkSquare}
              metalness={0.55}
              roughness={0.22}
            />
          </mesh>
        ))}
        <gridHelper args={[26, 26, '#0ea5e9', '#1e1b4b']} position={[0, -0.11, 0]} />
      </group>

      {/* Supporting cinematic pieces */}
      <group position={[-2.2, 0.05, -1.1]}>
        <ChessPieceMesh type="r" color="b" skin={pieceSkin} />
      </group>
      <group position={[2.2, 0.05, -1.1]}>
        <ChessPieceMesh type="n" color="b" skin={pieceSkin} />
      </group>
      <group position={[-1.1, 0.05, 1.1]}>
        <ChessPieceMesh type="p" color="w" skin={pieceSkin} />
      </group>
      <group position={[1.1, 0.05, 1.1]}>
        <ChessPieceMesh type="b" color="w" skin={pieceSkin} />
      </group>
      <group position={[2.2, 0.05, 0]}>
        <ChessPieceMesh type="n" color="w" skin={pieceSkin} />
      </group>

      {/* Hero Attacking Piece */}
      <group ref={attackerRef} position={[-2.2, 0.05, 1.4]}>
        <ChessPieceMesh type="q" color="w" skin={pieceSkin} selected />
      </group>

      {/* Victim Black King */}
      <group ref={victimRef} position={[0, 0.05, -0.2]}>
        <ChessPieceMesh type="k" color="b" skin={pieceSkin} inCheck />
      </group>

      {/* Background Hero Character Revealed in Shot 5 */}
      <group position={[0, 0, -2.55]} scale={1.15}>
        <CustomCharacterModel config={character} animationState="ready" />
      </group>

      {/* Shockwave Ring */}
      <mesh
        ref={shockwaveRef}
        position={[0, 0.12, -0.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      >
        <ringGeometry args={[0.72, 0.96, 36]} />
        <meshBasicMaterial color="#fb7185" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Instanced Shattered Shards */}
      <instancedMesh ref={shardsRef} args={[undefined, undefined, shardCount]} visible={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#fb7185"
          emissive="#f43f5e"
          emissiveIntensity={3.2}
          roughness={0.2}
          metalness={0.6}
        />
      </instancedMesh>

      <Sparkles count={70} scale={[12, 6, 12]} size={2.6} speed={0.8} color="#38bdf8" />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.75} intensity={1.35} />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={chromaticOffsetRef.current}
          radialModulation={false}
          modulationOffset={0.15}
        />
        <Vignette eskil={false} offset={0.22} darkness={0.78} />
      </EffectComposer>
    </>
  );
}

/**
 * Full-screen cinematic "Chess Edit" introduction (~7.2s) with 5 synchronized
 * 3D camera cuts, Web Audio impact hits, kinetic typography, and instant skip.
 */
export function IntroEditScene() {
  const finishIntro = useChessStore((s) => s.finishIntro);
  const soundMuted = useChessStore((s) => s.soundMuted);
  const toggleMute = useChessStore((s) => s.toggleMute);

  const [shotIndex, setShotIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [flashOpacity, setFlashOpacity] = useState(0);

  const activeShot = EDIT_SHOTS[shotIndex] ?? EDIT_SHOTS[0];

  useEffect(() => {
    soundEngine.playIntroTrackIfConfigured();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        soundEngine.unlock();
        finishIntro();
      }
    };

    const handlePointerUnlock = () => {
      soundEngine.unlock();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerUnlock, { once: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerUnlock);
      soundEngine.stopIntroTrack();
    };
  }, [finishIntro]);

  const handleSkip = () => {
    soundEngine.unlock();
    finishIntro();
  };

  return (
    <div
      className="relative w-full h-full bg-[#050712] overflow-hidden cursor-pointer"
      onClick={handleSkip}
    >
      {/* 3D Canvas */}
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [4.6, 2.3, 5.2], fov: 46, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Intro3DStage
          onShotChange={setShotIndex}
          onProgress={(p, flash) => {
            setProgress(p);
            setFlashOpacity(flash);
          }}
          onFinish={finishIntro}
        />
      </Canvas>

      {/* Cinematic Letterbox Bars */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 sm:h-16 bg-black/95 z-10 border-b border-white/5" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-16 bg-black/95 z-10 border-t border-white/5" />

      {/* Impact Chromatic Flash Overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-75"
        style={{
          opacity: flashOpacity,
          background:
            shotIndex === 3
              ? 'radial-gradient(circle, rgba(251,113,133,0.75) 0%, rgba(15,23,42,0) 72%)'
              : 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(15,23,42,0) 70%)',
        }}
      />

      {/* Kinetic Edit Typography Overlay */}
      <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeShot.id}
            initial={{ opacity: 0, scale: shotIndex === 4 ? 1.45 : 1.22, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
          >
            <span
              className="font-display text-xs sm:text-sm tracking-[0.42em] font-bold uppercase mb-2 px-3 py-1 rounded bg-black/55 backdrop-blur-sm border border-white/15"
              style={{ color: activeShot.accent }}
            >
              {activeShot.subline}
            </span>
            <h1
              className={`font-display font-bold italic uppercase tracking-wider drop-shadow-[0_6px_30px_rgba(0,0,0,0.95)] ${
                shotIndex === 4
                  ? 'text-5xl sm:text-7xl md:text-8xl bg-gradient-to-b from-white via-amber-200 to-amber-400 bg-clip-text text-transparent'
                  : 'text-4xl sm:text-6xl md:text-7xl text-white'
              }`}
            >
              {activeShot.headline}
            </h1>
            {shotIndex === 4 && (
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, delay: 0.1 }}
                className="mt-4 h-1 w-64 sm:w-96 rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-fuchsia-500 shadow-[0_0_24px_rgba(250,204,21,0.9)]"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Top-Right Audio Toggle */}
      <div className="absolute top-3 right-5 z-40 flex items-center gap-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs font-display font-semibold tracking-wider text-slate-200 border border-white/15 backdrop-blur-md transition cursor-pointer"
        >
          {soundMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
          <span>{soundMuted ? 'MUET' : 'AUDIO'}</span>
        </button>
      </div>

      {/* Bottom Progress Bar & Discreet Skip Control */}
      <div className="absolute bottom-3 inset-x-6 z-40 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 max-w-md">
          <span className="font-mono-clock text-[11px] text-cyan-300/80 uppercase tracking-widest">
            EDIT 0{shotIndex + 1}/05
          </span>
          <div className="flex-1 h-1 bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-[width] duration-75"
              style={{ width: `${Math.min(100, progress * 100)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="flex items-center gap-2 px-4 py-1.5 rounded bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-xs font-display font-bold tracking-[0.18em] text-white/90 border border-white/20 backdrop-blur-md transition cursor-pointer"
        >
          <span>PASSER [ESPACE / CLIC]</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
