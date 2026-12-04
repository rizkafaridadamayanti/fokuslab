import { useCallback, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Moon,
  Play,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GAMES_CATALOG } from '../data/gamesCatalog';
import { WorldKey } from '../data/worldScenery';
import { GameId, GameMetadata } from '../types/game';
import { DioramaArt } from './DioramaArt';
import { GameIcon } from './GameIcon';

interface DioramaDeckProps {
  activeSlide: number;
  onSlideChange: (index: number) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isRotatedLandscape?: boolean;
  isCompactLandscape?: boolean;
  onOpenGame: (gameId: GameId) => void;
}

interface WorldConfig {
  id: Exclude<WorldKey, 'cover'>;
  stepLabel: string;
  title: string;
  description: string;
  gameIds: GameId[];
  accentTextClass: string;
}

export const DIORAMA_WORLDS: WorldConfig[] = [
  {
    id: 'mata',
    stepLabel: 'Pulau 01',
    title: 'Pulau Mata Kilat',
    description:
      'Latih sapuan mata, pelacakan bola bergerak, ketepatan waktu, dan refleksmu—ampuh banget buat ngusir kantuk!',
    gameIds: ['schulte', 'reaction', 'anomaly', 'rhythm', 'track', 'arrow', 'gradasi'],
    accentTextClass: 'text-[#3F63B5] dark:text-[#96B7FA]',
  },
  {
    id: 'kecoh',
    stepLabel: 'Pulau 02',
    title: 'Arena Anti Kecoh',
    description:
      'Jangan ketipu jebakan warna, arah, perbandingan nilai, atau aturan kilat! Pacu fokus otak dengan ritme cepat.',
    gameIds: ['stroop', 'whack', 'math', 'sort', 'compare', 'ruleflip', 'truesalah'],
    accentTextClass: 'text-[#0284C7] dark:text-[#7DD3FC]',
  },
  {
    id: 'memori',
    stepLabel: 'Pulau 03',
    title: 'Taman Memori Pola',
    description:
      'Tangkap kilasan kotak, posisi angka, pola cermin, simbol berubah, dan rute rahasia sebelum menghilang!',
    gameIds: ['memory', 'path', 'pairs', 'sequence', 'mirror', 'echo', 'simbolhilang'],
    accentTextClass: 'text-[#5C55BD] dark:text-[#B4AEFA]',
  },
  {
    id: 'logika',
    stepLabel: 'Pulau 04',
    title: 'Studio Kata & Nada',
    description:
      'Segarkan pikiran lewat ketik kilat, sambung kata, tebak melodi tuts, dan tantangan daya ingat beruntun.',
    gameIds: ['simon', 'scramble', 'nback', 'typing', 'piano', 'chain', 'polaangka'],
    accentTextClass: 'text-[#327862] dark:text-[#86D3BA]',
  },
];

export const TOTAL_DIORAMA_SLIDES = 1 + DIORAMA_WORLDS.length;

const GAME_MAP: Record<GameId, GameMetadata> = GAMES_CATALOG.reduce(
  (acc, item) => ({ ...acc, [item.id]: item }),
  {} as Record<GameId, GameMetadata>
);

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export function DioramaDeck({
  activeSlide,
  onSlideChange,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  isRotatedLandscape = false,
  isCompactLandscape = false,
  onOpenGame,
}: DioramaDeckProps) {
  const touchStartAxis = useRef<number | null>(null);

  const goNext = useCallback(() => {
    onSlideChange((activeSlide + 1) % TOTAL_DIORAMA_SLIDES);
  }, [activeSlide, onSlideChange]);

  const goPrev = useCallback(() => {
    onSlideChange(activeSlide > 0 ? activeSlide - 1 : TOTAL_DIORAMA_SLIDES - 1);
  }, [activeSlide, onSlideChange]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartAxis.current = touch
      ? isRotatedLandscape
        ? touch.clientY
        : touch.clientX
      : null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartAxis.current === null) return;
    const touch = e.changedTouches[0];
    const endCoord = touch
      ? isRotatedLandscape
        ? touch.clientY
        : touch.clientX
      : touchStartAxis.current;
    const delta = endCoord - touchStartAxis.current;
    touchStartAxis.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const progressRatio = (activeSlide + 1) / TOTAL_DIORAMA_SLIDES;

  return (
    <section
      className={`relative flex-1 flex flex-col justify-between min-h-0 ${
        isCompactLandscape ? 'overflow-hidden' : 'overflow-x-hidden'
      }`}
      aria-label="Diorama Interaktif FokusLab"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Smooth Slide Progress Bar */}
      <div className="absolute top-0 inset-x-0 h-1 bg-white/25 dark:bg-slate-800/60 z-20 pointer-events-none">
        <div
          className={`h-full origin-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            activeSlide === 0
              ? 'bg-white/90'
              : 'bg-[#2B7BF6] dark:bg-[#7CC0FF]'
          }`}
          style={{ transform: `scaleX(${progressRatio})` }}
        />
      </div>

      {/* Side Prev / Next Frosted Glass Arrows (shown on >= 576px container with safe gutters) */}
      {activeSlide > 0 && (
        <button
          type="button"
          onClick={goPrev}
          aria-label="Geser ke diorama sebelumnya"
          className={`hidden @xl:flex items-center justify-center rounded-full bg-white/82 dark:bg-[#191826]/82 backdrop-blur-xl border border-white/85 dark:border-white/20 text-[#2B2A33] dark:text-slate-100 shadow-lg hover:scale-105 hover:bg-white/95 dark:hover:bg-[#232236] transition-all absolute top-1/2 -translate-y-1/2 z-20 cursor-pointer ${
            isCompactLandscape ? 'w-8 h-8 left-1.5' : 'w-10 h-10 @4xl:w-11 @4xl:h-11 left-2.5 @4xl:left-4'
          }`}
        >
          <ChevronLeft className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
        </button>
      )}

      <button
        type="button"
        onClick={goNext}
        aria-label="Geser ke diorama berikutnya"
        className={`hidden @xl:flex items-center justify-center rounded-full backdrop-blur-xl transition-all hover:scale-105 absolute top-1/2 -translate-y-1/2 z-20 cursor-pointer ${
          activeSlide === 0
            ? 'bg-white/20 hover:bg-white/32 border border-white/50 text-white shadow-md'
            : 'bg-white/82 dark:bg-[#191826]/82 border border-white/85 dark:border-white/20 text-[#2B2A33] dark:text-slate-100 shadow-lg hover:bg-white/95 dark:hover:bg-[#232236]'
        } ${
          isCompactLandscape ? 'w-8 h-8 right-1.5' : 'w-10 h-10 @4xl:w-11 @4xl:h-11 right-2.5 @4xl:right-4'
        }`}
      >
        <ChevronRight className={isCompactLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
      </button>

      {/* Horizontal Slide Track Floating Over Full-Screen Living Scenery */}
      <div
        className="flex flex-1 min-h-0 items-center transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ transform: `translate3d(-${activeSlide * 100}%, 0, 0)` }}
      >
        {/* SLIDE 0: Frameless Open-Sky Selamat Datang Hero (Zero Card Box!) */}
        <div
          className={`relative w-full shrink-0 flex items-center justify-center ${
            isCompactLandscape
              ? 'px-12 pt-1 pb-8'
              : 'px-6 @xl:px-16 @4xl:px-24 pt-2 pb-16 @xl:pb-24'
          } ${activeSlide !== 0 ? 'max-h-[440px] @xl:max-h-none overflow-hidden' : ''}`}
        >
          {/* Subtle Drifting Translucent Sky Wind Ribbons */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 500"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-[8%] w-full h-[65%] sky-wind-ribbon"
          >
            <path
              d="M-80 120 C 260 210, 560 40, 920 110 C 1180 160, 1340 80, 1520 95"
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M-60 340 C 310 270, 660 410, 1020 300 C 1260 225, 1380 280, 1520 265"
              fill="none"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>

          <div
            key={`landing-copy-${activeSlide === 0 ? 'on' : 'off'}`}
            className={`relative z-10 w-full text-center select-none ${
              isCompactLandscape ? 'max-w-md' : 'max-w-lg @xl:max-w-xl @4xl:max-w-2xl'
            }`}
          >
            {/* Airy Time-of-Day Greeting */}
            <div
              className={`inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-display font-semibold tracking-[0.16em] uppercase text-white/92 sky-copy-shadow ${
                activeSlide === 0 ? 'hero-reveal' : ''
              } ${isCompactLandscape ? 'text-[10px] mb-1' : 'text-[11px] @xl:text-xs mb-2.5 @xl:mb-3'}`}
            >
              <span>{getTimeGreeting()}</span>
              <span aria-hidden="true" className="opacity-55">·</span>
              <span>Selamat Bermain</span>
            </div>

            {/* Huge Luminous Translucent White Welcome Title */}
            <h1
              className={`font-display font-extrabold uppercase tracking-[0.12em] leading-[1.04] bg-gradient-to-b from-white via-white/95 to-white/62 bg-clip-text text-transparent sky-title-shadow ${
                activeSlide === 0 ? 'hero-reveal' : ''
              }`}
              style={{
                animationDelay: '70ms',
                fontSize: isCompactLandscape
                  ? 'clamp(1.55rem, 4vw, 2.3rem)'
                  : 'clamp(2.1rem, 4.9vw, 3.85rem)',
                textWrap: 'balance',
              }}
            >
              Selamat Datang!
            </h1>

            {/* Purposeful, Warm Anti-Boredom Game Description */}
            <p
              className={`mx-auto font-medium text-white/94 sky-copy-shadow ${
                activeSlide === 0 ? 'hero-reveal' : ''
              } ${
                isCompactLandscape
                  ? 'mt-1.5 text-[11px] leading-snug max-w-sm'
                  : 'mt-3.5 @xl:mt-4 text-xs @xl:text-base @4xl:text-[17px] leading-relaxed max-w-md @xl:max-w-lg'
              }`}
              style={{ animationDelay: '130ms' }}
            >
              Mainkan otakmu sejenak agar pikiran kembali jernih, fokus, dan tidak bosan—lewat 20+ mini-game kilat 30–60 detik untuk melatih mata, refleks, memori, dan logikamu.
            </p>

            {/* Clean Hairline Metrics */}
            <div
              className={`${activeSlide === 0 ? 'hero-reveal' : ''} inline-flex items-center justify-center gap-3.5 @xl:gap-6 text-white/90 sky-copy-shadow border-y border-white/30 ${
                isCompactLandscape
                  ? 'mt-2 py-0.5 px-3.5 text-[10px]'
                  : 'mt-3.5 @xl:mt-4 py-1.5 px-5 text-[11px] @xl:text-xs'
              }`}
              style={{ animationDelay: '180ms' }}
            >
              <span>
                <strong className="font-display font-extrabold text-white">4</strong> Pulau
              </span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span>
                <strong className="font-display font-extrabold text-white">20+</strong> Game Kilat
              </span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span>
                <strong className="font-display font-extrabold text-white">3</strong> Level
              </span>
            </div>

            {/* Minimal Translucent Island Route Text */}
            <p
              className={`mx-auto text-white/82 font-medium tracking-wide sky-copy-shadow ${
                activeSlide === 0 ? 'hero-reveal' : ''
              } ${
                isCompactLandscape
                  ? 'hidden'
                  : 'mt-2.5 @xl:mt-3 text-[10px] @xl:text-xs leading-relaxed max-w-lg'
              }`}
              style={{ animationDelay: '210ms' }}
            >
              {DIORAMA_WORLDS.map((w, i) => (
                <span key={w.id}>
                  <span>{w.title}</span>
                  {i < DIORAMA_WORLDS.length - 1 && (
                    <span aria-hidden="true" className="mx-1.5 opacity-55">→</span>
                  )}
                </span>
              ))}
            </p>

            {/* Centered Crisp Primary CTA */}
            <div
              className={`${activeSlide === 0 ? 'hero-reveal' : ''} ${
                isCompactLandscape ? 'mt-3' : 'mt-5 @xl:mt-6'
              } flex items-center justify-center`}
              style={{ animationDelay: '240ms' }}
            >
              <button
                type="button"
                onClick={goNext}
                className={`group relative overflow-hidden diorama-cta-shine inline-flex items-center gap-2 rounded-md bg-[#2B7BF6] hover:bg-[#1E6CE6] dark:bg-[#3F8BFF] dark:hover:bg-[#2F7CF2] border-b-[3px] border-[#1A56B8] text-white font-display font-bold uppercase tracking-[0.16em] shadow-[0_12px_30px_rgba(16,74,170,0.34)] transition-all hover:-translate-y-0.5 active:translate-y-0 active:border-b whitespace-nowrap cursor-pointer ${
                  isCompactLandscape
                    ? 'px-6 py-2 text-[11px]'
                    : 'px-9 @xl:px-11 py-3 @xl:py-3.5 text-xs @xl:text-sm'
                }`}
              >
                <span>Mulai Bermain!</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>

        {/* SLIDES 1–4: Frosted Glass World Narrative + 6 Translucent Game Boards per Island */}
        {DIORAMA_WORLDS.map((world, worldIndex) => {
          const isCurrent = activeSlide === worldIndex + 1;

          return (
            <div
              key={world.id}
              className={`w-full shrink-0 flex items-center ${
                isCompactLandscape ? 'px-11 py-1.5' : 'px-3.5 @xl:px-14 @4xl:px-20 py-2.5 @xl:py-5'
              } ${!isCurrent ? 'max-h-[440px] @xl:max-h-none overflow-hidden' : ''}`}
            >
              <div
                className={`grid w-full items-center ${
                  isCompactLandscape
                    ? 'grid-cols-12 gap-2.5'
                    : 'grid-cols-1 @4xl:grid-cols-12 gap-2.5 @xl:gap-4 @4xl:gap-6 items-start @4xl:items-center'
                }`}
              >
                {/* Left World Emblem & Narrative */}
                <div
                  key={`world-info-${world.id}-${isCurrent ? 'active' : 'idle'}`}
                  className={`rounded-2xl @4xl:rounded-3xl bg-white/76 dark:bg-[#161524]/76 backdrop-blur-xl border border-white/85 dark:border-white/15 shadow-[0_20px_50px_rgba(24,22,38,0.16)] ${
                    isCompactLandscape
                      ? 'col-span-3 p-2.5 flex flex-col items-center text-center gap-2'
                      : '@4xl:col-span-3 p-2.5 @xl:p-4 @4xl:p-5 flex flex-row @4xl:flex-col items-center @4xl:items-stretch gap-3 @xl:gap-4 @4xl:gap-3.5'
                  } ${isCurrent ? 'diorama-card-enter' : ''}`}
                >
                  <DioramaArt
                    variant={world.id}
                    compactLandscape={isCompactLandscape}
                    className="shrink-0 mx-0 @4xl:mx-auto"
                  />
                  <div className={isCompactLandscape ? 'text-center min-w-0' : 'text-left @4xl:text-left min-w-0 flex-1'}>
                    <div
                      className={`font-bold tracking-wide ${world.accentTextClass} ${
                        isCompactLandscape ? 'text-[10px] mb-0.5' : 'text-[11px] @xl:text-xs mb-0.5 @xl:mb-1'
                      }`}
                    >
                      {world.stepLabel} · {world.gameIds.length} Game
                    </div>
                    <h2
                      className={`font-display font-bold text-[#212029] dark:text-white leading-tight ${
                        isCompactLandscape ? 'text-sm' : 'text-base @xl:text-xl @4xl:text-2xl'
                      }`}
                    >
                      {world.title}
                    </h2>
                    <p
                      className={`mt-0.5 @xl:mt-1 text-slate-700 dark:text-slate-200 ${
                        isCompactLandscape
                          ? 'text-[10px] leading-snug line-clamp-3'
                          : 'text-[11px] @xl:text-xs @4xl:text-sm leading-snug @xl:leading-relaxed line-clamp-2 @xl:line-clamp-none'
                      }`}
                    >
                      {world.description}
                    </p>
                  </div>
                </div>

                {/* Right: 3×2 / 2×3 Grid of 6 Frosted Translucent Glass Game Cartridges */}
                <div
                  className={`grid ${
                    isCompactLandscape
                      ? 'col-span-9 grid-cols-3 gap-2'
                      : '@4xl:col-span-9 grid-cols-2 @5xl:grid-cols-3 gap-2 @xl:gap-3.5'
                  }`}
                >
                  {world.gameIds.map((gameId, cardIndex) => {
                    const game = GAME_MAP[gameId];

                    if (isCompactLandscape) {
                      return (
                        <article
                          key={`${game.id}-${isCurrent ? 'on' : 'off'}`}
                          style={
                            isCurrent
                              ? { animationDelay: `${(cardIndex + 1) * 40}ms` }
                              : undefined
                          }
                          className={`group bg-white/76 hover:bg-white/92 dark:bg-[#161524]/76 dark:hover:bg-[#1F1E32]/92 backdrop-blur-xl border border-white/85 border-b-2 dark:border-white/15 rounded-xl p-2 flex flex-col justify-between shadow-sm transition-all ${
                            isCurrent ? 'diorama-card-enter' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2 min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenGame(game.id)}
                              aria-label={`Buka ${game.title}`}
                              className="w-9 h-9 rounded-lg shrink-0 bg-white/60 dark:bg-slate-900/50 border border-white/70 dark:border-white/10 flex items-center justify-center overflow-hidden cursor-pointer"
                            >
                              <GameIcon
                                gameId={game.id}
                                src={game.iconPath}
                                alt={`Ikon ${game.title}`}
                                className="w-8 h-8"
                              />
                            </button>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 text-[9px] text-slate-600 dark:text-slate-300 leading-none">
                                <span className={`font-bold truncate ${game.accentTextClass}`}>
                                  {game.category}
                                </span>
                                <span className="font-mono-num shrink-0">{game.durationLabel}</span>
                              </div>
                              <h3 className="font-display text-xs font-bold text-[#212029] dark:text-white leading-tight mt-0.5 truncate">
                                {game.title}
                              </h3>
                            </div>
                          </div>

                          <p className="mt-1 text-[10px] text-slate-700 dark:text-slate-200 leading-tight line-clamp-2">
                            {game.arcadeHook}
                          </p>

                          <div className="mt-1.5 pt-1 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-1.5">
                            <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                              <span>3 Level</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenGame(game.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-b-2 text-[10px] font-bold transition-all active:border-b active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${game.accentButtonClass}`}
                            >
                              <Play className="w-2 h-2 fill-current" />
                              <span>Main</span>
                            </button>
                          </div>
                        </article>
                      );
                    }

                    return (
                      <article
                        key={`${game.id}-${isCurrent ? 'on' : 'off'}`}
                        style={
                          isCurrent
                            ? { animationDelay: `${(cardIndex + 1) * 55}ms` }
                            : undefined
                        }
                        className={`group bg-white/76 hover:bg-white/90 dark:bg-[#161524]/76 dark:hover:bg-[#1F1E32]/90 backdrop-blur-xl border border-white/85 border-b-[3px] dark:border-white/15 rounded-xl @xl:rounded-2xl overflow-hidden flex flex-col @xl:flex-row items-stretch p-2 @xl:p-0 shadow-[0_14px_34px_rgba(24,22,38,0.14)] transition-all duration-200 hover:-translate-y-1 ${
                          isCurrent ? 'diorama-card-enter' : ''
                        }`}
                      >
                        {/* Compact top row on mobile portrait (< 576px) */}
                        <div className="flex @xl:hidden items-start gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenGame(game.id)}
                            aria-label={`Buka ${game.title}`}
                            className="w-9 h-9 rounded-lg shrink-0 bg-white/60 dark:bg-slate-900/50 border border-white/70 dark:border-white/10 flex items-center justify-center overflow-hidden cursor-pointer"
                          >
                            <GameIcon
                              gameId={game.id}
                              src={game.iconPath}
                              alt={`Ikon ${game.title}`}
                              className="w-8 h-8"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1 text-[9px] text-slate-600 dark:text-slate-300 leading-none">
                              <span className={`font-bold truncate ${game.accentTextClass}`}>
                                {game.category}
                              </span>
                              <span className="font-mono-num shrink-0">{game.durationLabel}</span>
                            </div>
                            <h3 className="font-display text-xs font-bold text-[#212029] dark:text-white leading-tight mt-0.5 truncate">
                              {game.title}
                            </h3>
                          </div>
                        </div>

                        {/* Full left icon rail on >= 576px */}
                        <button
                          type="button"
                          onClick={() => onOpenGame(game.id)}
                          aria-label={`Buka ${game.title}`}
                          className="hidden @xl:flex w-20 @4xl:w-22 shrink-0 bg-white/45 dark:bg-slate-900/45 border-r border-white/55 dark:border-white/10 items-center justify-center relative cursor-pointer overflow-hidden"
                        >
                          <GameIcon
                            gameId={game.id}
                            src={game.iconPath}
                            alt={`Ikon ${game.title}`}
                            className="relative z-10 w-14 h-14 @4xl:w-15 @4xl:h-15 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 group-hover:-translate-y-0.5"
                          />
                        </button>

                        <div className="mt-1 @xl:mt-0 @xl:p-3.5 flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <div className="hidden @xl:flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                              <span className={`font-bold truncate ${game.accentTextClass}`}>
                                {game.category}
                              </span>
                              <span className="font-mono-num shrink-0">{game.durationLabel}</span>
                            </div>
                            <h3 className="hidden @xl:block font-display text-base font-bold text-[#212029] dark:text-white leading-snug">
                              {game.title}
                            </h3>
                            <p className="text-[10px] @xl:text-xs @xl:mt-1 text-slate-700 dark:text-slate-200 leading-tight @xl:leading-snug line-clamp-2 @xl:line-clamp-none">
                              {game.arcadeHook}
                            </p>
                          </div>

                          <div className="mt-1.5 @xl:mt-3 pt-1 @xl:pt-2 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-1.5 @xl:gap-2">
                            <div className="text-[10px] @xl:text-[11px] text-slate-600 dark:text-slate-300 truncate">
                              <span>3 Level</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onOpenGame(game.id)}
                              className={`inline-flex items-center gap-1 px-2.5 @xl:px-3 py-0.5 @xl:py-1 rounded-full border-b-2 @xl:border-b-[3px] text-[10px] @xl:text-[11px] font-bold transition-all active:border-b active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${game.accentButtonClass}`}
                            >
                              <Play className="w-2 h-2 @xl:w-2.5 @xl:h-2.5 fill-current" />
                              <span>Main</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Minimal Carousel Position Bar + Discreet Bottom-Right Controls on Open-Sky Slide 0 */}
      <div className={`relative ${isCompactLandscape ? 'pb-1.5 pt-0.5' : 'pb-2.5 @xl:pb-3.5 pt-1'} px-4 flex items-center justify-center gap-2.5 shrink-0`}>
        {activeSlide > 0 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Geser ke diorama sebelumnya"
            className="flex @xl:hidden items-center justify-center w-9 h-9 rounded-full bg-white/80 dark:bg-[#191826]/80 backdrop-blur-xl border border-white/85 dark:border-white/20 text-[#2B2A33] dark:text-slate-100 shadow-sm cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          className={`inline-flex items-center gap-2.5 rounded-full backdrop-blur-md transition-colors duration-300 ${
            activeSlide === 0
              ? 'bg-white/18 border border-white/38 text-white shadow-xs'
              : 'bg-white/75 dark:bg-[#181726]/75 border border-white/85 dark:border-white/15 shadow-sm'
          } ${
            isCompactLandscape ? 'px-3 py-1' : 'px-4 py-1.5'
          }`}
        >
          <div className="flex items-center gap-1.5" aria-label="Posisi slide diorama">
            {Array.from({ length: TOTAL_DIORAMA_SLIDES }, (_, idx) => {
              const active = activeSlide === idx;
              return (
                <span
                  key={idx}
                  className={`${isCompactLandscape ? 'h-1.5' : 'h-2'} rounded-full transition-all duration-300 ${
                    active
                      ? isCompactLandscape
                        ? activeSlide === 0
                          ? 'w-5 bg-white'
                          : 'w-5 bg-[#2B7BF6] dark:bg-[#7CC0FF]'
                        : activeSlide === 0
                          ? 'w-7 bg-white'
                          : 'w-7 bg-[#2B7BF6] dark:bg-[#7CC0FF]'
                      : activeSlide === 0
                        ? 'w-1.5 @xl:w-2 bg-white/45'
                        : 'w-1.5 @xl:w-2 bg-slate-500/45 dark:bg-slate-400/50'
                  }`}
                />
              );
            })}
          </div>
          <span
            className={`${isCompactLandscape ? 'text-[11px]' : 'text-xs'} font-semibold whitespace-nowrap ${
              activeSlide === 0
                ? 'text-white sky-copy-shadow'
                : 'text-[#212029] dark:text-slate-200'
            }`}
          >
            {activeSlide === 0 ? 'Beranda' : DIORAMA_WORLDS[activeSlide - 1].title}
          </span>
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Geser ke diorama berikutnya"
          className={`flex @xl:hidden items-center justify-center w-9 h-9 rounded-full backdrop-blur-xl shadow-sm cursor-pointer shrink-0 ${
            activeSlide === 0
              ? 'bg-white/22 border border-white/45 text-white'
              : 'bg-white/80 dark:bg-[#191826]/80 border border-white/85 dark:border-white/20 text-[#2B2A33] dark:text-slate-100'
          }`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Discreet Bottom-Right Sound & Theme Icons on Open-Sky Beranda (Interland style) */}
        {activeSlide === 0 && (
          <div className="hidden @xl:flex items-center gap-2 absolute right-5 top-1/2 -translate-y-1/2 text-white/85">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Beralih ke mode gelap' : 'Beralih ke mode terang'}
              className="p-1.5 text-white/85 hover:text-white sky-copy-shadow transition-transform hover:scale-110 cursor-pointer"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Matikan efek suara' : 'Aktifkan efek suara'}
              className="p-1.5 text-white/85 hover:text-white sky-copy-shadow transition-transform hover:scale-110 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
