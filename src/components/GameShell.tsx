import React from 'react';
import { ArrowLeft, ListChecks, Play, RotateCcw } from 'lucide-react';
import { DIFFICULTIES, GAME_INSTRUCTIONS } from '../data/gamesCatalog';
import { DifficultyLevel, GameMetadata, GamePhase, GameResultPayload } from '../types/game';
import { GameIcon } from './GameIcon';

interface GameShellProps {
  game: GameMetadata;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (diff: DifficultyLevel) => void;
  phase: GamePhase;
  onStart: () => void;
  onRestart: () => void;
  onExit: () => void;
  result: GameResultPayload | null;
  hudItems?: Array<{ label: string; value: string }>;
  isCompactLandscape?: boolean;
  children: React.ReactNode;
}

export function GameShell({
  game,
  difficulty,
  onChangeDifficulty,
  phase,
  onStart,
  onRestart,
  onExit,
  result,
  hudItems = [],
  isCompactLandscape = false,
  children,
}: GameShellProps) {

  const instructions = GAME_INSTRUCTIONS[game.id] ?? [];

  const evaluation = result
    ? (() => {
        const acc = Math.max(0, Math.min(100, Math.round(result.accuracy)));
        const diffBoost =
          result.difficulty === 'ekstrem' ? 6 : result.difficulty === 'fokus' ? 3 : 0;
        const scoreFactor =
          result.score > 0 ? Math.min(4, Math.round(Math.log10(result.score + 1))) : 0;
        const focusPercent =
          result.score <= 0 && acc <= 0
            ? 0
            : Math.max(10, Math.min(100, Math.round(acc * 0.92 + diffBoost + scoreFactor * 1.5)));

        if (focusPercent >= 90) {
          return {
            focusPercent,
            grade: 'S',
            label: 'Fokus Tajam!',
            message: 'Tajam banget! Konsentrasi dan ketelitianmu di ronde ini super melek.',
            barClass: 'bg-emerald-500',
            textClass: 'text-emerald-600 dark:text-emerald-400',
          };
        }
        if (focusPercent >= 75) {
          return {
            focusPercent,
            grade: 'A',
            label: 'Fokus Mantap',
            message: 'Stabil dan segar! Responmu di ronde ini sudah sangat baik.',
            barClass: 'bg-[#2B7BF6]',
            textClass: 'text-[#1E6CE6] dark:text-[#7CC0FF]',
          };
        }
        if (focusPercent >= 55) {
          return {
            focusPercent,
            grade: 'B',
            label: 'Mulai Segar',
            message: 'Cukup bagus buat pemanasan—coba sekali lagi biar makin fokus!',
            barClass: 'bg-amber-500',
            textClass: 'text-amber-600 dark:text-amber-400',
          };
        }
        return {
          focusPercent,
          grade: 'C',
          label: 'Butuh Rehat',
          message: 'Tarik napas sebentar, lalu coba lagi dengan ritme yang lebih santai.',
          barClass: 'bg-rose-500',
          textClass: 'text-rose-600 dark:text-rose-400',
        };
      })()
    : null;

  return (
    <section className={`${phase === 'SUMMARY' ? 'max-w-2xl' : 'max-w-4xl'} mx-auto w-full`}>
      {phase !== 'SUMMARY' && (
        <div className={`flex flex-wrap items-center justify-between gap-2 @xl:gap-4 ${isCompactLandscape ? 'mb-2' : 'mb-3 @xl:mb-4'}`}>
          <button
            type="button"
            onClick={onExit}
            className={`inline-flex items-center gap-1.5 @xl:gap-2 rounded-full bg-white/80 dark:bg-[#181726]/78 backdrop-blur-xl border border-white/85 dark:border-white/15 font-semibold text-slate-800 dark:text-slate-100 hover:border-[#2B7BF6] shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCompactLandscape ? 'px-3 py-1 text-xs' : 'px-3.5 @xl:px-4 py-1.5 @xl:py-2 text-xs @xl:text-sm'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5 @xl:w-4 @xl:h-4" />
            <span className="@xl:hidden">Daftar Game</span>
            <span className="hidden @xl:inline">Kembali ke Daftar Game</span>
          </button>

          <div className="px-3 @xl:px-3.5 py-1 rounded-full bg-white/75 dark:bg-[#181726]/75 backdrop-blur-xl border border-white/80 dark:border-white/15 text-[11px] @xl:text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs truncate max-w-[200px] @xl:max-w-none">
            {game.title} · Level {DIFFICULTIES[difficulty].label}
          </div>
        </div>
      )}

      {/* Luxurious Frosted Translucent Glass Game Board */}
      <div className="bg-white/78 dark:bg-[#171625]/76 backdrop-blur-2xl border border-white/85 border-b-[3px] dark:border-white/15 rounded-2xl @xl:rounded-3xl overflow-hidden shadow-[0_24px_64px_rgba(20,18,36,0.2)]">
        {phase === 'PLAYING' && (
          <div
            className={`${game.arenaHeaderClass} ${
              isCompactLandscape ? 'px-3.5 py-1.5' : 'px-4 @xl:px-6 py-2.5 @xl:py-3.5'
            } flex flex-wrap items-center justify-between gap-2.5 @xl:gap-4`}
          >
            <div className="flex items-center gap-2 @xl:gap-3">
              <span className={`font-display font-bold tracking-tight ${isCompactLandscape ? 'text-sm' : 'text-base @xl:text-lg'}`}>
                {game.title}
              </span>
              <span className="text-xs opacity-75 font-medium">
                {DIFFICULTIES[difficulty].label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 @xl:gap-6">
              {hudItems.map((item) => (
                <div key={item.label} className="text-right">
                  <div className="text-[10px] @xl:text-[11px] opacity-75 leading-none mb-0.5">{item.label}</div>
                  <div className={`font-mono-num font-bold leading-none ${isCompactLandscape ? 'text-xs' : 'text-sm @xl:text-lg'}`}>
                    {item.value}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={onRestart}
                aria-label="Ulangi permainan"
                title="Ulangi permainan"
                className={`inline-flex items-center gap-1 rounded-full bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 border border-black/10 dark:border-white/20 font-semibold transition-colors cursor-pointer ${
                  isCompactLandscape ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Ulangi</span>
              </button>
            </div>
          </div>
        )}

        <div className={isCompactLandscape ? 'p-3' : 'p-4 @xl:p-6 md:p-8'}>
          {phase === 'READY' && (
            <div className="max-w-2xl mx-auto">
              <div
                className={`${game.stageBgClass} rounded-2xl ${
                  isCompactLandscape ? 'p-2.5 mb-2.5 gap-3' : 'p-4 @xl:p-5 mb-4 @xl:mb-5 gap-4 @xl:gap-5'
                } flex flex-col @xl:flex-row items-center border border-slate-200/60 dark:border-slate-800`}
              >
                <GameIcon
                  gameId={game.id}
                  src={game.iconPath}
                  alt={`Ikon 3D ${game.title}`}
                  className={isCompactLandscape ? 'w-14 h-14 shrink-0' : 'w-18 h-18 @xl:w-24 @xl:h-24 shrink-0'}
                />
                <div className="text-center @xl:text-left min-w-0">
                  <div className={`text-[11px] @xl:text-xs font-bold mb-0.5 ${game.accentTextClass}`}>
                    {game.category} · {game.durationLabel}
                  </div>
                  <h1 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isCompactLandscape ? 'text-lg' : 'text-xl @xl:text-2xl md:text-3xl'}`}>
                    {game.title}
                  </h1>
                  <p className={`mt-0.5 text-slate-700 dark:text-slate-200 ${isCompactLandscape ? 'text-[11px] leading-snug' : 'text-xs @xl:text-sm md:text-base leading-relaxed'}`}>
                    {game.shortDesc}
                  </p>
                </div>
              </div>

              {instructions.length > 0 && (
                <div
                  className={`rounded-2xl bg-white/70 dark:bg-slate-900/45 border border-white/80 dark:border-white/10 ${
                    isCompactLandscape ? 'p-2.5 mb-2.5' : 'p-3.5 @xl:p-4 mb-4 @xl:mb-5'
                  }`}
                >
                  <div
                    className={`flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200 ${
                      isCompactLandscape ? 'text-[11px] mb-1.5' : 'text-xs @xl:text-sm mb-2'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5 @xl:w-4 @xl:h-4" />
                    <span>Cara Bermain</span>
                  </div>
                  <ol
                    className={`list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300 ${
                      isCompactLandscape ? 'text-[11px] leading-tight' : 'text-xs @xl:text-sm leading-relaxed'
                    }`}
                  >
                    {instructions.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <p
                    className={`mt-2 text-slate-500 dark:text-slate-400 ${
                      isCompactLandscape ? 'text-[10px] leading-tight' : 'text-[11px] @xl:text-xs'
                    }`}
                  >
                    Waktu baru berjalan setelah kamu menekan tombol Main Sekarang.
                  </p>
                </div>
              )}

              <div className={isCompactLandscape ? 'mb-2.5' : 'mb-5 @xl:mb-7'}>
                <div className={`text-[11px] @xl:text-xs font-bold text-slate-500 dark:text-slate-400 ${isCompactLandscape ? 'mb-1.5' : 'mb-2.5 @xl:mb-3'}`}>
                  Pilih Level Sebelum Main
                </div>
                <div className="grid grid-cols-1 @xl:grid-cols-3 gap-2 @xl:gap-3">
                  {(['santai', 'fokus', 'ekstrem'] as DifficultyLevel[]).map((level) => {
                    const cfg = DIFFICULTIES[level];
                    const active = difficulty === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => onChangeDifficulty(level)}
                        className={`text-left ${isCompactLandscape ? 'p-2.5 rounded-xl' : 'p-4 rounded-2xl'} border-2 border-b-[4px] transition-all cursor-pointer ${
                          active
                            ? 'border-[#2B7BF6] bg-[#EAF3FF]/92 dark:bg-[#1A2D4F]/85'
                            : 'border-white/70 bg-white/60 dark:bg-slate-900/45 dark:border-white/10 hover:border-[#2B7BF6]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className={`font-display font-bold text-[#2B2A33] dark:text-white ${isCompactLandscape ? 'text-sm' : 'text-base'}`}>
                            {cfg.label}
                          </span>
                          <span className="font-mono-num text-[11px] font-bold text-[#1E6CE6] dark:text-[#7CC0FF]">
                            {cfg.multiplier.toFixed(1)}× poin
                          </span>
                        </div>
                        <p className={`text-slate-600 dark:text-slate-300 ${isCompactLandscape ? 'text-[11px] leading-tight' : 'text-xs leading-relaxed'}`}>
                          {game.difficultyNotes[level]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col @xl:flex-row @xl:items-center justify-between gap-2.5 @xl:gap-4 pt-1">
                <p className={`text-slate-500 dark:text-slate-400 max-w-md ${isCompactLandscape ? 'text-[11px] leading-snug' : 'text-xs leading-relaxed'}`}>
                  {game.benefit}
                </p>
                <button
                  type="button"
                  onClick={onStart}
                  className={`inline-flex items-center justify-center gap-2 rounded-full border-b-[3px] font-bold shadow-sm transition-all active:border-b active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer ${game.accentButtonClass} ${
                    isCompactLandscape ? 'px-6 py-2 text-xs' : 'px-8 py-3 text-sm'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Main Sekarang!</span>
                </button>
              </div>
            </div>
          )}

          {phase === 'PLAYING' && <div>{children}</div>}

          {phase === 'SUMMARY' && result && evaluation && (
            <div className="max-w-xl mx-auto">
              {/* Header Banner: Predikat, Status Fokus & Skor Ronde */}
              <div
                className={`${game.arenaHeaderClass} rounded-2xl ${
                  isCompactLandscape ? 'p-3 mb-3 gap-2.5' : 'p-4 @xl:p-5 mb-4 gap-3 @xl:gap-4'
                } flex flex-wrap items-center justify-between`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`${
                      isCompactLandscape ? 'w-11 h-11 text-xl' : 'w-13 h-13 @xl:w-14 @xl:h-14 text-2xl'
                    } rounded-2xl bg-white/20 backdrop-blur-sm border border-white/35 flex items-center justify-center font-display font-extrabold shrink-0`}
                    aria-label={`Predikat ${evaluation.grade}`}
                  >
                    {evaluation.grade}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] opacity-80 truncate">
                      {game.title} · Level {DIFFICULTIES[result.difficulty].label}
                    </div>
                    <h2
                      className={`font-display font-bold leading-tight ${
                        isCompactLandscape ? 'text-lg' : 'text-xl @xl:text-2xl'
                      }`}
                    >
                      {evaluation.label}
                    </h2>
                    <p className="text-xs opacity-85 mt-0.5 leading-snug">
                      {evaluation.message}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-auto">
                  <div className="text-[11px] opacity-80">Skor Ronde Ini</div>
                  <div
                    className={`font-mono-num font-bold leading-none mt-0.5 ${
                      isCompactLandscape ? 'text-2xl' : 'text-2xl @xl:text-4xl'
                    }`}
                  >
                    {result.score.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Indikator Tingkat Fokus */}
              <div
                className={`rounded-2xl bg-slate-50/90 dark:bg-slate-900/55 border border-slate-200/80 dark:border-white/10 ${
                  isCompactLandscape ? 'p-2.5 mb-2.5' : 'p-3.5 @xl:p-4 mb-3.5'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Tingkat Fokus
                  </span>
                  <span className={`font-mono-num text-lg @xl:text-xl font-extrabold ${evaluation.textClass}`}>
                    {evaluation.focusPercent}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200/90 dark:bg-slate-700/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${evaluation.barClass}`}
                    style={{ width: `${evaluation.focusPercent}%` }}
                  />
                </div>
              </div>

              {/* Rincian Penilaian Ronde Ini (Reset Otomatis Saat Ganti Game) */}
              <div
                className={`grid grid-cols-2 @xl:grid-cols-4 gap-2.5 @xl:gap-3 ${
                  isCompactLandscape ? 'mb-2.5' : 'mb-3'
                }`}
              >
                <div className="rounded-xl bg-white/85 dark:bg-slate-800/60 border border-slate-200/75 dark:border-white/10 px-3 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Akurasi</div>
                  <div className="font-mono-num text-base @xl:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {result.accuracy}%
                  </div>
                </div>
                <div className="rounded-xl bg-white/85 dark:bg-slate-800/60 border border-slate-200/75 dark:border-white/10 px-3 py-2.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Durasi</div>
                  <div className="font-mono-num text-base @xl:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {(result.durationMs / 1000).toFixed(1)} dtk
                  </div>
                </div>
                {result.highlights.slice(0, 2).map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-white/85 dark:bg-slate-800/60 border border-slate-200/75 dark:border-white/10 px-3 py-2.5"
                  >
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.label}
                    </div>
                    <div className="font-mono-num text-base @xl:text-lg font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              <p className={`text-[11px] text-slate-500 dark:text-slate-400 text-center pb-4 border-b border-slate-200/80 dark:border-slate-800 ${isCompactLandscape ? 'mb-3' : 'mb-5'}`}>
                Penilaian khusus ronde ini — otomatis direset saat kamu main lagi atau pindah game.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onExit}
                  className="px-5 py-2.5 rounded-full border-2 border-[#DCE6F5] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#2B7BF6] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Pilih Game Lain
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#2B7BF6] hover:bg-[#1E6CE6] border-b-[3px] border-[#1A56B8] text-white text-sm font-bold transition-all active:border-b active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Main Lagi!</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
