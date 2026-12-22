import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import {
  CHARACTER_REGISTRY,
  getBoardThemeById,
  getCharacterById,
  type CharacterAnimationState,
} from '../assets/registry';
import { CustomCharacterModel } from '../components/three/CustomModelLoader';
import { MatchHUD } from '../components/hud/MatchHUD';
import { useChessStore } from '../engine/chessStore';
import {
  sampleSpecialAnimationFrame,
  type SpecialAnimationEvent,
} from '../engine/specialAnimations';

const WHITE_CHAMPION_X = -4.05;
const BLACK_CHAMPION_X = 4.05;
const CHAMPION_Z = 0.25;

interface ChampionPedestalProps {
  x: number;
  accentColor: string;
  isActiveTurn: boolean;
}

function ChampionPedestal({ x, accentColor, isActiveTurn }: ChampionPedestalProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (isActiveTurn ? 1.15 : 0.3);
    }
    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = isActiveTurn ? 0.14 + Math.sin(t * 4) * 0.04 : 0.04;
      mat.opacity += (targetOpacity - mat.opacity) * 0.12;
    }
  });

  return (
    <group position={[x, 0, CHAMPION_Z]}>
      {/* Metallic pedestal */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.18, 1.35, 0.16, 32]} />
        <meshStandardMaterial color="#0b1122" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Active turn neon halo ring */}
      <mesh ref={ringRef} position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.12, isActiveTurn ? 0.045 : 0.025, 12, 40]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isActiveTurn ? 3.2 : 1.1}
        />
      </mesh>

      {/* Subtle holographic vertical energy column */}
      <mesh ref={beamRef} position={[0, 1.35, 0]}>
        <cylinderGeometry args={[1.02, 1.12, 2.5, 24, 1, true]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface ChampionVFXBurstProps {
  event: SpecialAnimationEvent | null;
}

/**
 * 3D particle explosion + shockwave ring + aura pillar erupting around
 * the active 3D champion during captures, checks, castling, promotions, and checkmate.
 */
function ChampionVFXBurst({ event }: ChampionVFXBurstProps) {
  const maxParticles = 80;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pillarRef = useRef<THREE.Mesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const velocities = useMemo(() => {
    return Array.from({ length: maxParticles }, (_, idx) => {
      const angle = (idx / maxParticles) * Math.PI * 2 + (idx % 7) * 0.29;
      const radial = 1.4 + ((idx * 17) % 10) * 0.38;
      const vertical = 1.5 + ((idx * 13) % 9) * 0.42;
      return {
        vx: Math.cos(angle) * radial,
        vy: vertical,
        vz: Math.sin(angle) * radial,
        rot: ((idx % 5) - 2) * 4.2,
        scale: 0.06 + (idx % 4) * 0.03,
      };
    });
  }, []);

  useFrame(() => {
    if (!event) {
      if (meshRef.current) meshRef.current.visible = false;
      if (ringRef.current) ringRef.current.visible = false;
      if (pillarRef.current) pillarRef.current.visible = false;
      return;
    }

    const sample = sampleSpecialAnimationFrame(event, performance.now());
    const cx = event.actorColor === 'w' ? WHITE_CHAMPION_X : BLACK_CHAMPION_X;
    const cz = CHAMPION_Z;
    const simT = (sample.elapsed / 1000) * (sample.inFreezeFrame ? 0.14 : 0.78);
    const activeCount = Math.min(maxParticles, event.preset.particleCount);

    if (meshRef.current) {
      meshRef.current.visible = true;
      for (let i = 0; i < maxParticles; i += 1) {
        if (i >= activeCount) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          meshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const v = velocities[i];
        const px = cx + v.vx * simT;
        const py = Math.max(0.18, 1.35 + v.vy * simT - 3.4 * simT * simT);
        const pz = cz + v.vz * simT;
        const fade = Math.max(0, 1 - sample.progress * 1.05);
        dummy.position.set(px, py, pz);
        dummy.rotation.set(v.rot * simT, v.rot * simT * 0.7, 0);
        dummy.scale.setScalar(v.scale * fade);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
      }
      meshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (ringRef.current) {
      ringRef.current.visible = true;
      ringRef.current.position.set(cx, 0.22, cz);
      const scale = 0.6 + sample.progress * 4.2;
      ringRef.current.scale.set(scale, scale, 1);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - sample.progress) * 0.9);
      mat.color.set(event.preset.particleColor);
    }

    if (pillarRef.current) {
      pillarRef.current.visible = true;
      pillarRef.current.position.set(cx, 2.2, cz);
      const radiusScale = 0.8 + Math.sin(sample.progress * Math.PI) * 0.5;
      pillarRef.current.scale.set(radiusScale, 1, radiusScale);
      const mat = pillarRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(sample.progress * Math.PI) * 0.35;
      mat.color.set(event.preset.flashColor);
    }
  });

  const color = event?.preset.particleColor ?? '#f43f5e';

  return (
    <>
      <instancedMesh ref={meshRef} args={[undefined, undefined, maxParticles]} visible={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={3.4}
          roughness={0.2}
          metalness={0.5}
        />
      </instancedMesh>

      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.75, 0.98, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={pillarRef} visible={false}>
        <cylinderGeometry args={[1.05, 1.05, 4.4, 24, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/**
 * Live 3D Versus Stage displaying the two 3D player avatars flanking the central
 * 2D chessboard, with dramatic camera close-ups during special animations.
 */
function Champions3DStage() {
  const { camera } = useThree();

  const turn = useChessStore((s) => s.turn);
  const matchStatus = useChessStore((s) => s.matchStatus);
  const winner = useChessStore((s) => s.winner);
  const movingPieceAnim = useChessStore((s) => s.movingPieceAnim);
  const activeSpecialAnimation = useChessStore((s) => s.activeSpecialAnimation);
  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);
  const completeActiveSpecialAnimation = useChessStore((s) => s.completeActiveSpecialAnimation);
  const clearMovingPieceAnim = useChessStore((s) => s.clearMovingPieceAnim);

  const boardTheme = getBoardThemeById(selectedBoardThemeId);
  const playerChar = getCharacterById(selectedCharacterId);
  const opponentChar = useMemo(() => {
    return (
      CHARACTER_REGISTRY.find((c) => c.id !== selectedCharacterId) ?? CHARACTER_REGISTRY[1]
    );
  }, [selectedCharacterId]);

  const chromaticOffsetRef = useRef(new THREE.Vector2(0.0005, 0.0005));
  const defaultCamPos = useMemo(() => new THREE.Vector3(0, 2.05, 8.2), []);
  const defaultLookAt = useMemo(() => new THREE.Vector3(0, 1.38, 0), []);
  const currentLookAt = useRef(new THREE.Vector3(0, 1.38, 0));
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);

  // Automatically clear transient move-reaction pose once move duration completes
  useEffect(() => {
    if (!movingPieceAnim) return;
    const timer = window.setTimeout(() => {
      clearMovingPieceAnim();
    }, Math.max(420, movingPieceAnim.durationMs + 180));
    return () => window.clearTimeout(timer);
  }, [movingPieceAnim, clearMovingPieceAnim]);

  // Live animation states for White (Left) & Black (Right) 3D players
  const whitePose: CharacterAnimationState = useMemo(() => {
    if (matchStatus !== 'PLAYING') {
      if (winner === 'w') return 'victory';
      if (winner === 'b') return 'defeat';
      return 'idle';
    }
    if (activeSpecialAnimation) {
      if (activeSpecialAnimation.actorColor === 'w') {
        return activeSpecialAnimation.preset.characterClip;
      }
      if (
        activeSpecialAnimation.trigger === 'capture' ||
        activeSpecialAnimation.trigger === 'check'
      ) {
        return 'defeat';
      }
    }
    if (movingPieceAnim?.color === 'w') {
      return movingPieceAnim.isCapture ? 'capture' : 'move';
    }
    return turn === 'w' ? 'ready' : 'idle';
  }, [activeSpecialAnimation, matchStatus, movingPieceAnim, turn, winner]);

  const blackPose: CharacterAnimationState = useMemo(() => {
    if (matchStatus !== 'PLAYING') {
      if (winner === 'b') return 'victory';
      if (winner === 'w') return 'defeat';
      return 'idle';
    }
    if (activeSpecialAnimation) {
      if (activeSpecialAnimation.actorColor === 'b') {
        return activeSpecialAnimation.preset.characterClip;
      }
      if (
        activeSpecialAnimation.trigger === 'capture' ||
        activeSpecialAnimation.trigger === 'check'
      ) {
        return 'defeat';
      }
    }
    if (movingPieceAnim?.color === 'b') {
      return movingPieceAnim.isCapture ? 'capture' : 'move';
    }
    return turn === 'b' ? 'ready' : 'idle';
  }, [activeSpecialAnimation, matchStatus, movingPieceAnim, turn, winner]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const lerpSpeed = Math.min(1, dt * 6.5);

    // 1. Special Animation Close-Up on the Active 3D Champion
    if (activeSpecialAnimation) {
      const sample = sampleSpecialAnimationFrame(activeSpecialAnimation, performance.now());
      if (sample.isFinished) {
        completeActiveSpecialAnimation();
        chromaticOffsetRef.current.set(0.0005, 0.0005);
        return;
      }

      const isWhiteActor = activeSpecialAnimation.actorColor === 'w';
      const champX = isWhiteActor ? WHITE_CHAMPION_X : BLACK_CHAMPION_X;
      const sideBias = isWhiteActor ? 0.95 : -0.95;
      const sweep = Math.sin(sample.progress * Math.PI) * 0.65;

      desiredCamPos.set(champX + sideBias + sweep * (isWhiteActor ? 1 : -1), 1.92, 3.65);
      desiredLookAt.set(champX, 1.52, CHAMPION_Z);

      camera.position.lerp(desiredCamPos, Math.min(1, dt * 8));
      if (sample.currentShake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * sample.currentShake;
        camera.position.y += (Math.random() - 0.5) * sample.currentShake;
      }
      currentLookAt.current.lerp(desiredLookAt, Math.min(1, dt * 9));
      camera.lookAt(currentLookAt.current);

      chromaticOffsetRef.current.set(sample.currentChromatic, sample.currentChromatic * 0.6);
      return;
    }

    // 2. Checkmate Victory Spotlight on the Winning 3D Player
    if (matchStatus === 'CHECKMATE' && winner && winner !== 'draw') {
      const t = clock.getElapsedTime();
      const champX = winner === 'w' ? WHITE_CHAMPION_X : BLACK_CHAMPION_X;
      desiredCamPos.set(champX + Math.sin(t * 0.7) * 1.4, 2.0, 4.1);
      desiredLookAt.set(champX, 1.5, CHAMPION_Z);

      camera.position.lerp(desiredCamPos, Math.min(1, dt * 3));
      currentLookAt.current.lerp(desiredLookAt, Math.min(1, dt * 3.5));
      camera.lookAt(currentLookAt.current);
      chromaticOffsetRef.current.set(0.0009, 0.0006);
      return;
    }

    // 3. Default Balanced Versus Framing (Left 3D Player | 2D Board | Right 3D Player)
    const subtleFloatX = Math.sin(clock.getElapsedTime() * 0.35) * 0.12;
    desiredCamPos.set(defaultCamPos.x + subtleFloatX, defaultCamPos.y, defaultCamPos.z);

    camera.position.lerp(desiredCamPos, lerpSpeed);
    currentLookAt.current.lerp(defaultLookAt, lerpSpeed);
    camera.lookAt(currentLookAt.current);
    chromaticOffsetRef.current.lerp(new THREE.Vector2(0.0004, 0.0004), Math.min(1, dt * 6));
  });

  return (
    <>
      <color attach="background" args={[boardTheme.fogColor]} />
      <fog attach="fog" args={[boardTheme.fogColor, 10, 32]} />

      {/* Arena Rim Lighting */}
      <ambientLight intensity={0.44} color="#dbeafe" />
      <spotLight
        position={[-6, 7.5, 5]}
        angle={0.5}
        penumbra={0.65}
        intensity={turn === 'w' ? 135 : 65}
        color={boardTheme.frameAccent}
        castShadow
      />
      <spotLight
        position={[6, 7.5, 5]}
        angle={0.5}
        penumbra={0.65}
        intensity={turn === 'b' ? 135 : 65}
        color="#c084fc"
        castShadow
      />
      <pointLight position={[0, 4.5, -3]} intensity={25} color="#38bdf8" distance={16} />

      {/* Holographic Arena Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[52, 52]} />
        <meshStandardMaterial color="#060a16" metalness={0.78} roughness={0.3} />
      </mesh>
      <gridHelper args={[44, 44, boardTheme.gridColor, '#131d3b']} position={[0, 0.01, 0]} />

      {/* Background Neon Pillars */}
      {[-6.5, -2.6, 2.6, 6.5].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, -5.8]}>
          <mesh position={[0, 3.6, 0]}>
            <boxGeometry args={[0.34, 7.2, 0.34]} />
            <meshStandardMaterial color="#0b1328" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 3.6, 0.18]}>
            <boxGeometry args={[0.06, 6.5, 0.04]} />
            <meshStandardMaterial
              color={idx < 2 ? boardTheme.frameAccent : '#c084fc'}
              emissive={idx < 2 ? boardTheme.frameAccent : '#c084fc'}
              emissiveIntensity={2.2}
            />
          </mesh>
        </group>
      ))}

      {/* LEFT 3D CHAMPION (WHITE PLAYER) */}
      <ChampionPedestal
        x={WHITE_CHAMPION_X}
        accentColor={boardTheme.frameAccent}
        isActiveTurn={matchStatus === 'PLAYING' && turn === 'w'}
      />
      <group position={[WHITE_CHAMPION_X, 0.16, CHAMPION_Z]} rotation={[0, 0.42, 0]}>
        <CustomCharacterModel config={playerChar} animationState={whitePose} scale={1.12} />
      </group>

      {/* RIGHT 3D CHAMPION (BLACK OPPONENT / AI) */}
      <ChampionPedestal
        x={BLACK_CHAMPION_X}
        accentColor="#c084fc"
        isActiveTurn={matchStatus === 'PLAYING' && turn === 'b'}
      />
      <group position={[BLACK_CHAMPION_X, 0.16, CHAMPION_Z]} rotation={[0, -0.42, 0]}>
        <CustomCharacterModel config={opponentChar} animationState={blackPose} scale={1.12} />
      </group>

      {/* Special Animation 3D Particle Burst & Shockwave on Active Champion */}
      <ChampionVFXBurst event={activeSpecialAnimation} />

      <ContactShadows position={[0, 0.02, 0]} opacity={0.5} scale={18} blur={2.3} far={4} />
      <Sparkles
        count={65}
        scale={[14, 6, 10]}
        position={[0, 2.5, -1]}
        size={2.1}
        speed={0.45}
        color={boardTheme.frameAccent}
      />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.88} intensity={1.05} />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={chromaticOffsetRef.current}
          radialModulation={false}
          modulationOffset={0.15}
        />
        <Vignette eskil={false} offset={0.22} darkness={0.58} />
      </EffectComposer>
    </>
  );
}

/**
 * Hybrid Match Arena:
 * - Playable 2D chessboard centered with Chess.com HUD (clocks, SAN history, captures, promotion)
 * - Live 3D player champions flanking the board on holographic pedestals with real-time reactions
 *   and close-up 3D special animation cutscenes.
 */
export function MatchArenaScene() {
  const tickClock = useChessStore((s) => s.tickClock);
  const matchStatus = useChessStore((s) => s.matchStatus);

  // High-precision 100ms clock tick
  useEffect(() => {
    if (matchStatus !== 'PLAYING') return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      tickClock(delta);
    }, 100);
    return () => window.clearInterval(id);
  }, [matchStatus, tickClock]);

  return (
    <div className="relative w-full h-full bg-[#070b18] overflow-hidden">
      {/* Live 3D WebGL Stage for Both Player Champions */}
      <div className="absolute inset-0 z-0">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 2.05, 8.2], fov: 42, near: 0.1, far: 80 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Champions3DStage />
        </Canvas>
      </div>

      {/* Centered 2D Chessboard + Chess.com Match HUD */}
      <MatchHUD />
    </div>
  );
}
