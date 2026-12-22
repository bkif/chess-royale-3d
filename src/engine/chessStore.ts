import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import { create } from 'zustand';
import {
  BOARD_THEME_REGISTRY,
  CHARACTER_REGISTRY,
  PIECE_SKIN_REGISTRY,
  type CharacterAnimationState,
} from '../assets/registry';
import { computeBestBotMove } from './botAI';
import { soundEngine } from './soundEngine';
import {
  buildSpecialAnimationEvents,
  type SpecialAnimationEvent,
} from './specialAnimations';

export type AppScreen = 'INTRO' | 'LOBBY' | 'MATCH';
export type LobbyTab = 'PLAY' | 'LOCKER' | 'LEADERBOARD';
export type GameMode = 'AI' | 'LOCAL';
export type TimeControlId = '3+0' | '5+0' | '10+0';
export type BotDifficulty = 'NORMAL' | 'HARD';
export type MatchStatus =
  | 'PLAYING'
  | 'CHECKMATE'
  | 'STALEMATE'
  | 'DRAW'
  | 'TIMEOUT'
  | 'RESIGNED';

export interface TimeControlConfig {
  id: TimeControlId;
  label: string;
  category: string;
  initialMs: number;
  incrementMs: number;
}

export const TIME_CONTROLS: Record<TimeControlId, TimeControlConfig> = {
  '3+0': {
    id: '3+0',
    label: '3+0 Blitz',
    category: 'BLITZ',
    initialMs: 3 * 60 * 1000,
    incrementMs: 0,
  },
  '5+0': {
    id: '5+0',
    label: '5+0 Blitz',
    category: 'BLITZ',
    initialMs: 5 * 60 * 1000,
    incrementMs: 0,
  },
  '10+0': {
    id: '10+0',
    label: '10+0 Rapide',
    category: 'RAPIDE',
    initialMs: 10 * 60 * 1000,
    incrementMs: 0,
  },
};

export interface MoveRecord {
  id: string;
  moveNumber: number;
  color: Color;
  san: string;
  from: Square;
  to: Square;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  isCheck: boolean;
  isCheckmate: boolean;
}

export interface MovingPieceAnim {
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
  startedAt: number;
  durationMs: number;
  isCapture: boolean;
}

export interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

const PIECE_MATERIAL_POINTS: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

// Module-level chess.js instance preserves full repetition & 50-move history
let chessInstance = new Chess();
let botTimeoutId: ReturnType<typeof setTimeout> | null = null;
let matchmakingTimers: ReturnType<typeof setTimeout>[] = [];

function clearPendingTimers(): void {
  if (botTimeoutId) {
    clearTimeout(botTimeoutId);
    botTimeoutId = null;
  }
  for (const t of matchmakingTimers) {
    clearTimeout(t);
  }
  matchmakingTimers = [];
}

function findCheckedKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const kingColor = chess.turn();
  const board = chess.board();
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cell = board[row][col];
      if (cell && cell.type === 'k' && cell.color === kingColor) {
        return cell.square;
      }
    }
  }
  return null;
}

function computeMaterialAdvantage(capturedByWhite: PieceSymbol[], capturedByBlack: PieceSymbol[]): number {
  const whiteGain = capturedByWhite.reduce((sum, p) => sum + PIECE_MATERIAL_POINTS[p], 0);
  const blackGain = capturedByBlack.reduce((sum, p) => sum + PIECE_MATERIAL_POINTS[p], 0);
  return whiteGain - blackGain;
}

interface ChessRoyaleState {
  // Navigation & global flow
  screen: AppScreen;
  lobbyTab: LobbyTab;
  soundMuted: boolean;

  // Player profile & loadout
  playerName: string;
  playerElo: number;
  selectedCharacterId: string;
  selectedBoardThemeId: string;
  selectedPieceSkinId: string;
  lobbyCharacterPose: CharacterAnimationState;

  // Match setup & matchmaking
  gameMode: GameMode;
  timeControl: TimeControlId;
  botDifficulty: BotDifficulty;
  cinematicsEnabled: boolean;
  isMatchmaking: boolean;
  matchmakingStatus: string;
  matchmakingProgress: number;

  // Active match state
  fen: string;
  turn: Color;
  selectedSquare: Square | null;
  legalMoves: Move[];
  lastMove: { from: Square; to: Square } | null;
  inCheck: boolean;
  checkedKingSquare: Square | null;
  history: MoveRecord[];
  capturedByWhite: PieceSymbol[];
  capturedByBlack: PieceSymbol[];
  materialAdvantage: number;
  pendingPromotion: PendingPromotion | null;
  clocks: { w: number; b: number };
  matchStatus: MatchStatus;
  winner: Color | 'draw' | null;
  endReason: string;
  isBotThinking: boolean;
  boardFlipped: boolean;
  movingPieceAnim: MovingPieceAnim | null;

  // Special animation pipeline
  activeSpecialAnimation: SpecialAnimationEvent | null;
  specialAnimationQueue: SpecialAnimationEvent[];

  // Actions
  setScreen: (screen: AppScreen) => void;
  finishIntro: () => void;
  setLobbyTab: (tab: LobbyTab) => void;
  toggleMute: () => void;
  selectCharacter: (id: string) => void;
  selectBoardTheme: (id: string) => void;
  selectPieceSkin: (id: string) => void;
  triggerLobbyEmote: () => void;
  setGameMode: (mode: GameMode) => void;
  setTimeControl: (tc: TimeControlId) => void;
  setBotDifficulty: (difficulty: BotDifficulty) => void;
  toggleCinematics: () => void;
  toggleBoardFlip: () => void;

  // Matchmaking & match lifecycle
  startMatchmaking: () => void;
  cancelMatchmaking: () => void;
  startMatchImmediate: () => void;
  rematch: () => void;
  resignMatch: () => void;
  returnToLobby: () => void;

  // Gameplay actions
  selectSquare: (square: Square) => void;
  confirmPromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  cancelPromotion: () => void;
  tickClock: (deltaMs: number) => void;
  completeActiveSpecialAnimation: () => void;
  clearMovingPieceAnim: () => void;
}

export const useChessStore = create<ChessRoyaleState>((set, get) => {
  const scheduleBotTurnIfNeeded = () => {
    const state = get();
    if (
      state.screen !== 'MATCH' ||
      state.matchStatus !== 'PLAYING' ||
      state.gameMode !== 'AI' ||
      state.turn !== 'b'
    ) {
      return;
    }

    if (botTimeoutId) {
      clearTimeout(botTimeoutId);
      botTimeoutId = null;
    }

    // If a cinematic animation is running, wait until it completes + small buffer
    const animDelay = state.activeSpecialAnimation
      ? Math.max(
          350,
          state.activeSpecialAnimation.preset.durationMs -
            (performance.now() - state.activeSpecialAnimation.startedAt) +
            260,
        )
      : 420;

    set({ isBotThinking: true });

    botTimeoutId = setTimeout(() => {
      const latest = get();
      if (
        latest.screen !== 'MATCH' ||
        latest.matchStatus !== 'PLAYING' ||
        latest.gameMode !== 'AI' ||
        latest.turn !== 'b'
      ) {
        set({ isBotThinking: false });
        return;
      }

      const bestMove = computeBestBotMove(latest.fen, latest.botDifficulty);
      set({ isBotThinking: false });
      if (bestMove) {
        executeValidatedMove(bestMove.from, bestMove.to, bestMove.promotion);
      }
    }, animDelay);
  };

  const executeValidatedMove = (
    from: Square,
    to: Square,
    promotion?: PieceSymbol,
  ): boolean => {
    const state = get();
    if (state.matchStatus !== 'PLAYING') return false;

    let moveResult: Move | null = null;
    try {
      moveResult = chessInstance.move({
        from,
        to,
        promotion: promotion ?? 'q',
      });
    } catch {
      return false;
    }

    if (!moveResult) return false;

    const now = performance.now();
    const isCheckmate = chessInstance.isCheckmate();
    const isStalemate = chessInstance.isStalemate();
    const isDraw =
      !isCheckmate &&
      !isStalemate &&
      (chessInstance.isDraw() ||
        chessInstance.isThreefoldRepetition() ||
        chessInstance.isInsufficientMaterial());
    const inCheck = chessInstance.inCheck();
    const checkedKingSquare = findCheckedKingSquare(chessInstance);

    const nextCapturedByWhite = [...state.capturedByWhite];
    const nextCapturedByBlack = [...state.capturedByBlack];
    if (moveResult.captured) {
      if (moveResult.color === 'w') {
        nextCapturedByWhite.push(moveResult.captured);
      } else {
        nextCapturedByBlack.push(moveResult.captured);
      }
    }

    const moveRecord: MoveRecord = {
      id: `${state.history.length + 1}-${moveResult.san}-${now}`,
      moveNumber: Math.floor(state.history.length / 2) + 1,
      color: moveResult.color,
      san: moveResult.san,
      from: moveResult.from,
      to: moveResult.to,
      piece: moveResult.piece,
      captured: moveResult.captured,
      promotion: moveResult.promotion,
      isCheck: inCheck,
      isCheckmate,
    };

    let nextStatus: MatchStatus = 'PLAYING';
    let nextWinner: Color | 'draw' | null = null;
    let nextEndReason = '';

    if (isCheckmate) {
      nextStatus = 'CHECKMATE';
      nextWinner = moveResult.color;
      nextEndReason =
        moveResult.color === 'w'
          ? 'Échec et mat — Victoire des Blancs !'
          : 'Échec et mat — Victoire des Noirs !';
    } else if (isStalemate) {
      nextStatus = 'STALEMATE';
      nextWinner = 'draw';
      nextEndReason = 'Pat — Aucun coup légal disponible.';
    } else if (isDraw) {
      nextStatus = 'DRAW';
      nextWinner = 'draw';
      if (chessInstance.isInsufficientMaterial()) {
        nextEndReason = 'Nulle par matériel insuffisant.';
      } else if (chessInstance.isThreefoldRepetition()) {
        nextEndReason = 'Nulle par triple répétition.';
      } else {
        nextEndReason = 'Partie nulle (règle des 50 coups).';
      }
    }

    // Play matched SFX
    if (isCheckmate) {
      const playerWon = state.gameMode === 'LOCAL' || moveResult.color === 'w';
      soundEngine.play(playerWon ? 'victory' : 'defeat');
    } else if (isStalemate || isDraw) {
      soundEngine.play('draw');
    } else if (moveResult.promotion) {
      soundEngine.play('promotion');
    } else if (inCheck) {
      soundEngine.play('check');
    } else if (moveResult.captured) {
      soundEngine.play('capture');
    } else if (moveResult.flags.includes('k') || moveResult.flags.includes('q')) {
      soundEngine.play('castle');
    } else {
      soundEngine.play('move');
    }

    // Build special animation pipeline events if enabled (always trigger checkmate celebration)
    const shouldAnimateSpecial = state.cinematicsEnabled || isCheckmate;
    const triggeredEvents = shouldAnimateSpecial
      ? buildSpecialAnimationEvents({
          move: moveResult,
          isCheck: inCheck,
          isCheckmate,
          isStalemate,
          isDraw,
          checkedKingSquare,
        })
      : [];

    let nextActiveSpecial = state.activeSpecialAnimation;
    let nextQueue = [...state.specialAnimationQueue];

    if (triggeredEvents.length > 0) {
      if (!nextActiveSpecial) {
        nextActiveSpecial = triggeredEvents[0];
        nextQueue = [...nextQueue, ...triggeredEvents.slice(1)];
      } else {
        nextQueue = [...nextQueue, ...triggeredEvents];
      }
    }

    // Apply time increment if any
    const tcConfig = TIME_CONTROLS[state.timeControl];
    const updatedClocks = {
      ...state.clocks,
      [moveResult.color]: state.clocks[moveResult.color] + tcConfig.incrementMs,
    };

    set({
      fen: chessInstance.fen(),
      turn: chessInstance.turn(),
      selectedSquare: null,
      legalMoves: [],
      lastMove: { from: moveResult.from, to: moveResult.to },
      inCheck,
      checkedKingSquare,
      history: [...state.history, moveRecord],
      capturedByWhite: nextCapturedByWhite,
      capturedByBlack: nextCapturedByBlack,
      materialAdvantage: computeMaterialAdvantage(nextCapturedByWhite, nextCapturedByBlack),
      pendingPromotion: null,
      clocks: updatedClocks,
      matchStatus: nextStatus,
      winner: nextWinner,
      endReason: nextEndReason,
      movingPieceAnim: {
        from: moveResult.from,
        to: moveResult.to,
        piece: moveResult.promotion ?? moveResult.piece,
        color: moveResult.color,
        startedAt: now,
        durationMs: moveResult.captured ? 340 : 250,
        isCapture: Boolean(moveResult.captured),
      },
      activeSpecialAnimation: nextActiveSpecial,
      specialAnimationQueue: nextQueue,
    });

    if (nextStatus === 'PLAYING') {
      scheduleBotTurnIfNeeded();
    }

    return true;
  };

  const resetBoardForNewMatch = () => {
    clearPendingTimers();
    chessInstance = new Chess();
    const tc = TIME_CONTROLS[get().timeControl];
    set({
      fen: chessInstance.fen(),
      turn: 'w',
      selectedSquare: null,
      legalMoves: [],
      lastMove: null,
      inCheck: false,
      checkedKingSquare: null,
      history: [],
      capturedByWhite: [],
      capturedByBlack: [],
      materialAdvantage: 0,
      pendingPromotion: null,
      clocks: { w: tc.initialMs, b: tc.initialMs },
      matchStatus: 'PLAYING',
      winner: null,
      endReason: '',
      isBotThinking: false,
      boardFlipped: false,
      movingPieceAnim: null,
      activeSpecialAnimation: null,
      specialAnimationQueue: [],
      isMatchmaking: false,
      matchmakingProgress: 0,
      matchmakingStatus: '',
      lobbyCharacterPose: 'idle',
    });
  };

  return {
    screen: 'INTRO',
    lobbyTab: 'PLAY',
    soundMuted: false,

    playerName: 'COMMANDER_X',
    playerElo: 1842,
    selectedCharacterId: CHARACTER_REGISTRY[0].id,
    selectedBoardThemeId: BOARD_THEME_REGISTRY[0].id,
    selectedPieceSkinId: PIECE_SKIN_REGISTRY[0].id,
    lobbyCharacterPose: 'idle',

    gameMode: 'AI',
    timeControl: '5+0',
    botDifficulty: 'NORMAL',
    cinematicsEnabled: true,
    isMatchmaking: false,
    matchmakingStatus: '',
    matchmakingProgress: 0,

    fen: chessInstance.fen(),
    turn: 'w',
    selectedSquare: null,
    legalMoves: [],
    lastMove: null,
    inCheck: false,
    checkedKingSquare: null,
    history: [],
    capturedByWhite: [],
    capturedByBlack: [],
    materialAdvantage: 0,
    pendingPromotion: null,
    clocks: { w: TIME_CONTROLS['5+0'].initialMs, b: TIME_CONTROLS['5+0'].initialMs },
    matchStatus: 'PLAYING',
    winner: null,
    endReason: '',
    isBotThinking: false,
    boardFlipped: false,
    movingPieceAnim: null,

    activeSpecialAnimation: null,
    specialAnimationQueue: [],

    setScreen: (screen) => set({ screen }),

    finishIntro: () => {
      soundEngine.stopIntroTrack();
      soundEngine.play('uiReady');
      set({ screen: 'LOBBY', lobbyCharacterPose: 'idle' });
    },

    setLobbyTab: (lobbyTab) => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set({ lobbyTab });
    },

    toggleMute: () => {
      const next = !get().soundMuted;
      soundEngine.setMuted(next);
      set({ soundMuted: next });
    },

    selectCharacter: (id) => {
      soundEngine.unlock();
      soundEngine.play('uiEquip');
      set({ selectedCharacterId: id, lobbyCharacterPose: 'emote' });
      setTimeout(() => {
        if (!get().isMatchmaking) {
          set({ lobbyCharacterPose: 'idle' });
        }
      }, 1250);
    },

    selectBoardTheme: (id) => {
      soundEngine.unlock();
      soundEngine.play('uiEquip');
      set({ selectedBoardThemeId: id });
    },

    selectPieceSkin: (id) => {
      soundEngine.unlock();
      soundEngine.play('uiEquip');
      set({ selectedPieceSkinId: id });
    },

    triggerLobbyEmote: () => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set({ lobbyCharacterPose: 'emote' });
      setTimeout(() => {
        if (!get().isMatchmaking) {
          set({ lobbyCharacterPose: 'idle' });
        }
      }, 1500);
    },

    setGameMode: (gameMode) => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set({ gameMode });
    },

    setTimeControl: (timeControl) => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      const tc = TIME_CONTROLS[timeControl];
      set({ timeControl, clocks: { w: tc.initialMs, b: tc.initialMs } });
    },

    setBotDifficulty: (botDifficulty) => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set({ botDifficulty });
    },

    toggleCinematics: () => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set((s) => ({ cinematicsEnabled: !s.cinematicsEnabled }));
    },

    toggleBoardFlip: () => {
      soundEngine.unlock();
      soundEngine.play('uiClick');
      set((s) => ({ boardFlipped: !s.boardFlipped }));
    },

    startMatchmaking: () => {
      if (get().isMatchmaking) return;
      soundEngine.unlock();
      soundEngine.play('uiReady');
      clearPendingTimers();

      const modeLabel =
        get().gameMode === 'AI' ? 'CALIBRAGE ADVERSAIRE IA...' : 'PRÉPARATION DUEL LOCAL 1V1...';

      set({
        isMatchmaking: true,
        lobbyCharacterPose: 'ready',
        matchmakingStatus: 'CONNEXION AU SERVEUR ARÈNE...',
        matchmakingProgress: 20,
      });

      matchmakingTimers.push(
        setTimeout(() => {
          set({ matchmakingStatus: modeLabel, matchmakingProgress: 62 });
        }, 580),
      );

      matchmakingTimers.push(
        setTimeout(() => {
          soundEngine.play('matchFound');
          set({
            matchmakingStatus: 'MATCH TROUVÉ — CHARGEMENT DE L’ARÈNE !',
            matchmakingProgress: 100,
          });
        }, 1250),
      );

      matchmakingTimers.push(
        setTimeout(() => {
          resetBoardForNewMatch();
          set({ screen: 'MATCH' });
        }, 1780),
      );
    },

    cancelMatchmaking: () => {
      clearPendingTimers();
      soundEngine.play('uiClick');
      set({
        isMatchmaking: false,
        lobbyCharacterPose: 'idle',
        matchmakingStatus: '',
        matchmakingProgress: 0,
      });
    },

    startMatchImmediate: () => {
      resetBoardForNewMatch();
      set({ screen: 'MATCH' });
    },

    rematch: () => {
      soundEngine.unlock();
      soundEngine.play('uiReady');
      resetBoardForNewMatch();
    },

    resignMatch: () => {
      const state = get();
      if (state.matchStatus !== 'PLAYING') return;
      clearPendingTimers();
      const winner: Color = state.turn === 'w' ? 'b' : 'w';
      soundEngine.play('defeat');
      set({
        matchStatus: 'RESIGNED',
        winner,
        endReason:
          state.turn === 'w'
            ? 'Abandon des Blancs — Victoire des Noirs.'
            : 'Abandon des Noirs — Victoire des Blancs.',
        selectedSquare: null,
        legalMoves: [],
        pendingPromotion: null,
        isBotThinking: false,
      });
    },

    returnToLobby: () => {
      clearPendingTimers();
      soundEngine.play('uiClick');
      set({
        screen: 'LOBBY',
        lobbyTab: 'PLAY',
        lobbyCharacterPose: 'idle',
        isMatchmaking: false,
        matchmakingProgress: 0,
        activeSpecialAnimation: null,
        specialAnimationQueue: [],
        isBotThinking: false,
        pendingPromotion: null,
      });
    },

    selectSquare: (square) => {
      soundEngine.unlock();
      const state = get();
      if (state.matchStatus !== 'PLAYING') return;
      if (state.pendingPromotion) return;
      if (state.gameMode === 'AI' && state.turn === 'b') return;

      // Attempt move if clicked square is a legal destination
      if (state.selectedSquare) {
        const matchingMoves = state.legalMoves.filter((m) => m.to === square);
        if (matchingMoves.length > 0) {
          const isPromo = matchingMoves.some((m) => Boolean(m.promotion));
          if (isPromo) {
            soundEngine.play('uiClick');
            set({
              pendingPromotion: {
                from: state.selectedSquare,
                to: square,
                color: state.turn,
              },
              selectedSquare: null,
              legalMoves: [],
            });
            return;
          }

          executeValidatedMove(state.selectedSquare, square);
          return;
        }
      }

      // Deselect if clicking the currently selected square again
      if (state.selectedSquare === square) {
        set({ selectedSquare: null, legalMoves: [] });
        return;
      }

      // Select piece belonging to active player
      const piece = chessInstance.get(square);
      if (piece && piece.color === state.turn) {
        const moves = chessInstance.moves({ square, verbose: true });
        soundEngine.play('uiHover');
        set({ selectedSquare: square, legalMoves: moves });
      } else {
        set({ selectedSquare: null, legalMoves: [] });
      }
    },

    confirmPromotion: (piece) => {
      const pending = get().pendingPromotion;
      if (!pending) return;
      executeValidatedMove(pending.from, pending.to, piece);
    },

    cancelPromotion: () => {
      soundEngine.play('uiClick');
      set({ pendingPromotion: null });
    },

    tickClock: (deltaMs) => {
      const state = get();
      if (
        state.screen !== 'MATCH' ||
        state.matchStatus !== 'PLAYING' ||
        state.activeSpecialAnimation !== null
      ) {
        return;
      }

      const activeColor = state.turn;
      const prevMs = state.clocks[activeColor];
      const nextMs = Math.max(0, prevMs - deltaMs);

      // Subtle low-time warning tick under 10 seconds
      if (
        nextMs > 0 &&
        nextMs < 10000 &&
        Math.floor(prevMs / 1000) !== Math.floor(nextMs / 1000)
      ) {
        soundEngine.play('lowTimeTick');
      }

      if (nextMs <= 0) {
        clearPendingTimers();
        const winner: Color = activeColor === 'w' ? 'b' : 'w';
        soundEngine.play(winner === 'w' ? 'victory' : 'defeat');
        set({
          clocks: { ...state.clocks, [activeColor]: 0 },
          matchStatus: 'TIMEOUT',
          winner,
          endReason:
            activeColor === 'w'
              ? 'Temps écoulé pour les Blancs — Victoire des Noirs.'
              : 'Temps écoulé pour les Noirs — Victoire des Blancs.',
          selectedSquare: null,
          legalMoves: [],
          pendingPromotion: null,
          isBotThinking: false,
        });
        return;
      }

      set({
        clocks: {
          ...state.clocks,
          [activeColor]: nextMs,
        },
      });
    },

    completeActiveSpecialAnimation: () => {
      const state = get();
      if (state.specialAnimationQueue.length > 0) {
        const [nextEvent, ...rest] = state.specialAnimationQueue;
        set({
          activeSpecialAnimation: {
            ...nextEvent,
            startedAt: performance.now(),
          },
          specialAnimationQueue: rest,
        });
      } else {
        set({ activeSpecialAnimation: null });
      }
    },

    clearMovingPieceAnim: () => {
      set({ movingPieceAnim: null });
    },
  };
});
