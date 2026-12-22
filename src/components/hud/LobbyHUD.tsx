import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Crown,
  Film,
  Flame,
  Play,
  RotateCw,
  Shield,
  Sparkles as SparklesIcon,
  Swords,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BOARD_THEME_REGISTRY,
  CHARACTER_REGISTRY,
  PIECE_SKIN_REGISTRY,
  getBoardThemeById,
  getCharacterById,
  type CosmeticRarity,
} from '../../assets/registry';
import {
  TIME_CONTROLS,
  useChessStore,
  type LobbyTab,
  type TimeControlId,
} from '../../engine/chessStore';

const RARITY_STYLES: Record<CosmeticRarity, { badge: string; border: string; glow: string }> = {
  MYTHIQUE: {
    badge: 'bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950',
    border: 'border-fuchsia-400/70',
    glow: 'shadow-[0_0_24px_rgba(232,121,249,0.35)]',
  },
  LÉGENDAIRE: {
    badge: 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950',
    border: 'border-amber-400/70',
    glow: 'shadow-[0_0_24px_rgba(251,191,36,0.32)]',
  },
  ÉPIQUE: {
    badge: 'bg-gradient-to-r from-violet-500 to-purple-600 text-white',
    border: 'border-violet-400/70',
    glow: 'shadow-[0_0_22px_rgba(167,139,250,0.3)]',
  },
  RARE: {
    badge: 'bg-gradient-to-r from-sky-400 to-cyan-500 text-slate-950',
    border: 'border-sky-400/70',
    glow: 'shadow-[0_0_20px_rgba(56,189,248,0.28)]',
  },
};

const DEMO_LEADERBOARD = [
  { rank: 1, name: 'GM_MAGNUS_AI', title: 'Grand Maître S01', elo: 2864, winRate: '78%', hero: 'Neon Queen' },
  { rank: 2, name: 'VORTEX_GAMBIT', title: 'Légende Blitz', elo: 2610, winRate: '71%', hero: 'Cyber Knight' },
  { rank: 3, name: 'KRONOS_ROOK', title: 'Forteresse', elo: 2495, winRate: '68%', hero: 'Shadow Rook' },
  { rank: 4, name: 'NOVA_TACTICS', title: 'Maître FIDE', elo: 2312, winRate: '64%', hero: 'Solar Bishop' },
  { rank: 5, name: 'SHADOW_BLITZ', title: 'Diamant I', elo: 2048, winRate: '61%', hero: 'Cyber Knight' },
  { rank: 6, name: 'COMMANDER_X', title: 'Vanguard (Vous)', elo: 1842, winRate: '59%', hero: 'Équipé', isSelf: true },
];

interface LobbyHUDProps {
  onInviteHint: (slotLabel: string) => void;
  inviteToast: string | null;
}

export function LobbyHUD({ onInviteHint, inviteToast }: LobbyHUDProps) {
  const lobbyTab = useChessStore((s) => s.lobbyTab);
  const setLobbyTab = useChessStore((s) => s.setLobbyTab);
  const setScreen = useChessStore((s) => s.setScreen);
  const playerName = useChessStore((s) => s.playerName);
  const playerElo = useChessStore((s) => s.playerElo);
  const selectedCharacterId = useChessStore((s) => s.selectedCharacterId);
  const selectedBoardThemeId = useChessStore((s) => s.selectedBoardThemeId);
  const selectedPieceSkinId = useChessStore((s) => s.selectedPieceSkinId);
  const selectCharacter = useChessStore((s) => s.selectCharacter);
  const selectBoardTheme = useChessStore((s) => s.selectBoardTheme);
  const selectPieceSkin = useChessStore((s) => s.selectPieceSkin);
  const triggerLobbyEmote = useChessStore((s) => s.triggerLobbyEmote);

  const gameMode = useChessStore((s) => s.gameMode);
  const setGameMode = useChessStore((s) => s.setGameMode);
  const timeControl = useChessStore((s) => s.timeControl);
  const setTimeControl = useChessStore((s) => s.setTimeControl);
  const botDifficulty = useChessStore((s) => s.botDifficulty);
  const setBotDifficulty = useChessStore((s) => s.setBotDifficulty);
  const cinematicsEnabled = useChessStore((s) => s.cinematicsEnabled);
  const toggleCinematics = useChessStore((s) => s.toggleCinematics);

  const isMatchmaking = useChessStore((s) => s.isMatchmaking);
  const matchmakingStatus = useChessStore((s) => s.matchmakingStatus);
  const matchmakingProgress = useChessStore((s) => s.matchmakingProgress);
  const startMatchmaking = useChessStore((s) => s.startMatchmaking);
  const cancelMatchmaking = useChessStore((s) => s.cancelMatchmaking);

  const soundMuted = useChessStore((s) => s.soundMuted);
  const toggleMute = useChessStore((s) => s.toggleMute);

  const activeChar = getCharacterById(selectedCharacterId);
  const activeBoard = getBoardThemeById(selectedBoardThemeId);

  const navTabs: Array<{ id: LobbyTab; label: string }> = [
    { id: 'PLAY', label: 'JOUER' },
    { id: 'LOCKER', label: 'CASIER' },
    { id: 'LEADERBOARD', label: 'CLASSEMENT' },
  ];

  const timeControlIds: TimeControlId[] = ['3+0', '5+0', '10+0'];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* TOP FORTNITE NAVIGATION BAR */}
      <header className="pointer-events-auto flex items-center justify-between gap-4">
        {/* Brand + Replay Intro */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-slate-950/75 border border-cyan-400/30 backdrop-blur-md shadow-[0_0_24px_rgba(6,182,212,0.18)]">
            <Crown className="w-5 h-5 text-amber-400" />
            <div className="leading-none">
              <div className="font-display font-bold italic text-base sm:text-lg tracking-wider text-white">
                CHESS<span className="text-amber-400">ROYALE</span> 3D
              </div>
              <div className="text-[10px] font-semibold tracking-[0.26em] text-cyan-300/80 uppercase">
                SAISON 01 • ARENA
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setScreen('INTRO')}
            title="Rejouer la cinématique Chess Edit"
            className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900/70 hover:bg-slate-800/90 text-xs font-display font-semibold tracking-wider text-slate-300 hover:text-cyan-300 border border-white/10 backdrop-blur-md transition cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>REVOIR L’EDIT</span>
          </button>
        </div>

        {/* Center Skewed Nav Tabs */}
        <nav className="flex items-center gap-2 bg-slate-950/65 p-1.5 rounded-xl border border-white/10 backdrop-blur-md">
          {navTabs.map((tab) => {
            const active = lobbyTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLobbyTab(tab.id)}
                className={`fn-skew px-4 sm:px-7 py-2 rounded-md font-display font-bold text-xs sm:text-sm tracking-[0.18em] transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-[0_0_22px_rgba(34,211,238,0.55)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span className="block fn-unskew">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Player ELO & Audio Controls */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/75 border border-amber-400/35 backdrop-blur-md">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="font-mono-clock text-sm font-bold text-amber-300">{playerElo}</span>
            <span className="text-[10px] font-display font-bold tracking-widest text-slate-400">ELO</span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label="Couper ou activer le son"
            className="p-2.5 rounded-lg bg-slate-950/75 hover:bg-slate-800/90 border border-white/15 text-slate-200 backdrop-blur-md transition cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            )}
          </button>
        </div>
      </header>

      {/* INVITE SLOT TOAST */}
      <AnimatePresence>
        {inviteToast && (
          <motion.div
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className="pointer-events-none self-center mt-2 px-4 py-2 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-100 text-xs font-display tracking-wider backdrop-blur-md"
          >
            {inviteToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MIDDLE CONTENT AREA */}
      <div className="relative flex-1 flex items-center justify-between gap-4 my-4 min-h-0">
        {/* TAB: PLAY */}
        {lobbyTab === 'PLAY' && (
          <>
            {/* Left Side: Empty Squad / Duel Slot Shortcut + Character Badge */}
            <div className="hidden lg:flex flex-col justify-between h-full py-4 w-72">
              <div className="pointer-events-auto p-4 rounded-xl bg-slate-950/65 border border-white/10 backdrop-blur-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-display font-bold tracking-[0.24em] text-cyan-300 uppercase">
                    ESCOUADE / DUEL 1V1
                  </span>
                  <span className="px-2 py-0.5 text-[10px] rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
                    PRÊT
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/20"
                    style={{
                      background: `linear-gradient(135deg, ${activeChar.palette.primary}, ${activeChar.palette.accent})`,
                    }}
                  >
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm tracking-wide text-white">
                      {playerName}
                    </div>
                    <div className="text-xs text-slate-400">
                      {activeChar.name} • {activeBoard.name}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onInviteHint('Emplacement Rival #1 : passez en mode 1v1 Local ou affrontez l’IA !')}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/5 hover:bg-cyan-500/20 border border-dashed border-cyan-400/40 text-xs font-display font-semibold text-cyan-200 transition cursor-pointer"
                  >
                    <span>+ RIVAL 1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInviteHint('Emplacement Spectateur #2 : prêt pour le futur multijoueur temps réel.')}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/5 hover:bg-fuchsia-500/20 border border-dashed border-fuchsia-400/40 text-xs font-display font-semibold text-fuchsia-200 transition cursor-pointer"
                  >
                    <span>+ DUEL 2</span>
                  </button>
                </div>
              </div>

              {/* Rotation & Emote Hint */}
              <div className="pointer-events-auto flex flex-col gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-300/85 bg-slate-950/60 px-3 py-2 rounded-lg border border-white/10 backdrop-blur-md">
                  <RotateCw className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Glissez horizontalement pour faire pivoter votre champion 3D</span>
                </div>
                <button
                  type="button"
                  onClick={triggerLobbyEmote}
                  className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-indigo-600/45 hover:bg-indigo-500/65 border border-indigo-400/40 font-display font-bold text-xs tracking-[0.18em] text-white backdrop-blur-md transition cursor-pointer"
                >
                  <SparklesIcon className="w-4 h-4 text-amber-300" />
                  <span>LANCER EMOTE</span>
                </button>
              </div>
            </div>

            {/* Right Panel: Mode, Time Control & Skewed Yellow PLAY Button */}
            <aside className="pointer-events-auto ml-auto w-full max-w-sm flex flex-col gap-3">
              <div className="p-4 rounded-2xl bg-slate-950/78 border border-cyan-400/25 backdrop-blur-xl shadow-[0_12px_48px_rgba(0,0,0,0.65)] flex flex-col gap-4">
                {/* Game Mode Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-display font-bold tracking-[0.22em] text-cyan-300 uppercase flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5" /> MODE DE JEU
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">RÈGLES FIDE</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isMatchmaking}
                      onClick={() => setGameMode('AI')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        gameMode === 'AI'
                          ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Bot className="w-4 h-4 text-cyan-300 mb-1" />
                      <div className="font-display font-bold text-xs tracking-wider">1V1 VS IA</div>
                      <div className="text-[10px] text-slate-400">Minimax Alpha-Bêta</div>
                    </button>

                    <button
                      type="button"
                      disabled={isMatchmaking}
                      onClick={() => setGameMode('LOCAL')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        gameMode === 'LOCAL'
                          ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white shadow-[0_0_18px_rgba(232,121,249,0.28)]'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <Users className="w-4 h-4 text-fuchsia-300 mb-1" />
                      <div className="font-display font-bold text-xs tracking-wider">1V1 LOCAL</div>
                      <div className="text-[10px] text-slate-400">Pass-and-Play</div>
                    </button>
                  </div>

                  {gameMode === 'AI' && (
                    <div className="mt-2 flex items-center justify-between bg-slate-900/75 px-3 py-1.5 rounded-lg border border-white/10">
                      <span className="text-[11px] font-display text-slate-300 tracking-wider">
                        NIVEAU IA
                      </span>
                      <div className="flex gap-1.5">
                        {(['NORMAL', 'HARD'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            disabled={isMatchmaking}
                            onClick={() => setBotDifficulty(lvl)}
                            className={`px-2.5 py-0.5 rounded text-[10px] font-display font-bold tracking-wider transition cursor-pointer ${
                              botDifficulty === lvl
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-white/5 text-slate-400 hover:text-white'
                            }`}
                          >
                            {lvl === 'NORMAL' ? 'TACTIQUE' : 'MAÎTRE'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Time Control Selector */}
                <div>
                  <span className="text-[11px] font-display font-bold tracking-[0.22em] text-amber-300 uppercase flex items-center gap-1.5 mb-2">
                    <Timer className="w-3.5 h-3.5" /> CADENCE
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {timeControlIds.map((tcId) => {
                      const cfg = TIME_CONTROLS[tcId];
                      const active = timeControl === tcId;
                      return (
                        <button
                          key={tcId}
                          type="button"
                          disabled={isMatchmaking}
                          onClick={() => setTimeControl(tcId)}
                          className={`py-2.5 px-2 rounded-xl border text-center transition cursor-pointer ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.25)]'
                              : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="font-mono-clock font-bold text-sm">{tcId}</div>
                          <div className="text-[9px] font-display tracking-widest uppercase text-slate-400">
                            {cfg.category}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cinematics Mode Toggle */}
                <button
                  type="button"
                  onClick={toggleCinematics}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/75 border border-white/10 hover:border-cyan-400/40 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Flame
                      className={`w-4 h-4 ${cinematicsEnabled ? 'text-amber-400' : 'text-slate-500'}`}
                    />
                    <div className="text-left">
                      <div className="font-display font-bold text-xs tracking-wider text-white">
                        CINÉMATIQUES SPÉCIALES
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {cinematicsEnabled ? 'Mode Spectacle (Zoom & Slow-Mo)' : 'Mode Rapide'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-display font-bold ${
                      cinematicsEnabled
                        ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {cinematicsEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Matchmaking Overlay or Giant Skewed Fortnite PLAY Button */}
              {isMatchmaking ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-4 rounded-2xl bg-slate-950/90 border border-amber-400/60 backdrop-blur-xl shadow-[0_0_32px_rgba(250,204,21,0.3)]"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-display font-bold text-xs tracking-[0.2em] text-amber-300 animate-pulse">
                      MATCHMAKING EN COURS
                    </span>
                    <button
                      type="button"
                      onClick={cancelMatchmaking}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-slate-200 font-medium mb-3">{matchmakingStatus}</div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-cyan-400 via-amber-300 to-yellow-400"
                      initial={{ width: '10%' }}
                      animate={{ width: `${matchmakingProgress}%` }}
                      transition={{ duration: 0.35 }}
                    />
                  </div>
                </motion.div>
              ) : (
                <button
                  type="button"
                  onClick={startMatchmaking}
                  className="fn-skew fn-play-btn w-full py-4 sm:py-5 rounded-xl text-slate-950 font-display font-extrabold italic text-2xl sm:text-3xl tracking-[0.16em] cursor-pointer"
                >
                  <span className="fn-unskew flex items-center justify-center gap-3">
                    <Play className="w-7 h-7 fill-slate-950" />
                    <span>JOUER</span>
                  </span>
                </button>
              )}
            </aside>
          </>
        )}

        {/* TAB: LOCKER (CASIER) */}
        {lobbyTab === 'LOCKER' && (
          <div className="pointer-events-none flex w-full h-full items-stretch justify-between gap-4 min-h-0">
            {/* Left Drawer: 3D Characters */}
            <section className="pointer-events-auto w-full max-w-sm bg-slate-950/80 border border-cyan-400/25 rounded-2xl p-4 backdrop-blur-xl flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="font-display font-bold text-base tracking-[0.18em] text-white">
                    CHAMPIONS 3D
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Prêt pour vos modèles <code className="text-cyan-300">.glb/.gltf</code>
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-display font-bold">
                  {CHARACTER_REGISTRY.length} DISPO
                </span>
              </div>

              <div className="flex-1 overflow-y-auto gaming-scroll pr-1 space-y-2.5">
                {CHARACTER_REGISTRY.map((char) => {
                  const selected = char.id === selectedCharacterId;
                  const rarityStyle = RARITY_STYLES[char.rarity];
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => selectCharacter(char.id)}
                      className={`w-full p-3 rounded-xl border text-left transition cursor-pointer ${
                        selected
                          ? `bg-slate-900/95 ${rarityStyle.border} ${rarityStyle.glow}`
                          : 'bg-slate-900/55 border-white/10 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display font-bold text-sm tracking-wide text-white">
                          {char.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-display font-extrabold tracking-widest ${rarityStyle.badge}`}
                        >
                          {char.rarity}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-cyan-300/90 mb-1">
                        {char.title}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{char.description}</p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                        <span>
                          Source :{' '}
                          <strong className="text-slate-300">
                            {char.modelUrl ? 'GLB Custom' : 'Procédural 3D'}
                          </strong>
                        </span>
                        {selected && (
                          <span className="font-display font-bold text-amber-300 tracking-wider">
                            ÉQUIPÉ ✓
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Right Drawer: Board Themes & Piece Skins */}
            <section className="pointer-events-auto hidden md:flex w-full max-w-sm bg-slate-950/80 border border-fuchsia-400/25 rounded-2xl p-4 backdrop-blur-xl flex-col gap-4 min-h-0">
              <div className="flex-1 flex flex-col min-h-0">
                <h2 className="font-display font-bold text-base tracking-[0.18em] text-white mb-1">
                  THÈMES DE PLATEAU
                </h2>
                <p className="text-[11px] text-slate-400 mb-3">
                  Personnalise l’arène 3D, les cases et l’éclairage.
                </p>

                <div className="flex-1 overflow-y-auto gaming-scroll pr-1 space-y-2">
                  {BOARD_THEME_REGISTRY.map((theme) => {
                    const selected = theme.id === selectedBoardThemeId;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => selectBoardTheme(theme.id)}
                        className={`w-full p-3 rounded-xl border flex items-center gap-3 text-left transition cursor-pointer ${
                          selected
                            ? 'bg-slate-900/95 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                            : 'bg-slate-900/55 border-white/10 hover:border-white/30'
                        }`}
                      >
                        {/* 2x2 Mini Board Swatch */}
                        <div
                          className="w-11 h-11 rounded-lg overflow-hidden grid grid-cols-2 shrink-0 border-2"
                          style={{ borderColor: theme.frameAccent }}
                        >
                          <div style={{ backgroundColor: theme.lightSquare }} />
                          <div style={{ backgroundColor: theme.darkSquare }} />
                          <div style={{ backgroundColor: theme.darkSquare }} />
                          <div style={{ backgroundColor: theme.lightSquare }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display font-bold text-sm text-white truncate">
                              {theme.name}
                            </span>
                            {selected && (
                              <span className="text-[10px] font-display font-bold text-amber-300">
                                ACTIF
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2">
                            {theme.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Piece Skins */}
              <div className="pt-3 border-t border-white/10">
                <h3 className="font-display font-bold text-xs tracking-[0.2em] text-amber-300 uppercase mb-2">
                  FINITION DES PIÈCES 3D
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {PIECE_SKIN_REGISTRY.map((skin) => {
                    const selected = skin.id === selectedPieceSkinId;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => selectPieceSkin(skin.id)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-amber-400/20 border-amber-400 text-white'
                            : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: skin.whiteMaterial.color }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: skin.blackMaterial.color }}
                          />
                        </div>
                        <div className="font-display font-bold text-xs">{skin.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB: LEADERBOARD (CLASSEMENT) */}
        {lobbyTab === 'LEADERBOARD' && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-auto mx-auto w-full max-w-2xl bg-slate-950/85 border border-cyan-400/30 rounded-2xl p-5 backdrop-blur-xl shadow-[0_18px_60px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display font-bold text-xl tracking-[0.16em] text-white flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  CLASSEMENT SAISON 01
                </h2>
                <p className="text-xs text-slate-400">
                  Top mondial ChessRoyale 3D — Ligue Blitz & Rapide
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLobbyTab('PLAY')}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 text-xs font-display font-bold tracking-wider border border-cyan-400/40 cursor-pointer"
              >
                RETOUR JOUER
              </button>
            </div>

            <div className="space-y-2">
              {DEMO_LEADERBOARD.map((row) => (
                <div
                  key={row.rank}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl border ${
                    row.isSelf
                      ? 'bg-amber-400/15 border-amber-400/60 shadow-[0_0_18px_rgba(250,204,21,0.2)]'
                      : 'bg-slate-900/65 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-7 h-7 rounded-lg font-display font-extrabold text-sm flex items-center justify-center ${
                        row.rank === 1
                          ? 'bg-amber-400 text-slate-950'
                          : row.rank === 2
                            ? 'bg-slate-300 text-slate-950'
                            : row.rank === 3
                              ? 'bg-orange-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      #{row.rank}
                    </span>
                    <div>
                      <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                        <span>{row.name}</span>
                        {row.isSelf && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                            VOUS
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {row.title} • {row.isSelf ? activeChar.name : row.hero}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-5">
                    <div className="text-right hidden sm:block">
                      <div className="text-[10px] text-slate-500 uppercase">Victoires</div>
                      <div className="text-xs font-semibold text-emerald-400">{row.winRate}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-500 uppercase">ELO</div>
                      <div className="font-mono-clock font-bold text-base text-amber-300">
                        {row.elo}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        )}
      </div>

      {/* BOTTOM STATUS FOOTER */}
      <footer className="pointer-events-none flex items-center justify-between text-[11px] text-slate-400/80">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-display tracking-widest uppercase">
            SERVEUR EUROPE • 60 FPS WEBGL • MODULAIRE .GLB/.GLTF
          </span>
        </div>
        <div className="hidden sm:block font-display tracking-widest uppercase text-cyan-300/75">
          CHAMPION : {activeChar.name}
        </div>
      </footer>
    </div>
  );
}
