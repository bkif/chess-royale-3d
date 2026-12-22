import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Float, Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { getBoardThemeById, getCharacterById } from '../assets/registry';
import { CustomCharacterModel } from '../components/three/CustomModelLoader';
import { LobbyHUD } from '../components/hud/LobbyHUD';
import { useChessStore, type LobbyTab } from '../engine/chessStore';

interface PedestalProps {
  position: [number, number, number];
  accentColor: string;
  isMain?: boolean;
  onClick?: () => void;
}

function HolographicPedestal({
  position,
  accentColor,
  isMain = false,
  onClick,
}: PedestalProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  const plusRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (isMain ? 0.5 : -0.35);
    }
    if (plusRef.current) {
      plusRef.current.rotation.y = Math.sin(t * 1.1) * 0.35;
      plusRef.current.position.y = 1.25 + Math.sin(t * 2.2) * 0.1;
    }
  });

  const radius = isMain ? 1.28 : 0.85;

  return (
    <group position={position} onClick={onClick}>
      {/* Solid dark metallic base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius, radius * 1.15, 0.16, 32]} />
        <meshStandardMaterial color="#0b1122" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Outer neon ring */}
      <mesh ref={ringRef} position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.94, isMain ? 0.038 : 0.024, 12, 40]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isMain ? 2.8 : 1.7}
        />
      </mesh>

      {/* Translucent holographic light beam */}
      <mesh position={[0, isMain ? 0.72 : 0.5, 0]}>
        <cylinderGeometry args={[radius * 0.86, radius * 0.92, isMain ? 1.1 : 0.72, 24, 1, true]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={isMain ? 0.09 : 0.05}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Empty squad/duel slot floating '+' holographic icon */}
      {!isMain && (
        <group ref={plusRef} position={[0, 1.25, 0]}>
          <mesh>
            <boxGeometry args={[0.42, 0.09, 0.09]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={2.6}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.09, 0.42, 0.09]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={2.6}
            />
          </mesh>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.4, 0.018, 8, 28]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={1.9}
              transparent
              opacity={0.7}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

interface Lobby3DWorldProps {
  targetRotationY: number;
  lobbyTab: LobbyTab;
  onSlotClick: (slotLabel: string) => void;
}

function Lobby3DWorld({ targetRotationY, lobbyTab, onSlotClick }: Lobby3DWorldProps) {
  const { camera } = useThree();
  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);
  const lobbyCharacterPose = useChessStore((s) => s.lobbyCharacterPose);
  const isMatchmaking = useChessStore((s) => s.isMatchmaking);

  const character = getCharacterById(selectedCharacterId);
  const boardTheme = getBoardThemeById(selectedBoardThemeId);

  const turntableRef = useRef<THREE.Group>(null);
  const lookTargetRef = useRef(new THREE.Vector3(0, 1.35, 0));

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const smooth = Math.min(1, dt * 6);

    // Smooth horizontal mouse-drag turntable rotation
    if (turntableRef.current) {
      turntableRef.current.rotation.y +=
        (targetRotationY - turntableRef.current.rotation.y) * Math.min(1, dt * 10);
    }

    // Dynamic Fortnite-like camera framing per tab & matchmaking state
    let camX = 0.25;
    let camY = 1.95;
    let camZ = 5.4;
    let lookX = 0.35;
    let lookY = 1.3;

    if (lobbyTab === 'LOCKER') {
      camX = 0;
      camY = 1.72;
      camZ = 4.35;
      lookX = 0;
      lookY = 1.32;
    } else if (lobbyTab === 'LEADERBOARD') {
      camX = -1.1;
      camY = 2.4;
      camZ = 6.6;
      lookX = 0;
      lookY = 1.2;
    } else if (isMatchmaking) {
      camX = 0.15;
      camY = 1.78;
      camZ = 4.6;
      lookX = 0.2;
      lookY = 1.38;
    }

    camera.position.x += (camX - camera.position.x) * smooth;
    camera.position.y += (camY - camera.position.y) * smooth;
    camera.position.z += (camZ - camera.position.z) * smooth;

    lookTargetRef.current.x += (lookX - lookTargetRef.current.x) * smooth;
    lookTargetRef.current.y += (lookY - lookTargetRef.current.y) * smooth;
    camera.lookAt(lookTargetRef.current);
  });

  return (
    <>
      <color attach="background" args={[boardTheme.fogColor]} />
      <fog attach="fog" args={[boardTheme.fogColor, 8, 26]} />

      {/* Dramatic Fortnite-style blue / violet / cyan rim-lighting */}
      <ambientLight intensity={0.42} color="#c7d2fe" />
      <spotLight
        position={[3.5, 8.5, 5.5]}
        angle={0.45}
        penumbra={0.65}
        intensity={95}
        color="#e0f2fe"
        castShadow
      />
      {/* Left Cyan Rim Light */}
      <spotLight
        position={[-6, 4.5, -2.5]}
        angle={0.6}
        penumbra={0.8}
        intensity={130}
        color={boardTheme.frameAccent}
      />
      {/* Right Violet / Magenta Rim Light */}
      <spotLight
        position={[6, 4.5, -2.5]}
        angle={0.6}
        penumbra={0.8}
        intensity={120}
        color="#a855f7"
      />
      <pointLight position={[0, 1.2, 2.2]} intensity={8} color="#38bdf8" distance={8} />

      {/* Holographic Grid Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#070c1b" metalness={0.78} roughness={0.28} />
      </mesh>
      <gridHelper args={[42, 42, boardTheme.gridColor, '#17203d']} position={[0, 0.01, 0]} />

      {/* Background Architectural Neon Pillars */}
      {[-5.5, -2.8, 2.8, 5.5].map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, -6.8]}>
          <mesh position={[0, 3.6, 0]}>
            <boxGeometry args={[0.38, 7.2, 0.38]} />
            <meshStandardMaterial color="#0b1328" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0, 3.6, 0.2]}>
            <boxGeometry args={[0.07, 6.6, 0.04]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? boardTheme.frameAccent : '#a855f7'}
              emissive={idx % 2 === 0 ? boardTheme.frameAccent : '#a855f7'}
              emissiveIntensity={2.5}
            />
          </mesh>
        </group>
      ))}

      {/* Subtle Floating Holographic Crown Emblem in Background */}
      <Float speed={1.5} rotationIntensity={0.25} floatIntensity={0.4}>
        <mesh position={[0, 4.2, -7.2]} rotation={[0.15, 0, 0]}>
          <torusGeometry args={[2.1, 0.04, 12, 64]} />
          <meshStandardMaterial
            color={boardTheme.frameAccent}
            emissive={boardTheme.frameAccent}
            emissiveIntensity={2.0}
            transparent
            opacity={0.55}
          />
        </mesh>
      </Float>

      {/* Central Player Pedestal + Interactive Rotating Character */}
      <HolographicPedestal position={[0, 0, 0]} accentColor={boardTheme.frameAccent} isMain />
      <group ref={turntableRef} position={[0, 0.16, 0]}>
        <CustomCharacterModel
          config={character}
          animationState={isMatchmaking ? 'ready' : lobbyCharacterPose}
          scale={1.06}
        />
      </group>

      {/* Two Surrounding Empty Duel / Squad Pedestals (+) */}
      <HolographicPedestal
        position={[-2.55, 0, -0.95]}
        accentColor="#38bdf8"
        onClick={() =>
          onSlotClick('Emplacement Duel #1 vide — lancez un 1v1 vs IA ou 1v1 Local !')
        }
      />
      <HolographicPedestal
        position={[2.55, 0, -0.95]}
        accentColor="#c084fc"
        onClick={() =>
          onSlotClick('Emplacement Escouade #2 vide — prêt pour les futurs tournois en ligne.')
        }
      />

      <ContactShadows position={[0, 0.02, 0]} opacity={0.55} scale={12} blur={2.4} far={4} />
      <Sparkles
        count={85}
        scale={[14, 6, 12]}
        position={[0, 2.5, -1]}
        size={2.2}
        speed={0.45}
        color={boardTheme.frameAccent}
      />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.85} intensity={1.1} />
        <Vignette eskil={false} offset={0.24} darkness={0.62} />
      </EffectComposer>
    </>
  );
}

/**
 * Fortnite-inspired 3D Lobby with interactive mouse-drag character turntable,
 * holographic duel pedestals, rim lighting, and full gaming HUD.
 */
export function FortniteLobbyScene() {
  const lobbyTab = useChessStore((s) => s.lobbyTab);
  const [rotationY, setRotationY] = useState(0);
  const [inviteToast, setInviteToast] = useState<string | null>(null);

  const isDraggingRef = useRef(false);
  const lastXRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showInviteHint = useCallback((msg: string) => {
    setInviteToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setInviteToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    lastXRef.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    setRotationY((prev) => prev + dx * 0.012);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div
      className="relative w-full h-full bg-[#070b18] overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div className="w-full h-full cursor-grab active:cursor-grabbing">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0.25, 1.95, 5.4], fov: 44, near: 0.1, far: 70 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Lobby3DWorld
            targetRotationY={rotationY}
            lobbyTab={lobbyTab}
            onSlotClick={showInviteHint}
          />
        </Canvas>
      </div>

      <LobbyHUD onInviteHint={showInviteHint} inviteToast={inviteToast} />
    </div>
  );
}
