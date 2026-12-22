import { memo, useMemo, useState } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { motion } from 'framer-motion';
import { getBoardThemeById, getPieceSkinById } from '../../assets/registry';
import { useChessStore } from '../../engine/chessStore';

interface PieceSVGProps {
  type: PieceSymbol;
  color: Color;
  fill: string;
  stroke: string;
  accent: string;
}

/**
 * Crisp custom vector 2D chess pieces inspired by tournament / Chess.com silhouettes,
 * dynamically tinted by the active PieceSkinConfig from the Locker.
 */
const ChessPieceSVG = memo(function ChessPieceSVG({
  type,
  fill,
  stroke,
  accent,
}: PieceSVGProps) {
  return (
    <svg
      viewBox="0 0 45 45"
      className="w-[82%] h-[82%] drop-shadow-[0_3px_5px_rgba(0,0,0,0.65)] select-none pointer-events-none"
    >
      {type === 'p' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" />
          <line x1="14.5" y1="36.2" x2="30.5" y2="36.2" stroke={accent} strokeWidth="2.1" />
        </g>
      )}

      {type === 'r' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <line x1="14" y1="29.5" x2="31" y2="29.5" stroke={accent} strokeWidth="2" />
          <line x1="14" y1="17" x2="31" y2="17" stroke={accent} strokeWidth="1.8" />
        </g>
      )}

      {type === 'n' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15" cy="15.5" r="1.2" fill={accent} stroke="none" />
          <path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39" fill="none" stroke={accent} strokeWidth="1.8" />
        </g>
      )}

      {type === 'b' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.6" fill={accent} stroke={stroke} strokeWidth="1.4" />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke={accent} strokeWidth="2" />
        </g>
      )}

      {type === 'q' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.5" fill={accent} />
          <circle cx="14" cy="9" r="2.5" fill={accent} />
          <circle cx="22.5" cy="7.5" r="2.7" fill={accent} />
          <circle cx="31" cy="9" r="2.5" fill={accent} />
          <circle cx="39" cy="12" r="2.5" fill={accent} />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={accent} strokeWidth="1.8" />
        </g>
      )}

      {type === 'k' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={accent} strokeWidth="2.4" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" fill="none" stroke={accent} strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
});

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function ChessBoard2D() {
  const fen = useChessStore((s) => s.fen);
  const turn = useChessStore((s) => s.turn);
  const gameMode = useChessStore((s) => s.gameMode);
  const matchStatus = useChessStore((s) => s.matchStatus);
  const selectedSquare = useChessStore((s) => s.selectedSquare);
  const legalMoves = useChessStore((s) => s.legalMoves);
  const lastMove = useChessStore((s) => s.lastMove);
  const checkedKingSquare = useChessStore((s) => s.checkedKingSquare);
  const boardFlipped = useChessStore((s) => s.boardFlipped);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);
  const selectedPieceSkinId = useChessStore((s) => s.selectedPieceSkinId);
  const activeSpecialAnimation = useChessStore((s) => s.activeSpecialAnimation);
  const selectSquare = useChessStore((s) => s.selectSquare);

  const [dragOrigin, setDragOrigin] = useState<Square | null>(null);

  const boardTheme = getBoardThemeById(selectedBoardThemeId);
  const pieceSkin = getPieceSkinById(selectedPieceSkinId);

  const boardGrid = useMemo(() => {
    const chess = new Chess(fen);
    return chess.board();
  }, [fen]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<Square, boolean>();
    for (const m of legalMoves) {
      map.set(m.to, Boolean(m.captured) || m.flags.includes('e'));
    }
    return map;
  }, [legalMoves]);

  const orderedRanks = boardFlipped ? [...RANKS].reverse() : [...RANKS];
  const orderedFiles = boardFlipped ? [...FILES].reverse() : [...FILES];

  const isInteractive =
    matchStatus === 'PLAYING' && !(gameMode === 'AI' && turn === 'b');

  const isImpactShaking =
    activeSpecialAnimation !== null &&
    (activeSpecialAnimation.trigger === 'capture' ||
      activeSpecialAnimation.trigger === 'check' ||
      activeSpecialAnimation.trigger === 'checkmate');

  return (
    <motion.div
      animate={
        isImpactShaking
          ? { x: [0, -5, 5, -3, 3, 0], y: [0, 3, -3, 2, 0] }
          : { x: 0, y: 0 }
      }
      transition={{ duration: 0.36 }}
      className="relative aspect-square w-full max-w-[min(60vh,520px)] xl:max-w-[min(64vh,560px)] rounded-2xl p-2 sm:p-2.5 shadow-[0_20px_70px_rgba(0,0,0,0.75)] border-2 backdrop-blur-md"
      style={{
        backgroundColor: `${boardTheme.frameColor}e6`,
        borderColor: `${boardTheme.frameAccent}99`,
        boxShadow: `0 0 42px ${boardTheme.frameAccent}2e, 0 22px 60px rgba(0,0,0,0.8)`,
      }}
    >
      {/* 8x8 2D Board Grid */}
      <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-xl overflow-hidden border border-white/10">
        {orderedRanks.map((rank, displayRow) =>
          orderedFiles.map((file, displayCol) => {
            const square = `${file}${rank}` as Square;
            const boardRow = 8 - parseInt(rank, 10);
            const boardCol = file.charCodeAt(0) - 97;
            const piece = boardGrid[boardRow][boardCol];
            const isLight = (boardRow + boardCol) % 2 === 0;

            const isSelected = selectedSquare === square;
            const isLastMove = lastMove?.from === square || lastMove?.to === square;
            const isCheckedKing = checkedKingSquare === square;
            const isLegalTarget = legalTargetMap.has(square);
            const isCaptureTarget = legalTargetMap.get(square) === true;
            const isSpecialTarget = activeSpecialAnimation?.targetSquare === square;

            const canDragPiece =
              isInteractive && piece !== null && piece.color === turn;

            return (
              <div
                key={square}
                role="button"
                tabIndex={-1}
                aria-label={`Case ${square}`}
                onClick={() => selectSquare(square)}
                onDragOver={(e) => {
                  if (dragOrigin && isLegalTarget) {
                    e.preventDefault();
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragOrigin && dragOrigin !== square) {
                    selectSquare(square);
                  }
                  setDragOrigin(null);
                }}
                className="relative flex items-center justify-center select-none transition-colors duration-100 cursor-pointer"
                style={{
                  backgroundColor: isLight
                    ? boardTheme.lightSquare
                    : boardTheme.darkSquare,
                }}
              >
                {/* Last Move Highlight */}
                {isLastMove && !isSelected && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: 'rgba(250, 204, 21, 0.28)' }}
                  />
                )}

                {/* Selected Square Highlight */}
                {isSelected && (
                  <div
                    className="pointer-events-none absolute inset-0 ring-2 ring-inset"
                    style={{
                      backgroundColor: `${boardTheme.highlightSelected}48`,
                      boxShadow: `inset 0 0 18px ${boardTheme.highlightSelected}99`,
                    }}
                  />
                )}

                {/* Checked King Danger Glow */}
                {isCheckedKing && (
                  <div className="pointer-events-none absolute inset-0 bg-rose-500/55 animate-pulse shadow-[inset_0_0_20px_rgba(239,68,68,0.95)]" />
                )}

                {/* Special Animation Impact Burst on Target Square */}
                {isSpecialTarget && activeSpecialAnimation && (
                  <motion.div
                    key={activeSpecialAnimation.id}
                    initial={{ scale: 0.3, opacity: 0.95 }}
                    animate={{ scale: 1.35, opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="pointer-events-none absolute inset-1 rounded-full border-4"
                    style={{ borderColor: activeSpecialAnimation.preset.flashColor }}
                  />
                )}

                {/* Algebraic Rank Coordinate (left edge) */}
                {displayCol === 0 && (
                  <span
                    className="pointer-events-none absolute top-0.5 left-1 font-mono-clock text-[9px] sm:text-[10px] font-bold leading-none opacity-80"
                    style={{
                      color: isLight ? boardTheme.darkSquare : boardTheme.lightSquare,
                    }}
                  >
                    {rank}
                  </span>
                )}

                {/* Algebraic File Coordinate (bottom edge) */}
                {displayRow === 7 && (
                  <span
                    className="pointer-events-none absolute bottom-0.5 right-1 font-mono-clock text-[9px] sm:text-[10px] font-bold leading-none uppercase opacity-80"
                    style={{
                      color: isLight ? boardTheme.darkSquare : boardTheme.lightSquare,
                    }}
                  >
                    {file}
                  </span>
                )}

                {/* Legal Quiet Move Indicator */}
                {isLegalTarget && !isCaptureTarget && (
                  <span
                    className="pointer-events-none w-[30%] h-[30%] rounded-full shadow-md"
                    style={{
                      backgroundColor: `${boardTheme.highlightMove}cc`,
                      boxShadow: `0 0 10px ${boardTheme.highlightMove}`,
                    }}
                  />
                )}

                {/* Legal Capture Target Ring */}
                {isLegalTarget && isCaptureTarget && (
                  <span
                    className="pointer-events-none absolute inset-1 rounded-full border-[3px] sm:border-4 animate-pulse"
                    style={{
                      borderColor: boardTheme.highlightCapture,
                      boxShadow: `0 0 12px ${boardTheme.highlightCapture}`,
                    }}
                  />
                )}

                {/* 2D Chess Piece */}
                {piece && (
                  <motion.div
                    key={`${piece.color}-${piece.type}-${square}`}
                    initial={
                      lastMove?.to === square
                        ? { scale: 1.18, y: -4 }
                        : { scale: 1, y: 0 }
                    }
                    animate={{
                      scale: isSelected ? 1.1 : 1,
                      y: isSelected ? -2 : 0,
                    }}
                    transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                    draggable={canDragPiece}
                    onDragStart={() => {
                      if (!canDragPiece) return;
                      setDragOrigin(square);
                      if (selectedSquare !== square) {
                        selectSquare(square);
                      }
                    }}
                    onDragEnd={() => setDragOrigin(null)}
                    className={`relative z-10 w-full h-full flex items-center justify-center ${
                      canDragPiece ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    <ChessPieceSVG
                      type={piece.type}
                      color={piece.color}
                      fill={
                        piece.color === 'w'
                          ? pieceSkin.whiteMaterial.color
                          : pieceSkin.blackMaterial.color
                      }
                      stroke={piece.color === 'w' ? '#0f172a' : '#e2e8f0'}
                      accent={
                        piece.color === 'w'
                          ? pieceSkin.whiteMaterial.accentColor
                          : pieceSkin.blackMaterial.accentColor
                      }
                    />
                  </motion.div>
                )}
              </div>
            );
          }),
        )}
      </div>
    </motion.div>
  );
}
