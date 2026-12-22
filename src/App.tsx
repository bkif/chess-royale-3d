import { AnimatePresence, motion } from 'framer-motion';
import { useChessStore } from './engine/chessStore';
import { IntroEditScene } from './scenes/IntroEditScene';
import { FortniteLobbyScene } from './scenes/FortniteLobbyScene';
import { MatchArenaScene } from './scenes/MatchArenaScene';

export function App() {
  const screen = useChessStore((s) => s.screen);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#070914]">
      <AnimatePresence mode="wait">
        {screen === 'INTRO' && (
          <motion.div
            key="intro-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full h-full"
          >
            <IntroEditScene />
          </motion.div>
        )}

        {screen === 'LOBBY' && (
          <motion.div
            key="lobby-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full h-full"
          >
            <FortniteLobbyScene />
          </motion.div>
        )}

        {screen === 'MATCH' && (
          <motion.div
            key="match-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="w-full h-full"
          >
            <MatchArenaScene />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

export default App;
