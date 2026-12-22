import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { CharacterAnimationState, CharacterAssetConfig } from '../../assets/registry';

interface ProceduralCharacterProps {
  config: CharacterAssetConfig;
  animationState: CharacterAnimationState;
  scale?: number;
}

/**
 * Stylized real-time 3D procedural avatar with articulated limbs, glowing visor,
 * archetype-specific armor/crown/weapon, and smooth animation states
 * (`idle`, `ready`, `move`, `capture`, `victory`, `defeat`, `emote`).
 *
 * Automatically rendered whenever `config.modelUrl` is omitted or fails to load.
 */
export function ProceduralCharacter({
  config,
  animationState,
  scale = 1,
}: ProceduralCharacterProps) {
  const rootRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Group>(null);
  const weaponRef = useRef<THREE.Group>(null);

  const { palette, archetype } = config;
  const finalScale = scale * config.scale;

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    const lerpSpeed = Math.min(1, dt * 8);

    const root = rootRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    const halo = haloRef.current;
    const weapon = weaponRef.current;

    if (!root || !torso || !head || !leftArm || !rightArm) return;

    // Target pose transforms per animation state
    let rootY = 0;
    let torsoPitch = 0;
    let torsoYaw = 0;
    let headYaw = Math.sin(t * 0.7) * 0.14;
    let leftArmX = 0.08 + Math.sin(t * 1.8) * 0.04;
    let leftArmZ = 0.18;
    let rightArmX = -0.1 + Math.cos(t * 1.8) * 0.05;
    let rightArmZ = -0.18;

    switch (animationState) {
      case 'idle': {
        rootY = Math.sin(t * 2.1) * 0.035;
        torsoPitch = Math.sin(t * 1.4) * 0.025;
        break;
      }
      case 'ready': {
        rootY = 0.04 + Math.sin(t * 4.5) * 0.025;
        torsoPitch = 0.08;
        torsoYaw = -0.22;
        headYaw = 0.22;
        leftArmX = -0.65;
        leftArmZ = 0.42;
        rightArmX = -1.05;
        rightArmZ = -0.25;
        break;
      }
      case 'emote': {
        rootY = Math.abs(Math.sin(t * 5.2)) * 0.14;
        torsoYaw = Math.sin(t * 4.2) * 0.35;
        headYaw = -torsoYaw * 0.5;
        leftArmX = -1.6 + Math.sin(t * 7) * 0.25;
        leftArmZ = 0.55;
        rightArmX = -1.8 + Math.cos(t * 7) * 0.25;
        rightArmZ = -0.55;
        break;
      }
      case 'capture': {
        rootY = 0.06;
        torsoPitch = 0.22;
        torsoYaw = Math.sin(t * 12) * 0.45;
        rightArmX = -1.75 + Math.sin(t * 14) * 0.65;
        rightArmZ = -0.35;
        leftArmX = -0.6;
        leftArmZ = 0.45;
        break;
      }
      case 'victory': {
        rootY = 0.1 + Math.abs(Math.sin(t * 4.5)) * 0.22;
        torsoPitch = -0.06;
        torsoYaw = Math.sin(t * 2.2) * 0.22;
        leftArmX = -2.35 + Math.sin(t * 6) * 0.15;
        leftArmZ = 0.38;
        rightArmX = -2.45 + Math.cos(t * 6) * 0.15;
        rightArmZ = -0.38;
        break;
      }
      case 'defeat': {
        rootY = -0.12;
        torsoPitch = 0.32;
        headYaw = Math.sin(t * 0.6) * 0.08;
        leftArmX = 0.35;
        leftArmZ = 0.08;
        rightArmX = 0.35;
        rightArmZ = -0.08;
        break;
      }
      case 'move': {
        rootY = Math.abs(Math.sin(t * 8)) * 0.08;
        torsoPitch = 0.12;
        leftArmX = Math.sin(t * 8) * 0.45;
        rightArmX = -Math.sin(t * 8) * 0.45;
        break;
      }
    }

    root.position.y += (rootY - root.position.y) * lerpSpeed;
    torso.rotation.x += (torsoPitch - torso.rotation.x) * lerpSpeed;
    torso.rotation.y += (torsoYaw - torso.rotation.y) * lerpSpeed;
    head.rotation.y += (headYaw - head.rotation.y) * lerpSpeed;
    leftArm.rotation.x += (leftArmX - leftArm.rotation.x) * lerpSpeed;
    leftArm.rotation.z += (leftArmZ - leftArm.rotation.z) * lerpSpeed;
    rightArm.rotation.x += (rightArmX - rightArm.rotation.x) * lerpSpeed;
    rightArm.rotation.z += (rightArmZ - rightArm.rotation.z) * lerpSpeed;

    if (halo) {
      halo.rotation.y = t * (animationState === 'ready' || animationState === 'victory' ? 2.4 : 0.9);
      halo.rotation.z = Math.sin(t * 1.4) * 0.25;
    }
    if (weapon) {
      weapon.rotation.y = Math.sin(t * 2.5) * 0.12;
    }
  });

  const isHeavy = archetype === 'shadow-rook';
  const torsoWidth = isHeavy ? 0.86 : archetype === 'neon-queen' ? 0.56 : 0.68;

  return (
    <group
      ref={rootRef}
      scale={finalScale}
      position={config.positionOffset}
      rotation={config.rotationOffset}
    >
      {/* Boots & Legs */}
      <group position={[-0.2, 0.52, 0]}>
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[0.12, 0.58, 6, 12]} />
          <meshStandardMaterial color={palette.secondary} metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.42, 0.05]} castShadow>
          <boxGeometry args={[0.24, 0.18, 0.36]} />
          <meshStandardMaterial color={palette.primary} metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.34, 0.19]}>
          <boxGeometry args={[0.18, 0.04, 0.04]} />
          <meshStandardMaterial
            color={palette.emissive}
            emissive={palette.emissive}
            emissiveIntensity={2.2}
          />
        </mesh>
      </group>

      <group position={[0.2, 0.52, 0]}>
        <mesh castShadow receiveShadow>
          <capsuleGeometry args={[0.12, 0.58, 6, 12]} />
          <meshStandardMaterial color={palette.secondary} metalness={0.65} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.42, 0.05]} castShadow>
          <boxGeometry args={[0.24, 0.18, 0.36]} />
          <meshStandardMaterial color={palette.primary} metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.34, 0.19]}>
          <boxGeometry args={[0.18, 0.04, 0.04]} />
          <meshStandardMaterial
            color={palette.emissive}
            emissive={palette.emissive}
            emissiveIntensity={2.2}
          />
        </mesh>
      </group>

      {/* Waist / Belt */}
      <mesh position={[0, 0.96, 0]} castShadow>
        <cylinderGeometry args={[torsoWidth * 0.44, torsoWidth * 0.48, 0.2, 8]} />
        <meshStandardMaterial color={palette.secondary} metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.96, torsoWidth * 0.32]}>
        <boxGeometry args={[0.22, 0.1, 0.08]} />
        <meshStandardMaterial
          color={palette.accent}
          emissive={palette.emissive}
          emissiveIntensity={2.0}
        />
      </mesh>

      {/* Upper Body & Articulated Torso */}
      <group ref={torsoRef} position={[0, 1.05, 0]}>
        {/* Chestplate */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[torsoWidth * 0.55, torsoWidth * 0.4, 0.78, 8]} />
          <meshStandardMaterial color={palette.primary} metalness={0.72} roughness={0.24} />
        </mesh>

        {/* Glowing Reactor Core */}
        <mesh position={[0, 0.46, torsoWidth * 0.34]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial
            color={palette.emissive}
            emissive={palette.emissive}
            emissiveIntensity={3.2}
          />
        </mesh>

        {/* Holographic Cape / Back Fins */}
        <mesh position={[0, 0.25, -0.34]} rotation={[0.16, 0, 0]}>
          <boxGeometry args={[torsoWidth * 0.85, 1.15, 0.04]} />
          <meshStandardMaterial
            color={palette.secondary}
            emissive={palette.accent}
            emissiveIntensity={0.45}
            transparent
            opacity={0.86}
            metalness={0.5}
            roughness={0.2}
          />
        </mesh>

        {/* Left Shoulder + Arm */}
        <group ref={leftArmRef} position={[-(torsoWidth * 0.65), 0.7, 0]}>
          {/* Pauldron */}
          <mesh castShadow>
            {isHeavy ? (
              <boxGeometry args={[0.38, 0.34, 0.38]} />
            ) : (
              <dodecahedronGeometry args={[0.2, 0]} />
            )}
            <meshStandardMaterial color={palette.primary} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.095, 0.46, 6, 10]} />
            <meshStandardMaterial color={palette.secondary} metalness={0.6} roughness={0.3} />
          </mesh>
          {/* Energy Shield for Shadow Rook */}
          {archetype === 'shadow-rook' && (
            <mesh position={[-0.18, -0.38, 0.14]} rotation={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.34, 0.34, 0.05, 6]} />
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.emissive}
                emissiveIntensity={1.6}
                transparent
                opacity={0.75}
              />
            </mesh>
          )}
        </group>

        {/* Right Shoulder + Arm + Archetype Weapon */}
        <group ref={rightArmRef} position={[torsoWidth * 0.65, 0.7, 0]}>
          <mesh castShadow>
            {isHeavy ? (
              <boxGeometry args={[0.38, 0.34, 0.38]} />
            ) : (
              <dodecahedronGeometry args={[0.2, 0]} />
            )}
            <meshStandardMaterial color={palette.primary} metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.34, 0]} castShadow>
            <capsuleGeometry args={[0.095, 0.46, 6, 10]} />
            <meshStandardMaterial color={palette.secondary} metalness={0.6} roughness={0.3} />
          </mesh>

          {/* Signature Weapon */}
          <group ref={weaponRef} position={[0.04, -0.64, 0.24]} rotation={[Math.PI * 0.42, 0, 0]}>
            {archetype === 'cyber-knight' && (
              <>
                <mesh position={[0, 0, 0]}>
                  <cylinderGeometry args={[0.04, 0.04, 0.28, 8]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                  <boxGeometry args={[0.28, 0.05, 0.08]} />
                  <meshStandardMaterial color={palette.accent} metalness={0.8} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.74, 0]}>
                  <boxGeometry args={[0.07, 1.12, 0.025]} />
                  <meshStandardMaterial
                    color={palette.emissive}
                    emissive={palette.emissive}
                    emissiveIntensity={3.4}
                  />
                </mesh>
              </>
            )}

            {archetype === 'neon-queen' && (
              <>
                <mesh position={[0, 0.45, 0]}>
                  <cylinderGeometry args={[0.03, 0.035, 1.45, 10]} />
                  <meshStandardMaterial color={palette.secondary} metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh position={[0, 1.24, 0]}>
                  <octahedronGeometry args={[0.16, 0]} />
                  <meshStandardMaterial
                    color={palette.emissive}
                    emissive={palette.emissive}
                    emissiveIntensity={3.8}
                  />
                </mesh>
              </>
            )}

            {archetype === 'shadow-rook' && (
              <>
                <mesh position={[0, 0.35, 0]}>
                  <cylinderGeometry args={[0.045, 0.045, 1.1, 8]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
                </mesh>
                <mesh position={[0, 0.96, 0]}>
                  <boxGeometry args={[0.36, 0.24, 0.26]} />
                  <meshStandardMaterial
                    color={palette.primary}
                    emissive={palette.emissive}
                    emissiveIntensity={1.5}
                    metalness={0.75}
                    roughness={0.2}
                  />
                </mesh>
              </>
            )}

            {archetype === 'solar-bishop' && (
              <>
                <mesh position={[0, 0.48, 0]}>
                  <cylinderGeometry args={[0.03, 0.03, 1.5, 10]} />
                  <meshStandardMaterial color={palette.accent} metalness={0.85} roughness={0.18} />
                </mesh>
                <mesh position={[0, 1.28, 0]}>
                  <torusGeometry args={[0.16, 0.035, 8, 24]} />
                  <meshStandardMaterial
                    color={palette.emissive}
                    emissive={palette.emissive}
                    emissiveIntensity={3.6}
                  />
                </mesh>
              </>
            )}
          </group>
        </group>

        {/* Head & Archetype Crest / Crown */}
        <group ref={headRef} position={[0, 1.02, 0]}>
          <mesh castShadow>
            <dodecahedronGeometry args={[0.25, 1]} />
            <meshStandardMaterial color={palette.primary} metalness={0.78} roughness={0.18} />
          </mesh>

          {/* Neon Visor */}
          <mesh position={[0, 0.02, 0.2]}>
            <boxGeometry args={[0.3, 0.09, 0.1]} />
            <meshStandardMaterial
              color={palette.visor}
              emissive={palette.visor}
              emissiveIntensity={3.5}
            />
          </mesh>

          {/* Archetype Crown / Helmet Crest */}
          {archetype === 'cyber-knight' && (
            <mesh position={[0, 0.28, -0.02]} rotation={[-0.28, 0, 0]}>
              <boxGeometry args={[0.07, 0.38, 0.42]} />
              <meshStandardMaterial
                color={palette.emissive}
                emissive={palette.emissive}
                emissiveIntensity={2.8}
              />
            </mesh>
          )}

          {archetype === 'neon-queen' && (
            <group position={[0, 0.28, 0]}>
              <mesh>
                <torusGeometry args={[0.24, 0.03, 8, 24]} />
                <meshStandardMaterial
                  color={palette.emissive}
                  emissive={palette.emissive}
                  emissiveIntensity={3.2}
                />
              </mesh>
              {[0, 1, 2, 3, 4].map((idx) => {
                const angle = (idx / 5) * Math.PI * 2;
                return (
                  <mesh
                    key={idx}
                    position={[Math.cos(angle) * 0.2, 0.12, Math.sin(angle) * 0.2]}
                  >
                    <coneGeometry args={[0.045, 0.18, 4]} />
                    <meshStandardMaterial
                      color={palette.visor}
                      emissive={palette.visor}
                      emissiveIntensity={3}
                    />
                  </mesh>
                );
              })}
            </group>
          )}

          {archetype === 'shadow-rook' && (
            <group position={[0, 0.24, 0]}>
              {[-0.16, 0, 0.16].map((xOffset, idx) => (
                <mesh key={idx} position={[xOffset, 0.06, 0]}>
                  <boxGeometry args={[0.1, 0.16, 0.28]} />
                  <meshStandardMaterial
                    color={palette.secondary}
                    emissive={palette.emissive}
                    emissiveIntensity={1.2}
                  />
                </mesh>
              ))}
            </group>
          )}

          {archetype === 'solar-bishop' && (
            <mesh position={[0, 0.34, 0]}>
              <coneGeometry args={[0.16, 0.42, 6]} />
              <meshStandardMaterial
                color={palette.accent}
                emissive={palette.emissive}
                emissiveIntensity={1.8}
                metalness={0.7}
                roughness={0.2}
              />
            </mesh>
          )}
        </group>

        {/* Orbiting Energy Aura Ring */}
        <group ref={haloRef} position={[0, 0.52, -0.05]}>
          <mesh rotation={[Math.PI * 0.42, 0.2, 0]}>
            <torusGeometry args={[0.78, 0.015, 8, 48]} />
            <meshStandardMaterial
              color={palette.emissive}
              emissive={palette.emissive}
              emissiveIntensity={2.6}
              transparent
              opacity={0.75}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
