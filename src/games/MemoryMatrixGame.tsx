import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface MemoryMatrixGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

function pickTargets(gridSize: number, count: number): number[] {
  const total = gridSize * gridSize;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

export function MemoryMatrixGame({ difficulty, onHudChange, onFinish }: MemoryMatrixGameProps) {
  const initialGrid = difficulty === 'santai' ? 3 : difficulty === 'fokus' ? 4 : 5;
  const initialTargets = difficulty === 'santai' ? 3 : difficulty === 'fokus' ? 4 : 5;
  const previewMs = difficulty === 'santai' ? 1600 : difficulty === 'fokus' ? 1200 : 850;
  const MAX_ROUNDS = 8;

  const [round, setRound] = useState(1);
  const [gridSize, setGridSize] = useState(initialGrid);
  const [targetCount, setTargetCount] = useState(initialTargets);
  const [targets, setTargets] = useState<number[]>(() => pickTargets(initialGrid, initialTargets));
  const [phase, setPhase] = useState<'MEMORIZE' | 'RECALL' | 'TRANSITION'>('MEMORIZE');
  const [selected, setSelected] = useState<number[]>([]);
  const [wrongClicks, setWrongClicks] = useState<number[]>([]);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [correctTilesTotal, setCorrectTilesTotal] = useState(0);
  const [attemptsTotal, setAttemptsTotal] = useState(0);

  const startRef = useRef(performance.now());
  const finishedRef = useRef(false);

  const finalizeGame = useCallback(
    (finalScore: number, correctTiles: number, totalAttempts: number, completedRounds: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const durationMs = Math.max(1000, Math.round(performance.now() - startRef.current));
      const accuracy = totalAttempts > 0 ? Math.round((correctTiles / totalAttempts) * 100) : 0;
      soundFX.playComplete();
      onFinish({
        gameId: 'memory',
        difficulty,
        score: Math.round(finalScore * DIFFICULTIES[difficulty].multiplier),
        accuracy,
        durationMs,
        highlights: [
          { label: 'Ronde Tercapai', value: `${completedRounds} / ${MAX_ROUNDS}` },
          { label: 'Kotak Benar', value: `${correctTiles}` },
        ],
      });
    },
    [difficulty, onFinish]
  );

  useEffect(() => {
    if (phase !== 'MEMORIZE') return;
    const timer = window.setTimeout(() => {
      setPhase('RECALL');
    }, previewMs);
    return () => window.clearTimeout(timer);
  }, [phase, previewMs, round]);

  const accuracy = attemptsTotal > 0 ? Math.round((correctTilesTotal / attemptsTotal) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Ronde', value: `${round} / ${MAX_ROUNDS}` },
      { label: 'Nyawa', value: `${lives} / 3` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [round, lives, score, accuracy, difficulty, onHudChange]);

  const advanceRound = useCallback(
    (nextRoundNum: number, nextScore: number, nextCorrect: number, nextAttempts: number) => {
      if (nextRoundNum > MAX_ROUNDS) {
        finalizeGame(nextScore, nextCorrect, nextAttempts, MAX_ROUNDS);
        return;
      }

      const nextGrid =
        difficulty === 'santai'
          ? nextRoundNum >= 4
            ? 4
            : 3
          : difficulty === 'fokus'
            ? nextRoundNum >= 5
              ? 5
              : 4
            : nextRoundNum >= 4
              ? 6
              : 5;

      const nextCount = Math.min(nextGrid * nextGrid - 2, initialTargets + nextRoundNum - 1);

      setPhase('TRANSITION');
      window.setTimeout(() => {
        setRound(nextRoundNum);
        setGridSize(nextGrid);
        setTargetCount(nextCount);
        setTargets(pickTargets(nextGrid, nextCount));
        setSelected([]);
        setWrongClicks([]);
        setPhase('MEMORIZE');
      }, 450);
    },
    [difficulty, finalizeGame, initialTargets]
  );

  const handleTileClick = (index: number) => {
    if (phase !== 'RECALL' || finishedRef.current) return;
    if (selected.includes(index) || wrongClicks.includes(index)) return;

    const nextAttempts = attemptsTotal + 1;
    setAttemptsTotal(nextAttempts);

    if (targets.includes(index)) {
      const nextSelected = [...selected, index];
      const nextCorrect = correctTilesTotal + 1;
      const nextScore = score + 60 + round * 15;
      setSelected(nextSelected);
      setCorrectTilesTotal(nextCorrect);
      setScore(nextScore);
      soundFX.playCorrect(nextSelected.length);

      if (nextSelected.length === targets.length) {
        const roundBonus = 120;
        const totalAfterBonus = nextScore + roundBonus;
        setScore(totalAfterBonus);
        advanceRound(round + 1, totalAfterBonus, nextCorrect, nextAttempts);
      }
    } else {
      soundFX.playError();
      setWrongClicks((prev) => [...prev, index]);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        finalizeGame(score, correctTilesTotal, nextAttempts, round - 1);
      }
    }
  };

  const totalCells = gridSize * gridSize;

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Status Fase</span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {phase === 'MEMORIZE'
              ? `Hafalkan ${targetCount} kotak menyala...`
              : phase === 'RECALL'
                ? `Pilih kembali ${targetCount - selected.length} kotak tersisa`
                : 'Mempersiapkan pola berikutnya...'}
          </span>
        </div>
        <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
          Grid {gridSize}×{gridSize}
        </div>
      </div>

      <div
        className="grid gap-2.5 sm:gap-3 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          maxWidth: gridSize >= 6 ? '440px' : '380px',
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isTarget = targets.includes(idx);
          const isMemorizeVisible = phase === 'MEMORIZE' && isTarget;
          const isFound = selected.includes(idx);
          const isWrong = wrongClicks.includes(idx);

          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'RECALL' || isFound || isWrong}
              onClick={() => handleTileClick(idx)}
              aria-label={`Kotak ${idx + 1}`}
              className={`aspect-square min-h-[44px] rounded-xl border transition-all duration-150 cursor-pointer ${
                isMemorizeVisible || isFound
                  ? 'bg-indigo-600 border-indigo-600 border-b-[3px] border-b-indigo-800 dark:bg-indigo-500 dark:border-indigo-500 dark:border-b-indigo-700 shadow-sm'
                  : isWrong
                    ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-500 animate-gentle-shake'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 hover:border-indigo-400 active:border-b active:translate-y-[2px]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
