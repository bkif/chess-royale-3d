import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import type * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type {
  CharacterAnimationClipMap,
  CharacterAnimationState,
  CharacterAssetConfig,
} from '../../assets/registry';
import { ProceduralCharacter } from './ProceduralCharacter';

interface ModelErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  public state: ModelErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(): void {
    // Silently fall back to procedural geometry when a custom GLB is absent or invalid
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface LoadedGLTFModelProps {
  url: string;
  animationState: CharacterAnimationState;
  clipMap?: Partial<CharacterAnimationClipMap>;
  scale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
}

/**
 * Loads a `.glb`/`.gltf` model via `useGLTF` and plays the clip mapped to `animationState`
 * via `useAnimations` with smooth crossfade transitions.
 */
function LoadedGLTFModel({
  url,
  animationState,
  clipMap,
  scale = 1,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
}: LoadedGLTFModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url);

  // Clone scene safely (preserves skinned meshes / bones for multiple instances)
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);
    clone.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const { actions, names } = useAnimations(animations, groupRef);

  useEffect(() => {
    if (!names.length) return;
    const requestedName = clipMap?.[animationState] ?? animationState;
    const fallbackIdle = clipMap?.idle ?? 'Idle';

    const matchedName =
      names.find((n) => n.toLowerCase() === requestedName.toLowerCase()) ??
      names.find((n) => n.toLowerCase().includes(animationState.toLowerCase())) ??
      names.find((n) => n.toLowerCase() === fallbackIdle.toLowerCase()) ??
      names[0];

    const action = matchedName ? actions[matchedName] : undefined;
    if (!action) return;

    action.reset().fadeIn(0.22).play();
    return () => {
      action.fadeOut(0.2);
    };
  }, [actions, animationState, clipMap, names]);

  return (
    <group ref={groupRef} scale={scale} position={position} rotation={rotation}>
      <primitive object={clonedScene} />
    </group>
  );
}

interface CustomCharacterModelProps {
  config: CharacterAssetConfig;
  animationState: CharacterAnimationState;
  scale?: number;
}

/**
 * Transparent character renderer:
 * - If `config.modelUrl` is defined, attempts to load the custom `.glb/.gltf` model
 *   with `useGLTF` + `useAnimations`.
 * - If `config.modelUrl` is omitted or fails to load, renders `ProceduralCharacter`
 *   with zero network 404s.
 */
export function CustomCharacterModel({
  config,
  animationState,
  scale = 1,
}: CustomCharacterModelProps) {
  const proceduralFallback = (
    <ProceduralCharacter config={config} animationState={animationState} scale={scale} />
  );

  if (!config.modelUrl) {
    return proceduralFallback;
  }

  return (
    <ModelErrorBoundary key={config.modelUrl} fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <LoadedGLTFModel
          url={config.modelUrl}
          animationState={animationState}
          clipMap={config.animations}
          scale={scale * config.scale}
          position={config.positionOffset}
          rotation={config.rotationOffset}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}

interface CustomPieceModelProps {
  modelUrl?: string;
  scale?: number;
  yOffset?: number;
  animationState?: CharacterAnimationState;
  clipMap?: Partial<CharacterAnimationClipMap>;
  fallback: ReactNode;
}

/**
 * Generic `.glb/.gltf` wrapper for individual chess pieces with instant procedural fallback.
 */
export function CustomPieceModel({
  modelUrl,
  scale = 1,
  yOffset = 0,
  animationState = 'idle',
  clipMap,
  fallback,
}: CustomPieceModelProps) {
  if (!modelUrl) {
    return <>{fallback}</>;
  }

  return (
    <ModelErrorBoundary key={modelUrl} fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGLTFModel
          url={modelUrl}
          animationState={animationState}
          clipMap={clipMap}
          scale={scale}
          position={[0, yOffset, 0]}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
