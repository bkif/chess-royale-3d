import { useEffect, useRef } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bot,
  Crown,
  Film,
  Flag,
  RefreshCw,
  RotateCcw,
  Shield,
  Swords,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getCharacterById } from '../../assets/registry';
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
      className={`pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border backdrop-blur-xl transition ${
        isActive
          ? 'bg-slate-900/90 border-cyan-400/70 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
          : 'bg-slate-950/75 border-white/10'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="relative w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-white/20"
          style={{
            background:
              color === 'w'
                ? `linear-gradient(135deg, #1e293b, ${accentColor})`
                : 'linear-gradient(135deg, #1e1b4b, #9333ea)',
          }}
        >
          {isBot ? <Bot className="w-5 h-5 text-white" /> : <User className="w-5 h-5 text-white" />}
          <span
            className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-950 ${
              color === 'w' ? 'bg-white' : 'bg-slate-900'
            }`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm tracking-wide text-white truncate">
              {name}
            </span>
            <span className="font-mono-clock text-[11px] px-1.5 py-0.5 rounded bg-white/10 text-amber-300 font-semibold">
              {elo}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 min-h-[18px]">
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
        className={`px-3.5 py-1.5 rounded-lg font-mono-clock font-bold text-lg sm:text-xl tracking-wider border shrink-0 transition ${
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

  const historyScrollRef = useRef<HTMLDivElement>(null);
  const activeChar = getCharacterById(selectedCharacterId);
  const tcConfig = TIME_CONTROLS[timeControl];

  useEffect(() => {
    if (historyScrollRef.current) {
      historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight;
    }
  }, [history.length]);

  // Group SAN moves into rows [moveNumber, whiteMove, blackMove?]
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
          subtitle: `${activeChar.name} • Blancs`,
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
          subtitle: gameMode === 'AI' ? 'Minimax Alpha-Bêta • Noirs' : 'Pass-and-Play • Noirs',
          color: 'b' as Color,
          clockMs: clocks.b,
          isActive: matchStatus === 'PLAYING' && turn === 'b',
          isBot: gameMode === 'AI',
          capturedPieces: capturedByBlack,
          advantage: materialAdvantage < 0 ? -materialAdvantage : 0,
          accentColor: '#c084fc',
        };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* SPECIAL ANIMATION FLASH & KINETIC CALLOUT BANNER */}
      <AnimatePresence>
        {activeSpecialAnimation && (
          <>
            {/* Impact edge flash */}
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

            {/* Esport Callout Banner */}
            <motion.div
              key={activeSpecialAnimation.id}
              initial={{ opacity: 0, scale: 1.35, y: -18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -10 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-40 text-center"
            >
              <div
                className="fn-skew px-7 py-2.5 rounded-lg border-2 backdrop-blur-md shadow-2xl"
                style={{
                  backgroundColor: 'rgba(7, 10, 24, 0.86)',
                  borderColor: activeSpecialAnimation.preset.flashColor,
                  boxShadow: `0 0 36px ${activeSpecialAnimation.preset.flashColor}66`,
                }}
              >
                <div className="fn-unskew">
                  <div
                    className="text-[10px] font-display font-bold tracking-[0.34em] uppercase"
                    style={{ color: activeSpecialAnimation.preset.flashColor }}
                  >
                    {activeSpecialAnimation.preset.sublabel} • {activeSpecialAnimation.san}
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

      {/* MAIN RESPONSIVE LAYOUT: LEFT/CENTER PLAYFIELD BANNERS + RIGHT CHESS.COM PANEL */}
      <div className="flex-1 flex flex-col lg:flex-row justify-between gap-3 min-h-0">
        {/* Left/Center Column: Top & Bottom Player Banners + Quick Top Bar */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          {/* Top Bar + Top Player Banner */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 max-w-2xl">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={returnToLobby}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-white/15 text-xs font-display font-bold tracking-wider text-slate-200 backdrop-blur-md transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-cyan-300" />
                <span>LOBBY</span>
              </button>

              <button
                type="button"
                onClick={toggleCinematics}
                title="Activer ou désactiver les cinématiques d'animation spéciale"
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-display font-bold tracking-wider backdrop-blur-md transition cursor-pointer ${
                  cinematicsEnabled
                    ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-950/80 border-white/15 text-slate-400'
                }`}
              >
                {cinematicsEnabled ? (
                  <Film className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Zap className="w-3.5 h-3.5 text-cyan-300" />
                )}
                <span className="hidden sm:inline">
                  {cinematicsEnabled ? 'MODE SPECTACLE' : 'MODE RAPIDE'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleBoardFlip}
                title="Inverser la caméra du plateau"
                className="p-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-white/15 text-slate-200 backdrop-blur-md transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-cyan-300" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                title="Audio ON/OFF"
                className="p-2 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-white/15 text-slate-200 backdrop-blur-md transition cursor-pointer"
              >
                {soundMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-cyan-300" />
                )}
              </button>
            </div>

            <div className="w-full sm:w-80">
              <PlayerBanner {...getPlayerProps(topColor)} />
            </div>
          </div>

          {/* Bottom Player Banner + Live Turn Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 max-w-2xl mt-auto">
            <div className="w-full sm:w-80">
              <PlayerBanner {...getPlayerProps(bottomColor)} />
            </div>

            {matchStatus === 'PLAYING' && (
              <div className="pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/75 border border-white/10 backdrop-blur-md self-start sm:self-end">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    inCheck
                      ? 'bg-rose-500 animate-ping'
                      : turn === 'w'
                        ? 'bg-white'
                        : 'bg-purple-400'
                  }`}
                />
                <span className="font-display text-xs font-bold tracking-wider text-slate-200">
                  {isBotThinking
                    ? 'IA EN RÉFLEXION...'
                    : inCheck
                      ? `ÉCHEC ! TRAIT AUX ${turn === 'w' ? 'BLANCS' : 'NOIRS'}`
                      : `TRAIT AUX ${turn === 'w' ? 'BLANCS' : 'NOIRS'}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Chess.com-Inspired Tactical Panel */}
        <aside className="pointer-events-auto w-full lg:w-80 max-h-56 lg:max-h-full bg-slate-950/82 border border-cyan-400/20 rounded-2xl p-3.5 backdrop-blur-xl flex flex-col gap-3 shadow-[0_14px_45px_rgba(0,0,0,0.65)]">
          {/* Match Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-amber-400" />
              <div>
                <div className="font-display font-bold text-xs tracking-[0.16em] text-white uppercase">
                  {gameMode === 'AI' ? '1V1 CLASSIQUE VS IA' : '1V1 LOCAL'}
                </div>
                <div className="text-[10px] text-slate-400">
                  {tcConfig.label} • FIDE Validé
                </div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 font-mono-clock text-[11px] font-bold text-cyan-300">
              {history.length} coups
            </span>
          </div>

          {/* Scrollable SAN Notation History */}
          <div
            ref={historyScrollRef}
            className="flex-1 overflow-y-auto gaming-scroll pr-1 min-h-[72px]"
          >
            {pairedMoves.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-6 text-slate-500">
                <Shield className="w-7 h-7 mb-1.5 opacity-40" />
                <p className="text-xs font-display tracking-wider">
                  CLIQUEZ SUR UNE PIÈCE BLANCHE POUR OUVRIR LA PARTIE
                </p>
              </div>
            ) : (
              <div className="space-y-1 font-mono-clock text-xs">
                {pairedMoves.map((row) => (
                  <div
                    key={row.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center px-2 py-1 rounded bg-white/[0.03] hover:bg-white/[0.06]"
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

          {/* Action Buttons: Resign, Rematch, Return to Lobby */}
          <div className="pt-2.5 border-t border-white/10 grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={matchStatus !== 'PLAYING'}
              onClick={resignMatch}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 disabled:opacity-35 disabled:cursor-not-allowed border border-rose-400/35 text-[11px] font-display font-bold tracking-wider text-rose-200 transition cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>ABANDON</span>
            </button>

            <button
              type="button"
              onClick={rematch}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-400/45 text-[11px] font-display font-bold tracking-wider text-amber-200 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>REVANCHE</span>
            </button>

            <button
              type="button"
              onClick={returnToLobby}
              className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-display font-bold tracking-wider text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>LOBBY</span>
            </button>
          </div>
        </aside>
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
