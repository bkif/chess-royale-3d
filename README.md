# ChessRoyale 3D

Plateforme d'échecs 1v1 en 3D temps réel combinant une séquence d'introduction cinématique type **« Chess Edit »**, un **lobby 3D façon Fortnite** avec personnages sur piédestal et casier cosmétique, et une **arène de match 1v1 FIDE** inspirée de Chess.com avec cinématiques d'animations spéciales.

La démo fonctionne **100 % hors ligne sans erreur 404** grâce à un rendu 3D procédural et un synthétiseur Web Audio intégrés, tout en offrant un pipeline modulaire prêt à charger vos propres modèles 3D `.glb` / `.gltf` et pistes audio personnalisées.

---

## Stack technique

- **Core** : Vite 6, React 19, TypeScript (mode strict)
- **3D & Post-processing** : Three.js, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`
- **Moteur d'échecs** : `chess.js` (règles FIDE complètes : roque, prise en passant, promotion, échec, mat, pat, nulle)
- **IA embarquée** : Minimax avec élagage Alpha-Bêta + tables positionnelles (`src/engine/botAI.ts`)
- **UI & État** : Tailwind CSS v4, `framer-motion`, `lucide-react`, `zustand`
- **Audio** : Web Audio API procédurale (`src/engine/soundEngine.ts`) + surcharge optionnelle depuis `public/audio/`

---

## Lancement local

```bash
npm install
npm run dev
```

Vérification TypeScript et build de production :

```bash
npx tsc --noEmit
npm run build
npm run preview
```

---

## Architecture du projet

```text
public/
├── models/
│   ├── characters/     # Vos futurs avatars 3D (.glb / .gltf)
│   └── pieces/         # Vos futurs sets de pièces d'échecs 3D (.glb / .gltf)
└── audio/              # Piste audio d'intro ou SFX personnalisés (.mp3 / .wav)

src/
├── assets/
│   └── registry.ts     # Registre typé central (personnages 3D, thèmes plateau 2D, skins pièces, animations spéciales)
├── components/
│   ├── chess2d/
│   │   └── ChessBoard2D.tsx          # Plateau d'échecs 2D interactif (clic + drag & drop, SVG vectoriels)
│   ├── hud/
│   │   ├── LobbyHUD.tsx
│   │   └── MatchHUD.tsx
│   └── three/
│       ├── ChessPieceMesh.tsx        # Pièces 3D utilisées pour la cinématique d'intro
│       ├── CustomModelLoader.tsx     # Chargeur générique useGLTF + useAnimations + fallback auto
│       └── ProceduralCharacter.tsx   # Avatars joueurs 3D (idle/ready/move/capture/victory/defeat/emote)
├── engine/
│   ├── botAI.ts                      # Adversaire IA minimax alpha-bêta (profondeur 2-3)
│   ├── chessStore.ts                 # Store Zustand (INTRO -> LOBBY -> MATCH, pendules, SAN, file SFX/VFX)
│   ├── soundEngine.ts                # Synthétiseur SFX Web Audio + support pistes custom
│   └── specialAnimations.ts          # Pipeline d'événements spéciaux (capture, échec, roque, promotion, mat)
└── scenes/
    ├── IntroEditScene.tsx            # Intro cinématique 5 plans + Bloom/ChromaticAberration + skip
    ├── FortniteLobbyScene.tsx        # Lobby 3D sur piédestaux, rim-lights, rotation souris, casier
    └── MatchArenaScene.tsx           # Arène hybride : match 2D au centre + joueurs 3D temps réel sur les flancs
```

---

## Ajouter un personnage 3D `.glb` en moins de 2 minutes

Grâce à `CustomModelLoader` (`useGLTF` + `useAnimations` + `ErrorBoundary`), vous pouvez remplacer un avatar procédural ou ajouter un nouveau champion sans toucher aux scènes 3D.

### Étape 1 — Déposer le modèle
Placez votre fichier `.glb` ou `.gltf` (par ex. exporté depuis Blender ou Mixamo) dans :

```text
public/models/characters/my-champion.glb
```

### Étape 2 — Déclarer le personnage dans `src/assets/registry.ts`
Ajoutez (ou modifiez) une entrée conforme au type `CharacterAssetConfig` dans `CHARACTER_REGISTRY` :

```ts
{
  id: 'my-champion',
  name: 'Valkyrie Prime',
  title: 'Reine de Fer',
  rarity: 'MYTHIQUE',
  archetype: 'neon-queen', // Fallback procédural automatique si le fichier est absent
  description: 'Avatar 3D personnalisé importé au format GLB.',
  modelUrl: '/models/characters/my-champion.glb',
  scale: 1,
  positionOffset: [0, 0, 0],
  rotationOffset: [0, 0, 0],
  palette: {
    primary: '#1e1b4b',
    secondary: '#0f172a',
    accent: '#38bdf8',
    emissive: '#22d3ee',
    visor: '#facc15',
  },
  // Correspondance entre les états logiques du jeu et les noms d'AnimationClips du GLB
  animations: {
    idle: 'Idle',
    ready: 'ReadyPose',
    move: 'Run',
    capture: 'SlashAttack',
    victory: 'VictoryDance',
    defeat: 'DefeatSlump',
    emote: 'Wave',
  },
}
```

Dès l'enregistrement, le personnage apparaît dans l'onglet **CASIER** du lobby, s'anime en temps réel sur le piédestal et joue automatiquement ses clips `capture`, `victory` et `defeat` durant les matchs 1v1.

---

## Ajouter un set de pièces 3D `.glb` (`PieceModelMapping`)

1. Déposez vos fichiers dans `public/models/pieces/` (ex. `king.glb`, `queen.glb`, `rook.glb`, `bishop.glb`, `knight.glb`, `pawn.glb`).
2. Dans `src/assets/registry.ts`, ajoutez ou mettez à jour un skin dans `PIECE_SKIN_REGISTRY` :

```ts
models: {
  p: { modelUrl: '/models/pieces/pawn.glb', scale: 0.9, yOffset: 0 },
  n: { modelUrl: '/models/pieces/knight.glb', scale: 0.95, yOffset: 0 },
  b: { modelUrl: '/models/pieces/bishop.glb', scale: 0.95, yOffset: 0 },
  r: { modelUrl: '/models/pieces/rook.glb', scale: 0.95, yOffset: 0 },
  q: { modelUrl: '/models/pieces/queen.glb', scale: 1.0, yOffset: 0 },
  k: { modelUrl: '/models/pieces/king.glb', scale: 1.05, yOffset: 0 },
}
```

Chaque pièce sans `modelUrl` (ou dont le fichier échoue à charger) bascule instantanément sur son mesh procédural optimisé.

---

## Personnaliser les animations spéciales (`SpecialAnimationTrigger`)

Les événements déclenchés en match (`capture`, `check`, `castle`, `promotion`, `checkmate`, `stalemate`) sont centralisés dans `SPECIAL_ANIMATION_PRESETS` (`src/assets/registry.ts`) et orchestrés par `src/engine/specialAnimations.ts`. Vous pouvez ajuster pour chaque événement :

- `durationMs` et `freezeFrameMs` (durée totale et freeze-frame d'impact)
- `slowMotionFactor` (facteur de ralenti cinématique)
- `cameraZoom`, `cameraShake`, `chromaticBoost`
- `flashColor`, `particleColor`, `particleCount`
- `characterClip` (clip d'animation joué par le champion 3D)

Dans le HUD de match, le bouton **MODE SPECTACLE / MODE RAPIDE** permet d'activer ou de désactiver ces cinématiques à tout moment.

---

## Ajouter une piste audio pour l'edit d'intro

Déposez un fichier audio dans `public/audio/intro-edit.mp3` et renseignez `AUDIO_REGISTRY.introTrackUrl` dans `src/assets/registry.ts`. Tant que cette propriété reste `undefined`, aucun appel réseau n'est effectué et le synthétiseur Web Audio prend le relais.
