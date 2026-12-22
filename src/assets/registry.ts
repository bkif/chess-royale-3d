import type { PieceSymbol } from 'chess.js';

/**
 * Logical animation states supported across both procedural avatars
 * and custom imported `.glb` / `.gltf` AnimationClips.
 */
export type CharacterAnimationState =
  | 'idle'
  | 'ready'
  | 'move'
  | 'capture'
  | 'victory'
  | 'defeat'
  | 'emote';

/**
 * Maps logical game states to exact AnimationClip names inside a custom `.glb` file.
 * If a clip name is not present in the GLB, the loader falls back to `idle` or the first clip.
 */
export type CharacterAnimationClipMap = Record<CharacterAnimationState, string>;

/**
 * Procedural avatar visual archetype used when `modelUrl` is not set (or fails to load).
 */
export type ProceduralArchetype =
  | 'cyber-knight'
  | 'neon-queen'
  | 'shadow-rook'
  | 'solar-bishop';

export type CosmeticRarity = 'RARE' | 'ÉPIQUE' | 'LÉGENDAIRE' | 'MYTHIQUE';

/**
 * Configuration for a playable 3D character avatar in the Fortnite-style Lobby
 * and victory/defeat arena celebrations.
 *
 * To add your own `.glb` character in under 2 minutes:
 * 1. Drop `my-hero.glb` into `public/models/characters/my-hero.glb`.
 * 2. Add an entry to `CHARACTER_REGISTRY` below with `modelUrl: '/models/characters/my-hero.glb'`.
 * 3. Map your GLB's clip names in `animations` (`idle`, `ready`, `move`, `capture`, `victory`, `defeat`).
 */
export interface CharacterAssetConfig {
  id: string;
  name: string;
  title: string;
  rarity: CosmeticRarity;
  archetype: ProceduralArchetype;
  description: string;
  /** Optional path to a `.glb` / `.gltf` file under `public/models/characters/`. Leave undefined for procedural 3D rendering. */
  modelUrl?: string;
  scale: number;
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    emissive: string;
    visor: string;
  };
  animations: CharacterAnimationClipMap;
}

/**
 * Maps each chess piece type to an optional custom `.glb` / `.gltf` file.
 */
export interface PieceModelEntry {
  /** Optional path under `public/models/pieces/`, e.g. `/models/pieces/king.glb`. */
  modelUrl?: string;
  scale?: number;
  yOffset?: number;
  animations?: Partial<Pick<CharacterAnimationClipMap, 'idle' | 'move' | 'capture' | 'defeat'>>;
}

export type PieceModelMapping = Record<PieceSymbol, PieceModelEntry>;

export interface PieceSkinConfig {
  id: string;
  name: string;
  description: string;
  whiteMaterial: {
    color: string;
    emissive: string;
    metalness: number;
    roughness: number;
    accentColor: string;
  };
  blackMaterial: {
    color: string;
    emissive: string;
    metalness: number;
    roughness: number;
    accentColor: string;
  };
  /** Optional per-piece `.glb` overrides. Undefined URLs automatically use optimized procedural meshes. */
  models: PieceModelMapping;
}

export interface BoardThemeConfig {
  id: string;
  name: string;
  rarity: CosmeticRarity;
  description: string;
  lightSquare: string;
  darkSquare: string;
  frameColor: string;
  frameAccent: string;
  gridColor: string;
  fogColor: string;
  ambientTint: string;
  highlightMove: string;
  highlightCapture: string;
  highlightSelected: string;
}

/**
 * Triggers for the Match Arena cinematic & special-animation pipeline.
 */
export type SpecialAnimationTrigger =
  | 'capture'
  | 'check'
  | 'castle'
  | 'promotion'
  | 'checkmate'
  | 'stalemate';

export interface SpecialAnimationPreset {
  trigger: SpecialAnimationTrigger;
  label: string;
  sublabel: string;
  durationMs: number;
  freezeFrameMs: number;
  slowMotionFactor: number;
  cameraZoom: number;
  cameraShake: number;
  chromaticBoost: number;
  flashColor: string;
  particleColor: string;
  particleCount: number;
  characterClip: CharacterAnimationState;
}

export interface AudioAssetRegistry {
  /** Optional intro soundtrack under `public/audio/`, e.g. `/audio/intro-edit.mp3`. */
  introTrackUrl?: string;
  /** Optional custom SFX URLs. Missing entries automatically use the Web Audio synth. */
  sfxOverrides?: Partial<Record<string, string>>;
}

const DEFAULT_ANIMATION_CLIPS: CharacterAnimationClipMap = {
  idle: 'Idle',
  ready: 'Ready',
  move: 'Move',
  capture: 'Attack',
  victory: 'Victory',
  defeat: 'Defeat',
  emote: 'Emote',
};

export const CHARACTER_REGISTRY: CharacterAssetConfig[] = [
  {
    id: 'cyber-knight',
    name: 'Cyber Knight',
    title: 'Vanguard Tactician',
    rarity: 'LÉGENDAIRE',
    archetype: 'cyber-knight',
    description:
      'Exosquelette de combat chromé avec crête plasma cyan et lame photonique calibrée pour les fourchettes létales.',
    // Example to enable a custom GLB:
    // modelUrl: '/models/characters/cyber-knight.glb',
    scale: 1,
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    palette: {
      primary: '#16213e',
      secondary: '#0f172a',
      accent: '#38bdf8',
      emissive: '#00f0ff',
      visor: '#22d3ee',
    },
    animations: { ...DEFAULT_ANIMATION_CLIPS },
  },
  {
    id: 'neon-queen',
    name: 'Neon Queen',
    title: 'Souveraine Prismatique',
    rarity: 'MYTHIQUE',
    archetype: 'neon-queen',
    description:
      'Dominatrice absolue des diagonales, couronnée d’anneaux orbitaux néon et armée d’un sceptre à impulsion.',
    // modelUrl: '/models/characters/neon-queen.glb',
    scale: 1,
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    palette: {
      primary: '#24133d',
      secondary: '#120822',
      accent: '#f472b6',
      emissive: '#e879f9',
      visor: '#fde047',
    },
    animations: { ...DEFAULT_ANIMATION_CLIPS },
  },
  {
    id: 'shadow-rook',
    name: 'Shadow Rook',
    title: 'Bastion d’Obsidienne',
    rarity: 'ÉPIQUE',
    archetype: 'shadow-rook',
    description:
      'Colosse blindé taillé pour les finales de tours. Épaulières crénelées et noyau énergétique émeraude.',
    // modelUrl: '/models/characters/shadow-rook.glb',
    scale: 1.04,
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    palette: {
      primary: '#111827',
      secondary: '#090d16',
      accent: '#10b981',
      emissive: '#34d399',
      visor: '#fbbf24',
    },
    animations: { ...DEFAULT_ANIMATION_CLIPS },
  },
  {
    id: 'solar-bishop',
    name: 'Solar Bishop',
    title: 'Oracle Stellaire',
    rarity: 'RARE',
    archetype: 'solar-bishop',
    description:
      'Stratège longue portée drapé de céramique blanche et d’or solaire, spécialisé dans les clouages foudroyants.',
    // modelUrl: '/models/characters/solar-bishop.glb',
    scale: 1,
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    palette: {
      primary: '#e2e8f0',
      secondary: '#1e293b',
      accent: '#f59e0b',
      emissive: '#fbbf24',
      visor: '#38bdf8',
    },
    animations: { ...DEFAULT_ANIMATION_CLIPS },
  },
];

const DEFAULT_EMPTY_PIECE_MODELS: PieceModelMapping = {
  p: { scale: 1, yOffset: 0 },
  n: { scale: 1, yOffset: 0 },
  b: { scale: 1, yOffset: 0 },
  r: { scale: 1, yOffset: 0 },
  q: { scale: 1, yOffset: 0 },
  k: { scale: 1, yOffset: 0 },
};

export const PIECE_SKIN_REGISTRY: PieceSkinConfig[] = [
  {
    id: 'hologram-royale',
    name: 'Royale Chromé',
    description: 'Finition céramique nacrée & obsidienne à liserés néon.',
    whiteMaterial: {
      color: '#e8f1ff',
      emissive: '#1e3a5f',
      metalness: 0.35,
      roughness: 0.2,
      accentColor: '#38bdf8',
    },
    blackMaterial: {
      color: '#1b2033',
      emissive: '#2e1065',
      metalness: 0.65,
      roughness: 0.25,
      accentColor: '#c084fc',
    },
    models: DEFAULT_EMPTY_PIECE_MODELS,
  },
  {
    id: 'gold-obsidian',
    name: 'Or & Obsidienne',
    description: 'Pièces dorées impériales face à l’onyx incandescent.',
    whiteMaterial: {
      color: '#f5d076',
      emissive: '#78350f',
      metalness: 0.78,
      roughness: 0.18,
      accentColor: '#fde047',
    },
    blackMaterial: {
      color: '#14151f',
      emissive: '#450a0a',
      metalness: 0.7,
      roughness: 0.22,
      accentColor: '#f43f5e',
    },
    models: DEFAULT_EMPTY_PIECE_MODELS,
  },
];

export const BOARD_THEME_REGISTRY: BoardThemeConfig[] = [
  {
    id: 'cyber-obsidian',
    name: 'Cyber Arena',
    rarity: 'LÉGENDAIRE',
    description: 'Plateau holographique bleu nuit et cyan électrique inspiré des arènes esport.',
    lightSquare: '#33486e',
    darkSquare: '#131b30',
    frameColor: '#0b1020',
    frameAccent: '#00e5ff',
    gridColor: '#0ea5e9',
    fogColor: '#070b18',
    ambientTint: '#1d4ed8',
    highlightMove: '#22d3ee',
    highlightCapture: '#f43f5e',
    highlightSelected: '#facc15',
  },
  {
    id: 'neon-synth',
    name: 'Hyper Violet',
    rarity: 'MYTHIQUE',
    description: 'Esthétique synthwave magenta et indigo à reflets néon haute intensité.',
    lightSquare: '#4c326e',
    darkSquare: '#1a102c',
    frameColor: '#0f071d',
    frameAccent: '#e879f9',
    gridColor: '#a855f7',
    fogColor: '#0c0618',
    ambientTint: '#7e22ce',
    highlightMove: '#e879f9',
    highlightCapture: '#fb7185',
    highlightSelected: '#fde047',
  },
  {
    id: 'emerald-grandmaster',
    name: 'Grandmaster Tournoi',
    rarity: 'ÉPIQUE',
    description: 'Clin d’œil tactique Chess.com revisité en 3D verre émeraude et marbre clair.',
    lightSquare: '#dbe7d0',
    darkSquare: '#4a7a4f',
    frameColor: '#14221a',
    frameAccent: '#4ade80',
    gridColor: '#22c55e',
    fogColor: '#07120d',
    ambientTint: '#15803d',
    highlightMove: '#4ade80',
    highlightCapture: '#ef4444',
    highlightSelected: '#facc15',
  },
  {
    id: 'crimson-eclipse',
    name: 'Éclipse Carmin',
    rarity: 'RARE',
    description: 'Marbre volcanique sombre souligné de braises rouge rubis et d’or.',
    lightSquare: '#57363e',
    darkSquare: '#1c1116',
    frameColor: '#12080b',
    frameAccent: '#fb7185',
    gridColor: '#e11d48',
    fogColor: '#11060a',
    ambientTint: '#9f1239',
    highlightMove: '#fb923c',
    highlightCapture: '#ff1e56',
    highlightSelected: '#fde047',
  },
];

export const SPECIAL_ANIMATION_PRESETS: Record<SpecialAnimationTrigger, SpecialAnimationPreset> = {
  capture: {
    trigger: 'capture',
    label: 'ÉLIMINATION',
    sublabel: 'IMPACT TACTIQUE',
    durationMs: 1450,
    freezeFrameMs: 140,
    slowMotionFactor: 0.28,
    cameraZoom: 0.42,
    cameraShake: 0.24,
    chromaticBoost: 0.0085,
    flashColor: '#f43f5e',
    particleColor: '#fb7185',
    particleCount: 42,
    characterClip: 'capture',
  },
  check: {
    trigger: 'check',
    label: 'ÉCHEC AU ROI !',
    sublabel: 'MENACE DIRECTE',
    durationMs: 1150,
    freezeFrameMs: 90,
    slowMotionFactor: 0.45,
    cameraZoom: 0.58,
    cameraShake: 0.3,
    chromaticBoost: 0.011,
    flashColor: '#ef4444',
    particleColor: '#ef4444',
    particleCount: 34,
    characterClip: 'ready',
  },
  castle: {
    trigger: 'castle',
    label: 'ROQUE FORTERESSE',
    sublabel: 'SÉCURISATION ROYALE',
    durationMs: 1050,
    freezeFrameMs: 60,
    slowMotionFactor: 0.65,
    cameraZoom: 0.72,
    cameraShake: 0.12,
    chromaticBoost: 0.004,
    flashColor: '#38bdf8',
    particleColor: '#38bdf8',
    particleCount: 30,
    characterClip: 'ready',
  },
  promotion: {
    trigger: 'promotion',
    label: 'ASCENSION !',
    sublabel: 'PROMOTION DE PIÈCE',
    durationMs: 1500,
    freezeFrameMs: 110,
    slowMotionFactor: 0.35,
    cameraZoom: 0.46,
    cameraShake: 0.2,
    chromaticBoost: 0.007,
    flashColor: '#facc15',
    particleColor: '#fde047',
    particleCount: 52,
    characterClip: 'emote',
  },
  checkmate: {
    trigger: 'checkmate',
    label: 'ÉCHEC ET MAT',
    sublabel: 'VICTOIRE ROYALE',
    durationMs: 2800,
    freezeFrameMs: 220,
    slowMotionFactor: 0.2,
    cameraZoom: 0.36,
    cameraShake: 0.38,
    chromaticBoost: 0.014,
    flashColor: '#facc15',
    particleColor: '#facc15',
    particleCount: 80,
    characterClip: 'victory',
  },
  stalemate: {
    trigger: 'stalemate',
    label: 'ÉGALITÉ',
    sublabel: 'PARTIE NULLE',
    durationMs: 1600,
    freezeFrameMs: 80,
    slowMotionFactor: 0.5,
    cameraZoom: 0.65,
    cameraShake: 0.1,
    chromaticBoost: 0.004,
    flashColor: '#94a3b8',
    particleColor: '#cbd5e1',
    particleCount: 28,
    characterClip: 'idle',
  },
};

export const AUDIO_REGISTRY: AudioAssetRegistry = {
  // Optional: set '/audio/intro-edit.mp3' once you place a track in public/audio/
  introTrackUrl: undefined,
  sfxOverrides: {},
};

export function getCharacterById(id: string): CharacterAssetConfig {
  return CHARACTER_REGISTRY.find((c) => c.id === id) ?? CHARACTER_REGISTRY[0];
}

export function getBoardThemeById(id: string): BoardThemeConfig {
  return BOARD_THEME_REGISTRY.find((t) => t.id === id) ?? BOARD_THEME_REGISTRY[0];
}

export function getPieceSkinById(id: string): PieceSkinConfig {
  return PIECE_SKIN_REGISTRY.find((s) => s.id === id) ?? PIECE_SKIN_REGISTRY[0];
}
