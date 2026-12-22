import { memo } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { CharacterAnimationState, PieceSkinConfig } from '../../assets/registry';
import { CustomPieceModel } from './CustomModelLoader';

interface ChessPieceMeshProps {
  type: PieceSymbol;
  color: Color;
  skin: PieceSkinConfig;
  selected?: boolean;
  inCheck?: boolean;
  animationState?: CharacterAnimationState;
}

/**
 * High-craft procedural 3D chess piece geometries (Pawn, Rook, Knight, Bishop, Queen, King)
 * with neon accent trims and seamless `.glb` override support via `CustomPieceModel`.
 */
export const ChessPieceMesh = memo(function ChessPieceMesh({
  type,
  color,
  skin,
  selected = false,
  inCheck = false,
  animationState = 'idle',
}: ChessPieceMeshProps) {
  const mat = color === 'w' ? skin.whiteMaterial : skin.blackMaterial;
  const accentEmissive = inCheck ? '#ef4444' : selected ? '#facc15' : mat.accentColor;
  const accentIntensity = inCheck ? 3.5 : selected ? 3.0 : 1.35;
  const pieceModelEntry = skin.models[type];

  const mainMaterial = (
    <meshStandardMaterial
      color={mat.color}
      emissive={inCheck ? '#7f1d1d' : mat.emissive}
      emissiveIntensity={inCheck ? 0.9 : 0.25}
      metalness={mat.metalness}
      roughness={mat.roughness}
    />
  );

  const trimMaterial = (
    <meshStandardMaterial
      color={accentEmissive}
      emissive={accentEmissive}
      emissiveIntensity={accentIntensity}
      metalness={0.5}
      roughness={0.2}
    />
  );

  const proceduralPiece = (
    <group>
      {/* Weighted pedestal base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.37, 0.12, 20]} />
        {mainMaterial}
      </mesh>
      {/* Glowing energy ring around base */}
      <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.29, 0.022, 8, 24]} />
        {trimMaterial}
      </mesh>

      {type === 'p' && (
        <>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.24, 0.44, 16]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.13, 0.08, 16]} />
            {trimMaterial}
          </mesh>
          <mesh position={[0, 0.74, 0]} castShadow>
            <sphereGeometry args={[0.17, 18, 16]} />
            {mainMaterial}
          </mesh>
        </>
      )}

      {type === 'r' && (
        <>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.21, 0.27, 0.64, 16]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 0.82, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.22, 0.16, 16]} />
            {mainMaterial}
          </mesh>
          {/* Battlements */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const angle = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(angle) * 0.2, 0.96, Math.sin(angle) * 0.2]}
                castShadow
              >
                <boxGeometry args={[0.09, 0.14, 0.09]} />
                {mainMaterial}
              </mesh>
            );
          })}
          <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.02, 8, 24]} />
            {trimMaterial}
          </mesh>
        </>
      )}

      {type === 'n' && (
        <group rotation={[0, color === 'w' ? Math.PI : 0, 0]}>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.27, 0.48, 14]} />
            {mainMaterial}
          </mesh>
          {/* Sculpted cyber horse neck & head */}
          <mesh position={[0, 0.68, -0.04]} rotation={[0.28, 0, 0]} castShadow>
            <boxGeometry args={[0.24, 0.44, 0.3]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 0.88, 0.14]} rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.2, 0.22, 0.36]} />
            {mainMaterial}
          </mesh>
          {/* Neon mane crest */}
          <mesh position={[0, 0.82, -0.18]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.06, 0.44, 0.1]} />
            {trimMaterial}
          </mesh>
          {/* Ears */}
          <mesh position={[-0.07, 1.04, 0.02]} castShadow>
            <coneGeometry args={[0.045, 0.15, 4]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0.07, 1.04, 0.02]} castShadow>
            <coneGeometry args={[0.045, 0.15, 4]} />
            {mainMaterial}
          </mesh>
        </group>
      )}

      {type === 'b' && (
        <>
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.27, 0.68, 18]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 0.82, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.03, 8, 20]} />
            {trimMaterial}
          </mesh>
          <mesh position={[0, 1.02, 0]} castShadow>
            <coneGeometry args={[0.2, 0.38, 16]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 1.24, 0]} castShadow>
            <sphereGeometry args={[0.07, 12, 12]} />
            {trimMaterial}
          </mesh>
        </>
      )}

      {type === 'q' && (
        <>
          <mesh position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.29, 0.82, 20]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 0.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.03, 8, 24]} />
            {trimMaterial}
          </mesh>
          <mesh position={[0, 1.12, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.16, 0.26, 12]} />
            {mainMaterial}
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const angle = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(angle) * 0.2, 1.28, Math.sin(angle) * 0.2]}
              >
                <sphereGeometry args={[0.045, 10, 10]} />
                {trimMaterial}
              </mesh>
            );
          })}
          <mesh position={[0, 1.36, 0]} castShadow>
            <octahedronGeometry args={[0.09, 0]} />
            {trimMaterial}
          </mesh>
        </>
      )}

      {type === 'k' && (
        <>
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.31, 0.92, 20]} />
            {mainMaterial}
          </mesh>
          <mesh position={[0, 1.07, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.032, 8, 24]} />
            {trimMaterial}
          </mesh>
          <mesh position={[0, 1.22, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.18, 0.24, 10]} />
            {mainMaterial}
          </mesh>
          {/* Royal Cross */}
          <mesh position={[0, 1.48, 0]} castShadow>
            <boxGeometry args={[0.075, 0.32, 0.075]} />
            {trimMaterial}
          </mesh>
          <mesh position={[0, 1.52, 0]} castShadow>
            <boxGeometry args={[0.24, 0.075, 0.075]} />
            {trimMaterial}
          </mesh>
        </>
      )}
    </group>
  );

  return (
    <CustomPieceModel
      modelUrl={pieceModelEntry?.modelUrl}
      scale={pieceModelEntry?.scale ?? 1}
      yOffset={pieceModelEntry?.yOffset ?? 0}
      animationState={animationState}
      clipMap={pieceModelEntry?.animations}
      fallback={proceduralPiece}
    />
  );
});
