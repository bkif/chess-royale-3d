import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import * as THREE from 'three';
import {
  CHARACTER_REGISTRY,
  getBoardThemeById,
  getCharacterById,
  getPieceSkinById,
  type CharacterAnimationState,
} from '../assets/registry';
import { ChessPieceMesh } from '../components/three/ChessPieceMesh';
import { CustomCharacterModel } from '../components/three/CustomModelLoader';
import { MatchHUD } from '../components/hud/MatchHUD';
import { useChessStore, type MovingPieceAnim } from '../engine/chessStore';
import {
  BOARD_ORIGIN_OFFSET,
  SQUARE_SIZE,
  getAllSquares,
  sampleSpecialAnimationFrame,
  squareToWorldPos,
  type SpecialAnimationEvent,
} from '../engine/specialAnimations';

interface BoardPieceItem {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

function CoordinateLabel({
  label,
  position,
}: {
  label: string;
  position: [number, number, number];
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 64, 64);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 32, 34);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [label]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.38, 0.38]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

interface AnimatedChessPieceProps {
  piece: BoardPieceItem;
  isSelected: boolean;
  isCheckedKing: boolean;
  movingAnim: MovingPieceAnim | null;
  onSelect: (square: Square) => void;
  onFinishMoveAnim: () => void;
}

function AnimatedChessPiece({
  piece,
  isSelected,
  isCheckedKing,
  movingAnim,
  onSelect,
  onFinishMoveAnim,
}: AnimatedChessPieceProps) {
  const selectedPieceSkinId = useChessStore((s) => s.selectedPieceSkinId);
  const skin = getPieceSkinById(selectedPieceSkinId);
  const groupRef = useRef<THREE.Group>(null);
  const completedAnimRef = useRef<number | null>(null);

  const [targetX, , targetZ] = squareToWorldPos(piece.square, 0);
  const isThisPieceMoving =
    movingAnim !== null &&
    movingAnim.to === piece.square &&
    movingAnim.color === piece.color;

  const initialPos = useMemo<[number, number, number]>(() => {
    if (isThisPieceMoving && movingAnim) {
      const [fx, , fz] = squareToWorldPos(movingAnim.from, 0);
      return [fx, 0.08, fz];
    }
    return [targetX, 0.08, targetZ];
  }, [isThisPieceMoving, movingAnim, targetX, targetZ]);

  useFrame(({ clock }) => {
    const grp = groupRef.current;
    if (!grp) return;

    if (isThisPieceMoving && movingAnim) {
      const elapsed = performance.now() - movingAnim.startedAt;
      const rawP = Math.min(1, elapsed / movingAnim.durationMs);
      // Smooth cubic ease-out
      const ease = 1 - Math.pow(1 - rawP, 3);
      const [fromX, , fromZ] = squareToWorldPos(movingAnim.from, 0);
      const arcHeight = piece.type === 'n' ? 1.15 : movingAnim.isCapture ? 0.78 : 0.35;

      grp.position.x = THREE.MathUtils.lerp(fromX, targetX, ease);
      grp.position.z = THREE.MathUtils.lerp(fromZ, targetZ, ease);
      grp.position.y = 0.08 + Math.sin(rawP * Math.PI) * arcHeight;

      if (rawP >= 1 && completedAnimRef.current !== movingAnim.startedAt) {
        completedAnimRef.current = movingAnim.startedAt;
        onFinishMoveAnim();
      }
    } else {
      const hoverLift = isSelected
        ? 0.2 + Math.sin(clock.getElapsedTime() * 5) * 0.05
        : 0.08;
      grp.position.x = targetX;
      grp.position.z = targetZ;
      grp.position.y += (hoverLift - grp.position.y) * 0.22;
    }
  });

  return (
    <group
      ref={groupRef}
      position={initialPos}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(piece.square);
      }}
    >
      <ChessPieceMesh
        type={piece.type}
        color={piece.color}
        skin={skin}
        selected={isSelected}
        inCheck={isCheckedKing}
        animationState={isThisPieceMoving ? 'move' : 'idle'}
      />
    </group>
  );
}

interface SpecialVFXBurstProps {
  event: SpecialAnimationEvent | null;
}

/**
 * Instanced particle burst + expanding shockwave ring + ascension beam
 * triggered on captures, checks, castling, promotions, and checkmates.
 */
function SpecialVFXBurst({ event }: SpecialVFXBurstProps) {
  const maxParticles = 84;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const pillarRef = useRef<THREE.Mesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const velocities = useMemo(() => {
    return Array.from({ length: maxParticles }, (_, idx) => {
      const angle = (idx / maxParticles) * Math.PI * 2 + (idx % 7) * 0.31;
      const radial = 1.4 + ((idx * 19) % 10) * 0.36;
      const vertical = 1.6 + ((idx * 11) % 9) * 0.42;
      return {
        vx: Math.cos(angle) * radial,
        vy: vertical,
        vz: Math.sin(angle) * radial,
        rot: ((idx % 5) - 2) * 4,
        baseScale: 0.06 + (idx % 4) * 0.028,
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
    const [tx, , tz] = event.worldTarget;
    const simT = (sample.elapsed / 1000) * (sample.inFreezeFrame ? 0.12 : 0.72);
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
        const px = tx + v.vx * simT;
        const py = Math.max(0.12, 0.55 + v.vy * simT - 3.6 * simT * simT);
        const pz = tz + v.vz * simT;
        const fade = Math.max(0, 1 - sample.progress * 1.05);
        dummy.position.set(px, py, pz);
        dummy.rotation.set(v.rot * simT, v.rot * simT * 0.8, 0);
        dummy.scale.setScalar(v.baseScale * fade);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
      }
      meshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (ringRef.current) {
      ringRef.current.visible = true;
      ringRef.current.position.set(tx, 0.14, tz);
      const scale = 0.35 + sample.progress * 3.8;
      ringRef.current.scale.set(scale, scale, 1);
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, (1 - sample.progress) * 0.9);
      mat.color.set(event.preset.particleColor);
    }

    if (pillarRef.current) {
      const showPillar =
        event.trigger === 'promotion' ||
        event.trigger === 'checkmate' ||
        event.trigger === 'check';
      pillarRef.current.visible = showPillar;
      if (showPillar) {
        pillarRef.current.position.set(tx, 2.4, tz);
        const width = 0.55 * (1 - sample.progress * 0.45);
        pillarRef.current.scale.set(width, 1, width);
        const mat = pillarRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(sample.progress * Math.PI) * 0.42;
        mat.color.set(event.preset.flashColor);
      }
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
        <ringGeometry args={[0.7, 0.96, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      <mesh ref={pillarRef} visible={false}>
        <cylinderGeometry args={[0.6, 0.6, 4.8, 20, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

function Arena3DContent() {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const chromaticOffsetRef = useRef(new THREE.Vector2(0.0005, 0.0005));

  const fen = useChessStore((s) => s.fen);
  const selectedSquare = useChessStore((s) => s.selectedSquare);
  const legalMoves = useChessStore((s) => s.legalMoves);
  const lastMove = useChessStore((s) => s.lastMove);
  const checkedKingSquare = useChessStore((s) => s.checkedKingSquare);
  const movingPieceAnim = useChessStore((s) => s.movingPieceAnim);
  const activeSpecialAnimation = useChessStore((s) => s.activeSpecialAnimation);
  const matchStatus = useChessStore((s) => s.matchStatus);
  const winner = useChessStore((s) => s.winner);
  const boardFlipped = useChessStore((s) => s.boardFlipped);

  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);

  const selectSquare = useChessStore((s) => s.selectSquare);
  const completeActiveSpecialAnimation = useChessStore((s) => s.completeActiveSpecialAnimation);
  const clearMovingPieceAnim = useChessStore((s) => s.clearMovingPieceAnim);

  const [hoveredSquare, setHoveredSquare] = useState<Square | null>(null);

  const boardTheme = getBoardThemeById(selectedBoardThemeId);
  const playerChar = getCharacterById(selectedCharacterId);
  const opponentChar = useMemo(() => {
    return (
      CHARACTER_REGISTRY.find((c) => c.id !== selectedCharacterId) ?? CHARACTER_REGISTRY[1]
    );
  }, [selectedCharacterId]);

  const allSquares = useMemo(() => getAllSquares(), []);

  const legalTargetMap = useMemo(() => {
    const map = new Map<Square, boolean>();
    for (const m of legalMoves) {
      map.set(m.to, Boolean(m.captured) || m.flags.includes('e'));
    }
    return map;
  }, [legalMoves]);

  // Parse active FEN into positioned pieces
  const pieces = useMemo<BoardPieceItem[]>(() => {
    const parsed = new Chess(fen);
    const list: BoardPieceItem[] = [];
    const board = parsed.board();
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const cell = board[r][c];
        if (cell) {
          list.push({ square: cell.square, type: cell.type, color: cell.color });
        }
      }
    }
    return list;
  }, [fen]);

  // Smoothly reposition camera when boardFlipped changes
  const prevFlippedRef = useRef(boardFlipped);
  useEffect(() => {
    if (prevFlippedRef.current !== boardFlipped) {
      prevFlippedRef.current = boardFlipped;
      const targetZ = boardFlipped ? -8.6 : 8.6;
      camera.position.set(0, 7.6, targetZ);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
    }
  }, [boardFlipped, camera]);

  // Determine character poses for player & rival arena champions
  const playerCharState: CharacterAnimationState = useMemo(() => {
    if (matchStatus !== 'PLAYING') {
      if (winner === 'w') return 'victory';
      if (winner === 'b') return 'defeat';
      return 'idle';
    }
    if (activeSpecialAnimation && activeSpecialAnimation.actorColor === 'w') {
      return activeSpecialAnimation.preset.characterClip;
    }
    return 'idle';
  }, [activeSpecialAnimation, matchStatus, winner]);

  const opponentCharState: CharacterAnimationState = useMemo(() => {
    if (matchStatus !== 'PLAYING') {
      if (winner === 'b') return 'victory';
      if (winner === 'w') return 'defeat';
      return 'idle';
    }
    if (activeSpecialAnimation && activeSpecialAnimation.actorColor === 'b') {
      return activeSpecialAnimation.preset.characterClip;
    }
    return 'idle';
  }, [activeSpecialAnimation, matchStatus, winner]);

  // Orchestrate dramatic camera zoom, shake, chromatic spike, and victory orbit
  const defaultLookTarget = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const desiredCamPos = useMemo(() => new THREE.Vector3(), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const controls = controlsRef.current;

    if (activeSpecialAnimation) {
      const sample = sampleSpecialAnimationFrame(activeSpecialAnimation, performance.now());
      if (sample.isFinished) {
        completeActiveSpecialAnimation();
        chromaticOffsetRef.current.set(0.0005, 0.0005);
        return;
      }

      const [tx, ty, tz] = activeSpecialAnimation.worldTarget;
      const sideSign = boardFlipped ? -1 : 1;
      const zoomDist = 3.2 + activeSpecialAnimation.preset.cameraZoom * 3.4;
      const angle = Math.sin(sample.progress * Math.PI) * 0.45;

      desiredCamPos.set(
        tx + Math.sin(angle) * zoomDist * 0.7,
        2.55 + activeSpecialAnimation.preset.cameraZoom * 2.2,
        tz + sideSign * zoomDist * 0.9,
      );
      desiredLookAt.set(tx, ty + 0.3, tz);

      camera.position.lerp(desiredCamPos, Math.min(1, dt * 7));
      if (sample.currentShake > 0.005) {
        camera.position.x += (Math.random() - 0.5) * sample.currentShake;
        camera.position.y += (Math.random() - 0.5) * sample.currentShake;
      }

      if (controls) {
        controls.target.lerp(desiredLookAt, Math.min(1, dt * 8));
        controls.update();
      } else {
        camera.lookAt(desiredLookAt);
      }

      chromaticOffsetRef.current.set(sample.currentChromatic, sample.currentChromatic * 0.6);
      return;
    }

    // Checkmate victory celebration orbit showcasing winning 3D champion
    if (matchStatus === 'CHECKMATE' && winner && winner !== 'draw') {
      const t = clock.getElapsedTime();
      const champZ = winner === 'w' ? 6.1 : -6.1;
      const orbitAngle = Math.sin(t * 0.55) * 0.65;
      desiredCamPos.set(
        Math.sin(orbitAngle) * 5.2,
        3.2,
        champZ + (winner === 'w' ? -4.2 : 4.2),
      );
      desiredLookAt.set(0, 1.5, champZ);
      camera.position.lerp(desiredCamPos, Math.min(1, dt * 2.5));
      if (controls) {
        controls.target.lerp(desiredLookAt, Math.min(1, dt * 3));
        controls.update();
      }
      chromaticOffsetRef.current.set(0.001, 0.0006);
      return;
    }

    // Relax chromatic aberration and slowly return OrbitControls target to board center after cutscenes
    chromaticOffsetRef.current.lerp(new THREE.Vector2(0.0004, 0.0004), Math.min(1, dt * 6));
    if (controls && controls.target.distanceTo(defaultLookTarget) > 0.02) {
      controls.target.lerp(defaultLookTarget, Math.min(1, dt * 5));
      controls.update();
    }
  });

  const files = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const ranks = ['1', '2', '3', '4', '5', '6', '7', '8'];

  return (
    <>
      <color attach="background" args={[boardTheme.fogColor]} />
      <fog attach="fog" args={[boardTheme.fogColor, 14, 38]} />

      {/* Arena Lighting */}
      <ambientLight intensity={0.48} color="#dbeafe" />
      <directionalLight
        position={[6, 14, 8]}
        intensity={1.7}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <spotLight
        position={[-8, 9, -6]}
        angle={0.55}
        penumbra={0.7}
        intensity={90}
        color={boardTheme.frameAccent}
      />
      <spotLight
        position={[8, 9, 6]}
        angle={0.55}
        penumbra={0.7}
        intensity={80}
        color="#a855f7"
      />

      {/* Arena Holographic Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#060a16" metalness={0.75} roughness={0.32} />
      </mesh>
      <gridHelper args={[48, 48, boardTheme.gridColor, '#131d3b']} position={[0, -0.34, 0]} />

      {/* Board Outer Frame & Neon Edge Trim */}
      <mesh position={[0, -0.14, 0]} receiveShadow castShadow>
        <boxGeometry args={[SQUARE_SIZE * 8 + 0.92, 0.34, SQUARE_SIZE * 8 + 0.92]} />
        <meshStandardMaterial color={boardTheme.frameColor} metalness={0.72} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[SQUARE_SIZE * 8 + 0.98, 0.04, SQUARE_SIZE * 8 + 0.98]} />
        <meshStandardMaterial
          color={boardTheme.frameAccent}
          emissive={boardTheme.frameAccent}
          emissiveIntensity={1.6}
        />
      </mesh>

      {/* Algebraic Coordinates along Board Frame (100% offline CanvasTexture) */}
      {files.map((file, idx) => {
        const x = idx * SQUARE_SIZE - BOARD_ORIGIN_OFFSET;
        return (
          <CoordinateLabel
            key={`file-${file}`}
            label={file}
            position={[x, 0.06, BOARD_ORIGIN_OFFSET + 0.78]}
          />
        );
      })}
      {ranks.map((rank, idx) => {
        const z = (7 - idx) * SQUARE_SIZE - BOARD_ORIGIN_OFFSET;
        return (
          <CoordinateLabel
            key={`rank-${rank}`}
            label={rank}
            position={[-BOARD_ORIGIN_OFFSET - 0.78, 0.06, z]}
          />
        );
      })}

      {/* Interactive 64-Square 3D Chessboard */}
      <group>
        {allSquares.map((sq) => {
          const fileIdx = sq.charCodeAt(0) - 97;
          const rankIdx = parseInt(sq[1], 10) - 1;
          const isLight = (fileIdx + rankIdx) % 2 !== 0;
          const [x, , z] = squareToWorldPos(sq, 0);

          const isSelected = selectedSquare === sq;
          const isLastMove = lastMove?.from === sq || lastMove?.to === sq;
          const isCheckedKing = checkedKingSquare === sq;
          const isLegalTarget = legalTargetMap.has(sq);
          const isCaptureTarget = legalTargetMap.get(sq) === true;
          const isHovered = hoveredSquare === sq;

          let tileColor = isLight ? boardTheme.lightSquare : boardTheme.darkSquare;
          let emissive = '#000000';
          let emissiveIntensity = 0;

          if (isCheckedKing) {
            emissive = '#ef4444';
            emissiveIntensity = 1.4;
          } else if (isSelected) {
            emissive = boardTheme.highlightSelected;
            emissiveIntensity = 0.85;
          } else if (isLastMove) {
            emissive = '#f59e0b';
            emissiveIntensity = 0.28;
          } else if (isHovered && (isLegalTarget || selectedSquare === null)) {
            emissive = boardTheme.frameAccent;
            emissiveIntensity = 0.25;
          }

          return (
            <group key={sq} position={[x, 0, z]}>
              <mesh
                position={[0, 0.02, 0]}
                receiveShadow
                onClick={(e) => {
                  e.stopPropagation();
                  selectSquare(sq);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHoveredSquare(sq);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  setHoveredSquare((prev) => (prev === sq ? null : prev));
                }}
              >
                <boxGeometry args={[SQUARE_SIZE - 0.02, 0.1, SQUARE_SIZE - 0.02]} />
                <meshStandardMaterial
                  color={tileColor}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                  metalness={0.38}
                  roughness={0.34}
                />
              </mesh>

              {/* Legal Move Indicator (Dot for move, Ring for capture) */}
              {isLegalTarget && !isCaptureTarget && (
                <mesh
                  position={[0, 0.09, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectSquare(sq);
                  }}
                >
                  <circleGeometry args={[0.19, 24]} />
                  <meshBasicMaterial color={boardTheme.highlightMove} transparent opacity={0.88} />
                </mesh>
              )}

              {isLegalTarget && isCaptureTarget && (
                <mesh
                  position={[0, 0.095, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectSquare(sq);
                  }}
                >
                  <ringGeometry args={[0.34, 0.46, 28]} />
                  <meshBasicMaterial
                    color={boardTheme.highlightCapture}
                    transparent
                    opacity={0.92}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
            </group>
          );
        })}
      </group>

      {/* Active 3D Chess Pieces */}
      <group>
        {pieces.map((p) => (
          <AnimatedChessPiece
            key={`${p.color}-${p.type}-${p.square}`}
            piece={p}
            isSelected={selectedSquare === p.square}
            isCheckedKing={checkedKingSquare === p.square}
            movingAnim={movingPieceAnim}
            onSelect={selectSquare}
            onFinishMoveAnim={clearMovingPieceAnim}
          />
        ))}
      </group>

      {/* Arena Champions Standing on Opposite Holographic Pedestals (Celebration / Taunts) */}
      <group position={[0, -0.32, 6.1]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[1.05, 1.2, 0.12, 24]} />
          <meshStandardMaterial color="#0b1122" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.0, 0.03, 8, 32]} />
          <meshStandardMaterial
            color={boardTheme.frameAccent}
            emissive={boardTheme.frameAccent}
            emissiveIntensity={2.2}
          />
        </mesh>
        <group position={[0, 0.12, 0]}>
          <CustomCharacterModel config={playerChar} animationState={playerCharState} scale={0.95} />
        </group>
      </group>

      <group position={[0, -0.32, -6.1]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[1.05, 1.2, 0.12, 24]} />
          <meshStandardMaterial color="#0b1122" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.0, 0.03, 8, 32]} />
          <meshStandardMaterial color="#c084fc" emissive="#c084fc" emissiveIntensity={2.2} />
        </mesh>
        <group position={[0, 0.12, 0]}>
          <CustomCharacterModel
            config={opponentChar}
            animationState={opponentCharState}
            scale={0.95}
          />
        </group>
      </group>

      {/* Special Animation VFX Particles & Shockwave */}
      <SpecialVFXBurst event={activeSpecialAnimation} />

      <ContactShadows position={[0, -0.31, 0]} opacity={0.48} scale={20} blur={2.2} far={4} />
      <Sparkles
        count={60}
        scale={[16, 7, 16]}
        position={[0, 3, 0]}
        size={2}
        speed={0.4}
        color={boardTheme.frameAccent}
      />

      <OrbitControls
        ref={controlsRef}
        enabled={!activeSpecialAnimation}
        enablePan={false}
        minDistance={5.2}
        maxDistance={15}
        minPolarAngle={0.25}
        maxPolarAngle={Math.PI / 2.25}
        dampingFactor={0.08}
      />

      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.9} intensity={1.0} />
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={chromaticOffsetRef.current}
          radialModulation={false}
          modulationOffset={0.15}
        />
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
      </EffectComposer>
    </>
  );
}

/**
 * Full 1v1 3D Match Arena combining reliable raycasted chess gameplay,
 * animated 3D pieces, dramatic special-animation cutscenes, ticking clocks,
 * and Chess.com-style tactical HUD.
 */
export function MatchArenaScene() {
  const tickClock = useChessStore((s) => s.tickClock);
  const matchStatus = useChessStore((s) => s.matchStatus);

  // High-precision 100ms clock interval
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
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [0, 7.6, 8.6], fov: 44, near: 0.1, far: 90 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Arena3DContent />
      </Canvas>

      <MatchHUD />
    </div>
  );
}
