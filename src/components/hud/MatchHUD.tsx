import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  ChevronDown,
  ChevronUp,
  Crown,
  Film,
  Flag,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Swords,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CHARACTER_REGISTRY, getCharacterById } from '../../assets/registry';
import { ChessBoard2D } from '../chess2d/ChessBoard2D';
import { TIME_CONTROLS, useChessStore } from '../../engine/chessStore';

const PIECE_UNICODE: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const PROMOTION_CHOICES: Array<{ piece: 'q' | 'r' | 'b' | 'n'; label: string }> = [
  { piece: 'q', label: 'Dame' },
  { piece: 'r', label: 'Tour' },
  { piece: 'b', label: 'Fou' },
  { piece: 'n', label: 'Cavalier' },
];

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (clamped < 10000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:${seconds.toString().padStart(2, '0')}.${tenths}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

interface PlayerBannerProps {
  name: string;
  elo: number;
  subtitle: string;
  color: Color;
  clockMs: number;
  isActive: boolean;
  isBot?: boolean;
  capturedPieces: PieceSymbol[];
  advantage: number;
  accentColor: string;
}

function PlayerBanner({
  name,
  elo,
  subtitle,
  color,
  clockMs,
  isActive,
  isBot = false,
  capturedPieces,
  advantage,
  accentColor,
}: PlayerBannerProps) {
  const lowTime = clockMs < 20000;
  const capturedColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <div
      className={`pointer-events-auto w-full max-w-[min(60vh,520px)] xl:max-w-[min(64vh,560px)] flex items-center justify-between gap-3 px-3 py-2 rounded-xl border backdrop-blur-xl transition ${
        isActive
          ? 'bg-slate-900/92 border-cyan-400/75 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
          : 'bg-slate-950/78 border-white/10'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="relative w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-white/20"
          style={{
            background:
              color === 'w'
                ? `linear-gradient(135deg, #1e293b, ${accentColor})`
                : 'linear-gradient(135deg, #1e1b4b, #9333ea)',
          }}
        >
          {isBot ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-white" />}
          <span
            className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-slate-950 ${
              color === 'w' ? 'bg-white' : 'bg-slate-900'
            }`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-xs sm:text-sm tracking-wide text-white truncate">
              {name}
            </span>
            <span className="font-mono-clock text-[10px] sm:text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-amber-300 font-semibold">
              {elo}
            </span>
          </div>
          <div className="flex items-center gap-1 text-xs text-slate-400 min-h-[16px]">
            {capturedPieces.length > 0 ? (
              <div className="flex items-center flex-wrap leading-none text-sm text-slate-200">
                {capturedPieces.map((p, idx) => (
                  <span key={`${p}-${idx}`} className="-mr-0.5">
                    {PIECE_UNICODE[capturedColor][p]}
                  </span>
                ))}
                {advantage > 0 && (
                  <span className="ml-1.5 text-[11px] font-mono-clock font-bold text-emerald-400">
                    +{advantage}
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[11px] text-slate-400 truncate">{subtitle}</span>
            )}
          </div>
        </div>
      </div>

      {/* Digital Chess Clock */}
      <div
        className={`px-3 py-1 rounded-lg font-mono-clock font-bold text-base sm:text-lg tracking-wider border shrink-0 transition ${
          isActive
            ? lowTime
              ? 'bg-rose-600/90 border-rose-300 text-white animate-pulse shadow-[0_0_20px_rgba(244,63,94,0.65)]'
              : 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-[0_0_18px_rgba(34,211,238,0.45)]'
            : 'bg-slate-900/90 text-slate-400 border-white/10'
        }`}
      >
        {formatClock(clockMs)}
      </div>
    </div>
  );
}

export function MatchHUD() {
  const playerName = useChessStore((s) => s.playerName);
  const playerElo = useChessStore((s) => s.playerElo);
  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const gameMode = useChessStore((s) => s.gameMode);
  const botDifficulty = useChessStore((s) => s.botDifficulty);
  const timeControl = useChessStore((s) => s.timeControl);
  const cinematicsEnabled = useChessStore((s) => s.cinematicsEnabled);
  const toggleCinematics = useChessStore((s) => s.toggleCinematics);
  const soundMuted = useChessStore((s) => s.soundMuted);
  const toggleMute = useChessStore((s) => s.toggleMute);
  const toggleBoardFlip = useChessStore((s) => s.toggleBoardFlip);
  const boardFlipped = useChessStore((s) => s.boardFlipped);

  const turn = useChessStore((s) => s.turn);
  const inCheck = useChessStore((s) => s.inCheck);
  const history = useChessStore((s) => s.history);
  const capturedByWhite = useChessStore((s) => s.capturedByWhite);
  const capturedByBlack = useChessStore((s) => s.capturedByBlack);
  const materialAdvantage = useChessStore((s) => s.materialAdvantage);
  const clocks = useChessStore((s) => s.clocks);
  const matchStatus = useChessStore((s) => s.matchStatus);
  const winner = useChessStore((s) => s.winner);
  const endReason = useChessStore((s) => s.endReason);
  const isBotThinking = useChessStore((s) => s.isBotThinking);
  const pendingPromotion = useChessStore((s) => s.pendingPromotion);
  const activeSpecialAnimation = useChessStore((s) => s.activeSpecialAnimation);

  const confirmPromotion = useChessStore((s) => s.confirmPromotion);
  const cancelPromotion = useChessStore((s) => s.cancelPromotion);
  const resignMatch = useChessStore((s) => s.resignMatch);
  const rematch = useChessStore((s) => s.rematch);
  const returnToLobby = useChessStore((s) => s.returnToLobby);

  const [historyOpen, setHistoryOpen] = useState(true);
  const historyScrollRef = useRef<HTMLDivElement>(null);

  const activeChar = getCharacterById(selectedCharacterId);
  const opponentChar = useMemo(() => {
    return (
      CHARACTER_REGISTRY.find((c) => c.id !== selectedCharacterId) ?? CHARACTER_REGISTRY[1]
    );
  }, [selectedCharacterId]);
  const tcConfig = TIME_CONTROLS[timeControl];

  useEffect(() => {
    if (historyScrollRef.current) {
      historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight;
    }
  }, [history.length]);

  const pairedMoves: Array<{
    moveNumber: number;
    white?: (typeof history)[number];
    black?: (typeof history)[number];
  }> = [];

  for (let i = 0; i < history.length; i += 2) {
    pairedMoves.push({
      moveNumber: Math.floor(i / 2) + 1,
      white: history[i],
      black: history[i + 1],
    });
  }

  const blackPlayerName =
    gameMode === 'AI'
      ? botDifficulty === 'HARD'
        ? 'BOT_MAÎTRE_AI'
        : 'BOT_TACTIQUE_AI'
      : 'RIVAL_LOCAL_P2';
  const blackPlayerElo = gameMode === 'AI' ? (botDifficulty === 'HARD' ? 2150 : 1780) : 1820;

  const topColor: Color = boardFlipped ? 'w' : 'b';
  const bottomColor: Color = boardFlipped ? 'b' : 'w';

  const getPlayerProps = (c: Color) =>
    c === 'w'
      ? {
          name: playerName,
          elo: playerElo,
          subtitle: `${activeChar.name} (3D) • Blancs`,
          color: 'w' as Color,
          clockMs: clocks.w,
          isActive: matchStatus === 'PLAYING' && turn === 'w',
          isBot: false,
          capturedPieces: capturedByWhite,
          advantage: materialAdvantage > 0 ? materialAdvantage : 0,
          accentColor: activeChar.palette.accent,
        }
      : {
          name: blackPlayerName,
          elo: blackPlayerElo,
          subtitle: `${opponentChar.name} (3D) • ${gameMode === 'AI' ? 'IA' : 'Local'}`,
          color: 'b' as Color,
          clockMs: clocks.b,
          isActive: matchStatus === 'PLAYING' && turn === 'b',
          isBot: gameMode === 'AI',
          capturedPieces: capturedByBlack,
          advantage: materialAdvantage < 0 ? -materialAdvantage : 0,
          accentColor: '#c084fc',
        };

  // Gently fade/recede the 2D board during dramatic 3D character special cutscenes
  const isCinematicSpotlight =
    activeSpecialAnimation !== null &&
    (cinematicsEnabled || activeSpecialAnimation.trigger === 'checkmate');

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* SPECIAL ANIMATION FLASH & KINETIC CALLOUT BANNER */}
      <AnimatePresence>
        {activeSpecialAnimation && (
          <>
            <motion.div
              key={`${activeSpecialAnimation.id}-flash`}
              initial={{ opacity: 0.72 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none fixed inset-0 z-30"
              style={{
                background: `radial-gradient(circle, transparent 42%, ${activeSpecialAnimation.preset.flashColor}88 100%)`,
              }}
            />

            <motion.div
              key={activeSpecialAnimation.id}
              initial={{ opacity: 0, scale: 1.32, y: -18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -10 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 text-center"
            >
              <div
                className="fn-skew px-7 py-2 rounded-lg border-2 backdrop-blur-md shadow-2xl"
                style={{
                  backgroundColor: 'rgba(7, 10, 24, 0.88)',
                  borderColor: activeSpecialAnimation.preset.flashColor,
                  boxShadow: `0 0 36px ${activeSpecialAnimation.preset.flashColor}66`,
                }}
              >
                <div className="fn-unskew">
                  <div
                    className="text-[10px] font-display font-bold tracking-[0.34em] uppercase"
                    style={{ color: activeSpecialAnimation.preset.flashColor }}
                  >
                    {activeSpecialAnimation.actorColor === 'w'
                      ? activeChar.name
                      : opponentChar.name}{' '}
                    • {activeSpecialAnimation.san}
                  </div>
                  <div className="font-display font-extrabold italic text-2xl sm:text-4xl tracking-wider text-white">
                    {activeSpecialAnimation.preset.label}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* COMPACT TOP ACTION BAR */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 z-30">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={returnToLobby}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/82 hover:bg-slate-800 border border-white/15 text-xs font-display font-bold tracking-wider text-slate-200 backdrop-blur-md transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-300" />
            <span>LOBBY</span>
          </button>

          <button
            type="button"
            onClick={toggleCinematics}
            title="Activer ou désactiver les gros plans 3D lors des animations spéciales"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-display font-bold tracking-wider backdrop-blur-md transition cursor-pointer ${
              cinematicsEnabled
                ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                : 'bg-slate-950/82 border-white/15 text-slate-400'
            }`}
          >
            {cinematicsEnabled ? (
              <Film className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Zap className="w-3.5 h-3.5 text-cyan-300" />
            )}
            <span className="hidden md:inline">
              {cinematicsEnabled ? 'MODE SPECTACLE 3D' : 'MODE RAPIDE'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleBoardFlip}
            title="Retourner le plateau 2D"
            className="p-1.5 rounded-lg bg-slate-950/82 hover:bg-slate-800 border border-white/15 text-slate-200 backdrop-blur-md transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-cyan-300" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title="Audio ON/OFF"
            className="p-1.5 rounded-lg bg-slate-950/82 hover:bg-slate-800 border border-white/15 text-slate-200 backdrop-blur-md transition cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            )}
          </button>
        </div>

        {/* Live Turn & Mode Pill */}
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-950/82 border border-white/10 backdrop-blur-md">
          <Swords className="w-3.5 h-3.5 text-amber-400" />
          <span className="font-display text-[11px] font-bold tracking-[0.16em] text-slate-300 uppercase">
            {tcConfig.label}
          </span>
          <span className="text-slate-600">•</span>
          <span
            className={`w-2 h-2 rounded-full ${
              inCheck
                ? 'bg-rose-500 animate-ping'
                : turn === 'w'
                  ? 'bg-cyan-300'
                  : 'bg-purple-400'
            }`}
          />
          <span className="font-display text-[11px] font-bold tracking-wider text-white">
            {matchStatus !== 'PLAYING'
              ? 'PARTIE TERMINÉE'
              : isBotThinking
                ? 'IA RÉFLÉCHIT...'
                : inCheck
                  ? `ÉCHEC ! TRAIT AUX ${turn === 'w' ? 'BLANCS' : 'NOIRS'}`
                  : `TRAIT AUX ${turn === 'w' ? 'BLANCS' : 'NOIRS'}`}
          </span>
        </div>

        {/* Quick Match Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={matchStatus !== 'PLAYING'}
            onClick={resignMatch}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-35 disabled:cursor-not-allowed border border-rose-400/35 text-[11px] font-display font-bold tracking-wider text-rose-200 backdrop-blur-md transition cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">ABANDON</span>
          </button>

          <button
            type="button"
            onClick={rematch}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/45 text-[11px] font-display font-bold tracking-wider text-amber-200 backdrop-blur-md transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">REVANCHE</span>
          </button>
        </div>
      </header>

      {/* CENTER PLAYABLE 2D CHESSBOARD COLUMN (FLANKED BY LIVE 3D CHAMPIONS ON LEFT & RIGHT) */}
      <motion.div
        animate={{
          opacity: isCinematicSpotlight ? 0.14 : 1,
          scale: isCinematicSpotlight ? 0.92 : 1,
        }}
        transition={{ duration: 0.25 }}
        className="flex-1 flex flex-col items-center justify-center gap-2 sm:gap-2.5 my-1 min-h-0"
      >
        <PlayerBanner {...getPlayerProps(topColor)} />
        <div className="pointer-events-auto w-full flex items-center justify-center">
          <ChessBoard2D />
        </div>
        <PlayerBanner {...getPlayerProps(bottomColor)} />
      </motion.div>

      {/* BOTTOM FLANKS: 3D CHAMPION NAMEPLATES + COMPACT SAN NOTATION DRAWER */}
      <div className="pointer-events-none hidden lg:flex items-end justify-between gap-4">
        {/* Left 3D Champion Nameplate (White) */}
        <div
          className={`px-3.5 py-2 rounded-xl border backdrop-blur-md transition ${
            turn === 'w' && matchStatus === 'PLAYING'
              ? 'bg-slate-950/82 border-cyan-400/70 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
              : 'bg-slate-950/65 border-white/10'
          }`}
        >
          <div className="text-[10px] font-display font-bold tracking-[0.24em] text-cyan-300 uppercase">
            BLANCS • CHAMPION 3D
          </div>
          <div className="font-display font-bold text-sm text-white flex items-center gap-2">
            <span>{activeChar.name}</span>
            <span className="text-[10px] text-slate-400 font-normal">{activeChar.title}</span>
          </div>
        </div>

        {/* Right 3D Champion Nameplate + Compact Collapsible SAN Log */}
        <div className="pointer-events-auto flex flex-col items-end gap-2 w-72">
          <div className="w-full rounded-xl bg-slate-950/82 border border-white/15 backdrop-blur-xl overflow-hidden shadow-xl">
            <button
              type="button"
              onClick={() => setHistoryOpen((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/5 transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5 font-display font-bold text-[11px] tracking-[0.18em] text-slate-200 uppercase">
                <ScrollText className="w-3.5 h-3.5 text-cyan-300" />
                <span>HISTORIQUE SAN ({history.length})</span>
              </span>
              {historyOpen ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {historyOpen && (
              <div
                ref={historyScrollRef}
                className="max-h-32 overflow-y-auto gaming-scroll px-2.5 pb-2.5 border-t border-white/10"
              >
                {pairedMoves.length === 0 ? (
                  <p className="text-[11px] text-slate-500 text-center py-3 font-display tracking-wider">
                    JOUEZ UN COUP SUR LE PLATEAU 2D
                  </p>
                ) : (
                  <div className="space-y-0.5 pt-1.5 font-mono-clock text-xs">
                    {pairedMoves.map((row) => (
                      <div
                        key={row.moveNumber}
                        className="grid grid-cols-[30px_1fr_1fr] items-center px-1.5 py-0.5 rounded bg-white/[0.03]"
                      >
                        <span className="text-slate-500">{row.moveNumber}.</span>
                        <span
                          className={`font-semibold ${
                            row.white?.isCheckmate
                              ? 'text-amber-300'
                              : row.white?.isCheck
                                ? 'text-rose-400'
                                : 'text-slate-100'
                          }`}
                        >
                          {row.white?.san ?? ''}
                        </span>
                        <span
                          className={`font-semibold ${
                            row.black?.isCheckmate
                              ? 'text-amber-300'
                              : row.black?.isCheck
                                ? 'text-rose-400'
                                : 'text-slate-300'
                          }`}
                        >
                          {row.black?.san ?? ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            className={`px-3.5 py-2 rounded-xl border backdrop-blur-md transition text-right ${
              turn === 'b' && matchStatus === 'PLAYING'
                ? 'bg-slate-950/82 border-fuchsia-400/70 shadow-[0_0_20px_rgba(232,121,249,0.28)]'
                : 'bg-slate-950/65 border-white/10'
            }`}
          >
            <div className="text-[10px] font-display font-bold tracking-[0.24em] text-fuchsia-300 uppercase">
              NOIRS • CHAMPION 3D
            </div>
            <div className="font-display font-bold text-sm text-white flex items-center justify-end gap-2">
              <span className="text-[10px] text-slate-400 font-normal">{opponentChar.title}</span>
              <span>{opponentChar.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* PAWN PROMOTION MODAL */}
      <AnimatePresence>
        {pendingPromotion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 12 }}
              className="w-full max-w-sm p-5 rounded-2xl bg-slate-900 border border-amber-400/60 shadow-[0_0_50px_rgba(250,204,21,0.3)] text-center"
            >
              <Crown className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <h3 className="font-display font-bold text-xl tracking-wider text-white mb-1">
                PROMOTION DE PION
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Choisissez la pièce d’ascension sur {pendingPromotion.to.toUpperCase()}
              </p>

              <div className="grid grid-cols-4 gap-2 mb-4">
                {PROMOTION_CHOICES.map((opt) => (
                  <button
                    key={opt.piece}
                    type="button"
                    onClick={() => confirmPromotion(opt.piece)}
                    className="flex flex-col items-center justify-center py-3 rounded-xl bg-slate-800/90 hover:bg-amber-400 hover:text-slate-950 border border-white/15 hover:border-amber-200 transition cursor-pointer"
                  >
                    <span className="text-3xl leading-none mb-1">
                      {PIECE_UNICODE[pendingPromotion.color][opt.piece]}
                    </span>
                    <span className="font-display font-bold text-[10px] tracking-wider uppercase">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={cancelPromotion}
                className="text-xs font-display tracking-wider text-slate-400 hover:text-white cursor-pointer"
              >
                ANNULER
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GAME OVER VICTORY / DEFEAT / DRAW OVERLAY */}
      <AnimatePresence>
        {matchStatus !== 'PLAYING' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-40 flex items-end sm:items-center justify-center p-4 pb-8"
          >
            <motion.div
              initial={{ scale: 0.88, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 16 }}
              className="pointer-events-auto w-full max-w-md p-6 rounded-2xl bg-slate-950/88 border-2 border-amber-400/70 backdrop-blur-xl shadow-[0_0_60px_rgba(250,204,21,0.3)] text-center"
            >
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 mb-3 shadow-[0_0_25px_rgba(251,191,36,0.5)]">
                <Trophy className="w-8 h-8" />
              </div>

              <div className="font-display text-xs font-bold tracking-[0.3em] text-cyan-300 uppercase mb-1">
                FIN DE PARTIE • {history.length} COUPS
              </div>
              <h2 className="font-display font-extrabold italic text-3xl sm:text-4xl tracking-wider text-white mb-2">
                {winner === 'draw'
                  ? 'MATCH NUL'
                  : winner === 'w'
                    ? 'VICTOIRE ROYALE !'
                    : gameMode === 'AI'
                      ? 'DÉFAITE'
                      : 'VICTOIRE DES NOIRS !'}
              </h2>
              <p className="text-sm text-slate-300 mb-5">{endReason}</p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={rematch}
                  className="fn-skew fn-play-btn py-3 rounded-xl text-slate-950 font-display font-extrabold text-sm tracking-[0.16em] cursor-pointer"
                >
                  <span className="fn-unskew flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    <span>REVANCHE</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={returnToLobby}
                  className="fn-skew py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/20 text-white font-display font-bold text-sm tracking-[0.16em] transition cursor-pointer"
                >
                  <span className="fn-unskew flex items-center justify-center gap-2">
                    <ArrowLeft className="w-4 h-4" />
                    <span>LOBBY</span>
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
