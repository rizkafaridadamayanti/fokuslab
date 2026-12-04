import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface PathMemoryGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

// Generate a contiguous stepped path from bottom row (gridSize - 1) to top row (0)
function buildSteppedPath(gridSize: number): number[] {
  const path: number[] = [];
  let col = Math.floor(Math.random() * gridSize);
  let row = gridSize - 1;
  path.push(row * gridSize + col);

  while (row > 0) {
    const canLeft = col > 0 && !path.includes(row * gridSize + (col - 1));
    const canRight = col < gridSize - 1 && !path.includes(row * gridSize + (col + 1));
    const roll = Math.random();

    if (roll < 0.55) {
      row -= 1;
    } else if (roll < 0.78 && canLeft) {
      col -= 1;
    } else if (canRight) {
      col += 1;
    } else {
      row -= 1;
    }
    path.push(row * gridSize + col);
  }
  return path;
}

export function PathMemoryGame({ difficulty, onHudChange, onFinish }: PathMemoryGameProps) {
  const MAX_ROUNDS = 6;
  const gridSize = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const previewMs = difficulty === 'santai' ? 1600 : difficulty === 'fokus' ? 1200 : 850;

  const [round, setRound] = useState(1);
  const [path, setPath] = useState<number[]>(() => buildSteppedPath(gridSize));
  const [phase, setPhase] = useState<'MEMORIZE' | 'STEP' | 'TRANSITION'>('MEMORIZE');
  const [stepIndex, setStepIndex] = useState(1); // start tile (index 0) is already shown
  const [lives, setLives] = useState(3);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctSteps, setCorrectSteps] = useState(0);
  const [totalSteps, setTotalSteps] = useState(0);

  const startRef = useRef(performance.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    if (phase !== 'MEMORIZE') return;
    const timer = window.setTimeout(() => {
      setPhase('STEP');
    }, previewMs);
    return () => window.clearTimeout(timer);
  }, [phase, previewMs, round]);

  const accuracy = totalSteps > 0 ? Math.round((correctSteps / totalSteps) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Ronde', value: `${round} / ${MAX_ROUNDS}` },
      { label: 'Nyawa', value: `${lives} / 3` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
    ]);
  }, [round, lives, score, difficulty, onHudChange]);

  const finishGame = useCallback(
    (finalScore: number, finalCorrect: number, finalTotal: number, completedRounds: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finalAcc = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
      soundFX.playComplete();
      onFinish({
        gameId: 'path',
        difficulty,
        score: Math.round(finalScore * DIFFICULTIES[difficulty].multiplier),
        accuracy: finalAcc,
        durationMs: Math.max(1000, Math.round(performance.now() - startRef.current)),
        highlights: [
          { label: 'Jalur Selesai', value: `${completedRounds} / ${MAX_ROUNDS}` },
          { label: 'Langkah Benar', value: `${finalCorrect}` },
        ],
      });
    },
    [difficulty, onFinish]
  );

  const handleCellClick = (idx: number) => {
    if (phase !== 'STEP' || finishedRef.current) return;
    const expectedIdx = path[stepIndex];

    const nextTotal = totalSteps + 1;
    setTotalSteps(nextTotal);

    if (idx === expectedIdx) {
      soundFX.playCorrect(stepIndex);
      const nextCorrect = correctSteps + 1;
      const nextScore = score + 50 + round * 10;
      setCorrectSteps(nextCorrect);
      setScore(nextScore);

      if (stepIndex + 1 === path.length) {
        const bonusScore = nextScore + 150;
        setScore(bonusScore);
        if (round >= MAX_ROUNDS) {
          finishGame(bonusScore, nextCorrect, nextTotal, MAX_ROUNDS);
        } else {
          setPhase('TRANSITION');
          window.setTimeout(() => {
            setRound((r) => r + 1);
            setPath(buildSteppedPath(gridSize));
            setStepIndex(1);
            setWrongIdx(null);
            setPhase('MEMORIZE');
          }, 420);
        }
      } else {
        setStepIndex((s) => s + 1);
      }
    } else {
      soundFX.playError();
      setWrongIdx(idx);
      window.setTimeout(() => setWrongIdx((c) => (c === idx ? null : c)), 250);
      const nextLives = lives - 1;
      setLives(nextLives);
      if (nextLives <= 0) {
        finishGame(score, correctSteps, nextTotal, round - 1);
      }
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {phase === 'MEMORIZE'
            ? 'Hafalkan jalur blok dari bawah ke atas!'
            : phase === 'STEP'
              ? 'Klik blok langkah demi langkah mengikuti jalur tadi!'
              : 'Menyiapkan jalur baru...'}
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div
        className="grid gap-2 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
          maxWidth: gridSize === 6 ? '440px' : '380px',
        }}
      >
        {Array.from({ length: gridSize * gridSize }, (_, idx) => {
          const pathPos = path.indexOf(idx);
          const isStart = pathPos === 0;
          const isMemorizePath = phase === 'MEMORIZE' && pathPos !== -1;
          const isWalked = phase !== 'MEMORIZE' && pathPos !== -1 && pathPos < stepIndex;
          const isWrong = wrongIdx === idx;

          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'STEP' || isWalked}
              onClick={() => handleCellClick(idx)}
              aria-label={`Blok ${idx + 1}`}
              className={`aspect-square min-h-[44px] rounded-xl border-2 transition-all flex items-center justify-center font-mono-num text-xs font-bold cursor-pointer ${
                isMemorizePath || isWalked
                  ? 'bg-[#B4CFFE] border-[#8FB3FA] text-[#233554] dark:bg-[#5372B8] dark:border-[#3D5896] dark:text-white'
                  : isWrong
                    ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 animate-gentle-shake'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-[#8FB3FA]'
              }`}
            >
              {isStart ? 'M' : pathPos === path.length - 1 && phase === 'MEMORIZE' ? 'F' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
