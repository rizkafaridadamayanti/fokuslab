import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface AnomalyScanGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface BoardSpec {
  gridSize: number;
  anomalyIndex: number;
  variant: number;
  baseRotation: number;
  anomalyRotation: number;
  subtleMissingPart: boolean;
}

function generateBoard(difficulty: DifficultyLevel): BoardSpec {
  const gridSize = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const total = gridSize * gridSize;
  const anomalyIndex = Math.floor(Math.random() * total);
  const variant = Math.floor(Math.random() * 4);
  const baseRotation = [0, 90, 180, 270][Math.floor(Math.random() * 4)];

  let anomalyRotation = baseRotation;
  let subtleMissingPart = false;

  if (difficulty === 'santai') {
    anomalyRotation = (baseRotation + 180) % 360;
  } else if (difficulty === 'fokus') {
    anomalyRotation = (baseRotation + 90) % 360;
  } else {
    if (Math.random() < 0.5) {
      anomalyRotation = (baseRotation + 45) % 360;
    } else {
      subtleMissingPart = true;
    }
  }

  return {
    gridSize,
    anomalyIndex,
    variant,
    baseRotation,
    anomalyRotation,
    subtleMissingPart,
  };
}

function GlyphSvg({
  variant,
  rotation,
  isAnomaly,
  subtleMissingPart,
}: {
  variant: number;
  rotation: number;
  isAnomaly: boolean;
  subtleMissingPart: boolean;
}) {
  const hideExtra = isAnomaly && subtleMissingPart;

  return (
    <svg
      viewBox="0 0 40 40"
      className="w-7 h-7 sm:w-8 sm:h-8 text-slate-700 dark:text-slate-200 transition-transform"
      style={{ transform: `rotate(${rotation}deg)` }}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {variant === 0 && (
        <>
          <circle cx="20" cy="20" r="11" />
          {!hideExtra && <line x1="20" y1="9" x2="20" y2="20" />}
          <circle cx="20" cy="20" r="2.2" fill="currentColor" stroke="none" />
        </>
      )}
      {variant === 1 && (
        <>
          <rect x="10" y="10" width="20" height="20" rx="3" />
          {!hideExtra && <circle cx="15" cy="15" r="2" fill="currentColor" stroke="none" />}
        </>
      )}
      {variant === 2 && (
        <>
          <path d="M12 26 L20 12 L28 26" />
          {!hideExtra && <line x1="15" y1="22" x2="25" y2="22" />}
        </>
      )}
      {variant === 3 && (
        <>
          <line x1="10" y1="20" x2="30" y2="20" />
          <line x1="20" y1="10" x2="20" y2="30" />
          {!hideExtra && <circle cx="27" cy="13" r="2.3" fill="currentColor" stroke="none" />}
        </>
      )}
    </svg>
  );
}

export function AnomalyScanGame({ difficulty, onHudChange, onFinish }: AnomalyScanGameProps) {
  const TOTAL_SECONDS = 45;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [board, setBoard] = useState<BoardSpec>(() => generateBoard(difficulty));
  const [score, setScore] = useState(0);
  const [foundCount, setFoundCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  const statsRef = useRef({ score: 0, foundCount: 0, attempts: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, foundCount, attempts };
  }, [score, foundCount, attempts]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 || finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const accuracy = s.attempts > 0 ? Math.round((s.foundCount / s.attempts) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'anomaly',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Anomali Ditemukan', value: `${s.foundCount}` },
        { label: 'Ukuran Matriks', value: `${board.gridSize}×${board.gridSize}` },
      ],
    });
  }, [timeLeft, difficulty, board.gridSize, onFinish]);

  const accuracy = attempts > 0 ? Math.round((foundCount / attempts) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Ditemukan', value: `${foundCount}` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [foundCount, score, timeLeft, accuracy, difficulty, onHudChange]);

  const handleCellClick = useCallback(
    (idx: number) => {
      if (finishedRef.current) return;
      setAttempts((prev) => prev + 1);

      if (idx === board.anomalyIndex) {
        const nextFound = foundCount + 1;
        soundFX.playCorrect(Math.min(nextFound, 10));
        setFoundCount(nextFound);
        setScore((prev) => prev + 140);
        setWrongIdx(null);
        setBoard(generateBoard(difficulty));
      } else {
        soundFX.playError();
        setScore((prev) => Math.max(0, prev - 30));
        setWrongIdx(idx);
        window.setTimeout(() => setWrongIdx((c) => (c === idx ? null : c)), 220);
      }
    },
    [board.anomalyIndex, foundCount, difficulty]
  );

  const totalCells = board.gridSize * board.gridSize;

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Klik <strong className="text-slate-900 dark:text-white">satu bentuk</strong> yang arah atau detailnya berbeda dari yang lain.
        </span>
        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
          {board.gridSize}×{board.gridSize}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-sky-600 dark:bg-sky-500 transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className="grid gap-2.5 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
          maxWidth: board.gridSize === 6 ? '460px' : '400px',
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isAnomaly = idx === board.anomalyIndex;
          const isWrong = wrongIdx === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellClick(idx)}
              aria-label={`Pola ${idx + 1}`}
              className={`aspect-square min-h-[44px] rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                isWrong
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 animate-gentle-shake'
                  : 'border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 active:border-b active:translate-y-[2px]'
              }`}
            >
              <GlyphSvg
                variant={board.variant}
                rotation={isAnomaly ? board.anomalyRotation : board.baseRotation}
                isAnomaly={isAnomaly}
                subtleMissingPart={board.subtleMissingPart}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
