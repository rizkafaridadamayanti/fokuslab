import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCw, Shuffle } from 'lucide-react';
import { DIORAMA_WORLDS, DioramaDeck } from './components/DioramaDeck';
import { GameShell } from './components/GameShell';
import { VoxelBlockMark } from './components/VoxelHeroArt';
import { GAMES_CATALOG } from './data/gamesCatalog';
import { getWorldKeyForGame, WORLD_SCENERY, WorldKey } from './data/worldScenery';
import { AnomalyScanGame } from './games/AnomalyScanGame';
import { CompareDualGame } from './games/CompareDualGame';
import { EchoChangeGame } from './games/EchoChangeGame';
import { FlankerArrowGame } from './games/FlankerArrowGame';
import { MemoryMatrixGame } from './games/MemoryMatrixGame';
import { MirrorPatternGame } from './games/MirrorPatternGame';
import { NBackGame } from './games/NBackGame';
import { PairsMatchGame } from './games/PairsMatchGame';
import { PathMemoryGame } from './games/PathMemoryGame';
import { PianoMelodyGame } from './games/PianoMelodyGame';
import { QuickMathGame } from './games/QuickMathGame';
import { QuickSortGame } from './games/QuickSortGame';
import { ReactionGame } from './games/ReactionGame';
import { RhythmTapGame } from './games/RhythmTapGame';
import { RuleFlipGame } from './games/RuleFlipGame';
import { SchulteGame } from './games/SchulteGame';
import { SequenceChimpGame } from './games/SequenceChimpGame';
import { SimonGame } from './games/SimonGame';
import { StroopGame } from './games/StroopGame';
import { TrackOrbsGame } from './games/TrackOrbsGame';
import { TypingSprintGame } from './games/TypingSprintGame';
import { WhackTargetGame } from './games/WhackTargetGame';
import { WordChainGame } from './games/WordChainGame';
import { WordScrambleGame } from './games/WordScrambleGame';
import { GradasiGame } from './games/GradasiGame';
import { TrueFalseGame } from './games/TrueFalseGame';
import { MissingSymbolGame } from './games/MissingSymbolGame';
import { NumberSeriesGame } from './games/NumberSeriesGame';
import { DifficultyLevel, GameId, GamePhase, GameResultPayload } from './types/game';
import { soundFX } from './utils/sound';
import { getSavedTheme, saveTheme } from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getSavedTheme());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeSlide, setActiveSlide] = useState(0);

  // Mobile orientation preference (defaults to upright Portrait, optional Landscape toggle)
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState(false);
  const [landscapePreferred, setLandscapePreferred] = useState(false);

  // Active game session state
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [sessionDifficulty, setSessionDifficulty] = useState<DifficultyLevel>('fokus');
  const [phase, setPhase] = useState<GamePhase>('READY');
  const [gameRunKey, setGameRunKey] = useState(0);
  const [hudItems, setHudItems] = useState<Array<{ label: string; value: string }>>([]);
  const [lastResult, setLastResult] = useState<GameResultPayload | null>(null);

  useEffect(() => {
    const checkViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(w < 640 && h > w);
      setIsShortLandscape(w > h && h <= 540);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
    };
  }, []);

  const isRotatedLandscape = isPortraitMobile && landscapePreferred;
  const isCompactLandscape = isRotatedLandscape || isShortLandscape;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    soundFX.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const activeGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.id === activeGameId) || null,
    [activeGameId]
  );

  const handleOpenGame = useCallback(
    (gameId: GameId, startImmediately = false) => {
      soundFX.playTap();
      setActiveGameId(gameId);
      setSessionDifficulty('fokus');
      setLastResult(null);
      setHudItems([]);
      setGameRunKey((k) => k + 1);
      setPhase(startImmediately ? 'PLAYING' : 'READY');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleQuickRandomGame = useCallback(() => {
    const pool = GAMES_CATALOG.filter((g) => g.id !== activeGameId);
    const pick = pool[Math.floor(Math.random() * pool.length)] || GAMES_CATALOG[0];
    handleOpenGame(pick.id, false);
  }, [activeGameId, handleOpenGame]);

  const handleStartSession = useCallback(() => {
    soundFX.playTap();
    setLastResult(null);
    setHudItems([]);
    setGameRunKey((k) => k + 1);
    setPhase('PLAYING');
  }, []);

  const handleFinishSession = useCallback((result: GameResultPayload) => {
    setLastResult(result);
    setPhase('SUMMARY');
  }, []);

  const handleReturnHome = useCallback(() => {
    setActiveGameId(null);
    setLastResult(null);
    setHudItems([]);
    setPhase('READY');
    setActiveSlide(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeWorldKey: WorldKey = useMemo(() => {
    if (activeGame) return getWorldKeyForGame(activeGame.id);
    if (activeSlide > 0 && activeSlide <= DIORAMA_WORLDS.length) {
      return DIORAMA_WORLDS[activeSlide - 1].id;
    }
    return 'cover';
  }, [activeGame, activeSlide]);

  const usePortraitCover = isPortraitMobile && !isRotatedLandscape;
  const isOpenSkyBeranda = !activeGame && activeSlide === 0;

  return (
    <div
      style={
        isRotatedLandscape
          ? {
              width: '100dvh',
              height: '100dvw',
              transformOrigin: 'top left',
              transform: 'rotate(90deg) translateY(-100%)',
            }
          : undefined
      }
      className={
        isRotatedLandscape
          ? '@container fixed top-0 left-0 overflow-hidden flex flex-col'
          : '@container relative min-h-[100dvh] flex flex-col overflow-x-hidden'
      }
    >
      {/* Full-Screen Living Panoramic Game-World Backdrop */}
      <div
        className={`${isRotatedLandscape ? 'absolute' : 'fixed'} inset-0 -z-10 overflow-hidden bg-[#5BB7FA] dark:bg-[#0D1A33]`}
        aria-hidden="true"
      >
        {(Object.keys(WORLD_SCENERY) as WorldKey[]).map((key) => {
          const isVisible = activeWorldKey === key;
          const scenery = WORLD_SCENERY[key];
          const src =
            key === 'cover' && usePortraitCover && scenery.portraitBgSrc
              ? scenery.portraitBgSrc
              : scenery.bgSrc;
          return (
            <img
              key={key}
              src={src}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover ${
                key === 'cover'
                  ? 'object-bottom dark:brightness-[0.54] dark:saturate-[1.12]'
                  : 'object-center dark:brightness-[0.72] dark:saturate-[1.06]'
              } diorama-scenery-drift transition-opacity duration-700 ease-out select-none ${
                isVisible ? 'opacity-100' : 'opacity-0'
              }`}
              draggable={false}
            />
          );
        })}
        <div
          className={`absolute inset-0 transition-colors duration-500 ${
            activeWorldKey === 'cover'
              ? 'bg-[radial-gradient(ellipse_at_center,rgba(14,74,148,0.16)_0%,rgba(14,74,148,0.03)_62%,transparent_100%)] dark:bg-[#081226]/42'
              : 'bg-black/5 dark:bg-[#0C0B15]/48'
          }`}
        />
      </div>

      {/* Transparent Full-Screen Shell with Frosted Glass Navigation */}
      <div
        className={`w-full flex flex-col flex-1 min-h-0 ${
          isCompactLandscape && !activeGame
            ? 'overflow-hidden'
            : 'overflow-y-auto'
        }`}
      >
        {/* Top Bar Contract: Exactly 3 zones separated cleanly */}
        <header
          className={`sticky top-0 z-30 px-3.5 @xl:px-6 lg:px-10 ${
            isCompactLandscape ? 'h-10' : 'h-14 @xl:h-16'
          } flex items-center justify-between gap-3 @xl:gap-8 border-b transition-colors duration-500 shrink-0 ${
            isOpenSkyBeranda
              ? 'border-white/20 bg-white/10 backdrop-blur-sm'
              : 'border-white/60 dark:border-white/10 bg-white/75 dark:bg-[#161522]/75 backdrop-blur-xl shadow-xs'
          }`}
        >
          <a
            href="#beranda"
            onClick={(e) => {
              e.preventDefault();
              handleReturnHome();
            }}
            className={`inline-flex items-center gap-2 @xl:gap-2.5 font-display ${
              isCompactLandscape ? 'text-sm' : 'text-base @xl:text-xl'
            } font-bold tracking-tight whitespace-nowrap shrink-0 transition-colors ${
              isOpenSkyBeranda
                ? 'text-white sky-copy-shadow'
                : 'text-[#2B2A33] dark:text-slate-100'
            }`}
          >
            <VoxelBlockMark className={isCompactLandscape ? 'w-5 h-5' : 'w-6 h-6 @xl:w-7 @xl:h-7'} />
            <span>FokusLab</span>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            {isPortraitMobile && (
              <button
                type="button"
                onClick={() => setLandscapePreferred((prev) => !prev)}
                title={isRotatedLandscape ? 'Kembali ke tampilan potret' : 'Putar ke mode lanskap'}
                aria-label={isRotatedLandscape ? 'Kembali ke tampilan potret' : 'Putar ke mode lanskap'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isOpenSkyBeranda
                    ? 'bg-white/20 border-white/45 text-white backdrop-blur-sm'
                    : 'bg-white/85 dark:bg-slate-800/85 border-white/90 dark:border-white/15 text-[#2B2A33] dark:text-slate-100 shadow-xs'
                }`}
              >
                <RotateCw className={`w-3 h-3 ${isOpenSkyBeranda ? 'text-white' : 'text-[#2B7BF6] dark:text-[#7CC0FF]'}`} />
                <span>{isRotatedLandscape ? 'Potret' : 'Lanskap'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleQuickRandomGame}
              className={`inline-flex items-center gap-1.5 rounded-md bg-[#2B7BF6] hover:bg-[#1E6CE6] dark:bg-[#3F8BFF] dark:hover:bg-[#2F7CF2] border-b-[3px] border-[#1A56B8] text-white font-bold shadow-sm transition-all active:border-b active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${
                isCompactLandscape ? 'px-3 py-1 text-[11px]' : 'px-3.5 @xl:px-5 py-1.5 @xl:py-2 text-xs @xl:text-sm'
              }`}
            >
              <Shuffle className="w-3 h-3 @xl:w-3.5 @xl:h-3.5" />
              <span>Acak Game</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex flex-col min-h-0">
          {activeGame ? (
            <div className={`${isCompactLandscape ? 'p-2.5' : 'p-3 @xl:p-5 lg:p-10'} flex-1 flex items-center`}>
              <GameShell
                game={activeGame}
                difficulty={sessionDifficulty}
                onChangeDifficulty={setSessionDifficulty}
                phase={phase}
                onStart={handleStartSession}
                onRestart={handleStartSession}
                onExit={() => {
                  setActiveGameId(null);
                  setLastResult(null);
                  setHudItems([]);
                  setPhase('READY');
                }}
                result={lastResult}
                hudItems={hudItems}
                isCompactLandscape={isCompactLandscape}
              >
                {activeGame.id === 'schulte' && (
                  <SchulteGame
                    key={`schulte-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'stroop' && (
                  <StroopGame
                    key={`stroop-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'memory' && (
                  <MemoryMatrixGame
                    key={`memory-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'nback' && (
                  <NBackGame
                    key={`nback-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'math' && (
                  <QuickMathGame
                    key={`math-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'anomaly' && (
                  <AnomalyScanGame
                    key={`anomaly-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'reaction' && (
                  <ReactionGame
                    key={`reaction-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'simon' && (
                  <SimonGame
                    key={`simon-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'pairs' && (
                  <PairsMatchGame
                    key={`pairs-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'scramble' && (
                  <WordScrambleGame
                    key={`scramble-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'path' && (
                  <PathMemoryGame
                    key={`path-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'whack' && (
                  <WhackTargetGame
                    key={`whack-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'rhythm' && (
                  <RhythmTapGame
                    key={`rhythm-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'sort' && (
                  <QuickSortGame
                    key={`sort-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'sequence' && (
                  <SequenceChimpGame
                    key={`sequence-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'typing' && (
                  <TypingSprintGame
                    key={`typing-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'track' && (
                  <TrackOrbsGame
                    key={`track-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'arrow' && (
                  <FlankerArrowGame
                    key={`arrow-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'compare' && (
                  <CompareDualGame
                    key={`compare-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'ruleflip' && (
                  <RuleFlipGame
                    key={`ruleflip-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'mirror' && (
                  <MirrorPatternGame
                    key={`mirror-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'echo' && (
                  <EchoChangeGame
                    key={`echo-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'piano' && (
                  <PianoMelodyGame
                    key={`piano-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'chain' && (
                  <WordChainGame
                    key={`chain-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'gradasi' && (
                  <GradasiGame
                    key={`gradasi-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'truesalah' && (
                  <TrueFalseGame
                    key={`truesalah-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'simbolhilang' && (
                  <MissingSymbolGame
                    key={`simbolhilang-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
                {activeGame.id === 'polaangka' && (
                  <NumberSeriesGame
                    key={`polaangka-${gameRunKey}`}
                    difficulty={sessionDifficulty}
                    onHudChange={setHudItems}
                    onFinish={handleFinishSession}
                  />
                )}
              </GameShell>
            </div>
          ) : (
            <DioramaDeck
              activeSlide={activeSlide}
              onSlideChange={setActiveSlide}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled((prev) => !prev)}
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              isRotatedLandscape={isRotatedLandscape}
              isCompactLandscape={isCompactLandscape}
              onOpenGame={(gId) => handleOpenGame(gId, false)}
            />
          )}
        </main>

        {!isCompactLandscape && !isOpenSkyBeranda && (
          <footer className="border-t border-white/55 dark:border-white/10 px-4 @xl:px-6 lg:px-10 py-3 bg-white/68 dark:bg-[#161522]/70 backdrop-blur-xl shrink-0">
            <div className="flex flex-col @xl:flex-row items-center justify-between gap-1 @xl:gap-3 text-center @xl:text-left text-[11px] @xl:text-xs text-slate-700 dark:text-slate-300">
              <span>FokusLab — Game Santai Penyegar Otak</span>
              <span>20+ Game Seru · 3 Level Kesulitan · Penilaian Fokus Instan</span>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
