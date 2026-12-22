import type { Color, Move, PieceSymbol, Square } from 'chess.js';
import {
  SPECIAL_ANIMATION_PRESETS,
  type SpecialAnimationPreset,
  type SpecialAnimationTrigger,
} from '../assets/registry';

export const SQUARE_SIZE = 1.05;
export const BOARD_ORIGIN_OFFSET = 3.5 * SQUARE_SIZE;

/**
 * Converts a chess algebraic square (e.g. "e4") into 3D world coordinates centered at (0, 0, 0).
 * White plays from +Z (rank 1) toward -Z (rank 8).
 */
export function squareToWorldPos(square: Square, y = 0): [number, number, number] {
  const file = square.charCodeAt(0) - 97; // a=0 .. h=7
  const rank = parseInt(square[1], 10) - 1; // 1=0 .. 8=7
  const x = file * SQUARE_SIZE - BOARD_ORIGIN_OFFSET;
  const z = (7 - rank) * SQUARE_SIZE - BOARD_ORIGIN_OFFSET;
  return [x, y, z];
}

export function getAllSquares(): Square[] {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['1', '2', '3', '4', '5', '6', '7', '8'];
  const squares: Square[] = [];
  for (const r of ranks) {
    for (const f of files) {
      squares.push(`${f}${r}` as Square);
    }
  }
  return squares;
}

export interface SpecialAnimationEvent {
  id: string;
  trigger: SpecialAnimationTrigger;
  preset: SpecialAnimationPreset;
  actorColor: Color;
  actorPiece: PieceSymbol;
  capturedPiece?: PieceSymbol;
  fromSquare: Square;
  targetSquare: Square;
  worldTarget: [number, number, number];
  san: string;
  startedAt: number;
}

export interface MoveContextForSpecialAnim {
  move: Move;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  checkedKingSquare: Square | null;
}

/**
 * Builds the ordered list of special animation events triggered by a chess move.
 * Priority: checkmate > stalemate > promotion > capture > check > castle.
 */
export function buildSpecialAnimationEvents(
  ctx: MoveContextForSpecialAnim,
): SpecialAnimationEvent[] {
  const events: SpecialAnimationEvent[] = [];
  const { move, isCheck, isCheckmate, isStalemate, checkedKingSquare } = ctx;
  const now = performance.now();

  const pushEvent = (trigger: SpecialAnimationTrigger, targetSq: Square) => {
    const preset = SPECIAL_ANIMATION_PRESETS[trigger];
    events.push({
      id: `${trigger}-${now}-${Math.random().toString(36).slice(2, 7)}`,
      trigger,
      preset,
      actorColor: move.color,
      actorPiece: move.piece,
      capturedPiece: move.captured,
      fromSquare: move.from,
      targetSquare: targetSq,
      worldTarget: squareToWorldPos(targetSq, 0.55),
      san: move.san,
      startedAt: now,
    });
  };

  if (isCheckmate) {
    pushEvent('checkmate', checkedKingSquare ?? move.to);
    return events;
  }

  if (isStalemate) {
    pushEvent('stalemate', move.to);
    return events;
  }

  if (move.promotion) {
    pushEvent('promotion', move.to);
  } else if (move.captured) {
    pushEvent('capture', move.to);
  } else if (move.flags.includes('k') || move.flags.includes('q')) {
    pushEvent('castle', move.to);
  }

  if (isCheck) {
    pushEvent('check', checkedKingSquare ?? move.to);
  }

  return events;
}

/**
 * Evaluates normalized progress [0..1], freeze-frame state, and time-scale multiplier
 * for an active special animation event.
 */
export function sampleSpecialAnimationFrame(event: SpecialAnimationEvent, nowMs: number) {
  const elapsed = Math.max(0, nowMs - event.startedAt);
  const { durationMs, freezeFrameMs, slowMotionFactor, cameraShake, chromaticBoost } = event.preset;
  const progress = Math.min(1, elapsed / durationMs);
  const inFreezeFrame = elapsed < freezeFrameMs;

  // Bell curve intensity that peaks near the impact and eases out cleanly
  const impactCurve = Math.sin(Math.min(1, progress * 1.15) * Math.PI);
  const shakeDecay = Math.max(0, 1 - progress * 1.35);
  const currentShake = cameraShake * shakeDecay;
  const currentChromatic = chromaticBoost * impactCurve;

  const timeScale = inFreezeFrame
    ? 0.05
    : progress < 0.65
      ? slowMotionFactor
      : slowMotionFactor + (1 - slowMotionFactor) * ((progress - 0.65) / 0.35);

  return {
    elapsed,
    progress,
    inFreezeFrame,
    impactCurve,
    currentShake,
    currentChromatic,
    timeScale,
    isFinished: elapsed >= durationMs,
  };
}
