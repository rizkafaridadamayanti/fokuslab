import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface SchulteGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

function shuffleNumbers(total: number): number[] {
  const arr = Array.from({ length: total }, (_, i) => i + 1);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function SchulteGame({ difficulty, onHudChange, onFinish }: SchulteGameProps) {
  const gridSize = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const totalNumbers = gridSize * gridSize;

  const [numbers] = useState<number[]>(() => shuffleNumbers(totalNumbers));
  const [nextTarget, setNextTarget] = useState(1);
  const [mistakes, setMistakes] = useState(0);
  const [wrongTile, setWrongTile] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startRef = useRef<number>(performance.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    startRef.current = performance.now();
    const interval = window.setInterval(() => {
      if (!finishedRef.current) {
        setElapsedMs(performance.now() - startRef.current);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, []);

  const totalAttempts = nextTarget - 1 + mistakes;
  const accuracy = totalAttempts > 0 ? Math.round(((nextTarget - 1) / totalAttempts) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Target Berikutnya', value: `${nextTarget} / ${totalNumbers}` },
      { label: 'Waktu', value: `${(elapsedMs / 1000).toFixed(1)} dtk` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [nextTarget, totalNumbers, elapsedMs, accuracy, onHudChange]);

  const handleTileClick = useCallback(
    (num: number) => {
      if (finishedRef.current) return;

      if (num === nextTarget) {
        soundFX.playCorrect(Math.min(nextTarget, 8));
        if (nextTarget === totalNumbers) {
          finishedRef.current = true;
          const finalDuration = Math.max(500, Math.round(performance.now() - startRef.current));
          const finalAttempts = totalNumbers + mistakes;
          const finalAccuracy = Math.round((totalNumbers / finalAttempts) * 100);

          const parSeconds = gridSize === 4 ? 22 : gridSize === 5 ? 38 : 62;
          const actualSeconds = finalDuration / 1000;
          const speedFactor = Math.max(0.4, Math.min(2.2, parSeconds / Math.max(3, actualSeconds)));
          const basePoints = totalNumbers * 25;
          const rawScore = basePoints * speedFactor * (finalAccuracy / 100) * DIFFICULTIES[difficulty].multiplier;

          soundFX.playComplete();
          onFinish({
            gameId: 'schulte',
            difficulty,
            score: Math.round(rawScore),
            accuracy: finalAccuracy,
            durationMs: finalDuration,
            highlights: [
              { label: 'Ukuran Grid', value: `${gridSize}×${gridSize}` },
              { label: 'Kesalahan', value: `${mistakes}` },
            ],
          });
        } else {
          setNextTarget((prev) => prev + 1);
        }
      } else if (num > nextTarget) {
        soundFX.playError();
        setMistakes((prev) => prev + 1);
        setWrongTile(num);
        window.setTimeout(() => {
          setWrongTile((curr) => (curr === num ? null : curr));
        }, 260);
      }
    },
    [nextTarget, totalNumbers, mistakes, gridSize, difficulty, onFinish]
  );

  const gridColsClass = useMemo(() => {
    if (gridSize === 4) return 'grid-cols-4 max-w-md';
    if (gridSize === 5) return 'grid-cols-5 max-w-lg';
    return 'grid-cols-6 max-w-xl';
  }, [gridSize]);

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center justify-between w-full max-w-xl mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Pusatkan mata di tengah kotak, lalu klik berurutan dari <strong className="text-slate-900 dark:text-white">1</strong> sampai <strong className="text-slate-900 dark:text-white">{totalNumbers}</strong>.
        </p>
        <div className="shrink-0 pl-4 text-right">
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Cari Angka</span>
          <span className="font-mono-num text-2xl font-bold text-[#5A7EC8] dark:text-[#9BB8FA]">
            {nextTarget}
          </span>
        </div>
      </div>

      <div className={`grid ${gridColsClass} gap-1.5 sm:gap-3 w-full mx-auto`}>
        {numbers.map((num) => {
          const isCompleted = num < nextTarget;
          const isWrong = wrongTile === num;

          return (
            <button
              key={num}
              type="button"
              disabled={isCompleted}
              onClick={() => handleTileClick(num)}
              className={`aspect-square min-h-[40px] sm:min-h-[44px] rounded-xl font-mono-num font-bold transition-all duration-100 flex items-center justify-center select-none cursor-pointer ${
                gridSize === 6 ? 'text-base sm:text-xl' : 'text-lg sm:text-2xl'
              } ${
                isCompleted
                  ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-300 dark:text-slate-600 border border-transparent cursor-default'
                  : isWrong
                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 border-2 border-rose-300 animate-gentle-shake'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300/80 dark:border-b-slate-950 hover:border-[#8FB3FA] hover:bg-[#EFF5FF] dark:hover:bg-slate-700/60 active:border-b active:translate-y-[2px]'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}
