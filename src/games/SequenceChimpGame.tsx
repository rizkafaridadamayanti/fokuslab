import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface SequenceChimpGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface BoardTile {
  slot: number;
  num: number | null;
}

function buildRound(count: number, totalSlots: number): BoardTile[] {
  const indices = Array.from({ length: totalSlots }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const numMap = new Map<number, number>();
  for (let n = 1; n <= count; n++) {
    numMap.set(indices[n - 1], n);
  }
  return Array.from({ length: totalSlots }, (_, slot) => ({
    slot,
    num: numMap.get(slot) ?? null,
  }));
}

export function SequenceChimpGame({ difficulty, onHudChange, onFinish }: SequenceChimpGameProps) {
  const TOTAL_SECONDS = 55;
  const startCount = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const totalSlots = difficulty === 'santai' ? 16 : 20;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [tileCount, setTileCount] = useState(startCount);
  const [board, setBoard] = useState<BoardTile[]>(() => buildRound(startCount, totalSlots));
  const [nextExpected, setNextExpected] = useState(1);
  const [hidden, setHidden] = useState(false);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [stagesCleared, setStagesCleared] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, stagesCleared: 0, mistakes: 0, tileCount: startCount });

  useEffect(() => {
    statsRef.current = { score, stagesCleared, mistakes, tileCount };
  }, [score, stagesCleared, mistakes, tileCount]);

  const finishNow = useCallback(
    (elapsedSec: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const s = statsRef.current;
      const totalActions = s.stagesCleared * 4 + s.mistakes;
      const accuracy =
        totalActions > 0 ? Math.max(0, Math.round(((totalActions - s.mistakes) / totalActions) * 100)) : 100;
      soundFX.playComplete();
      onFinish({
        gameId: 'sequence',
        difficulty,
        score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
        accuracy,
        durationMs: Math.max(1000, elapsedSec * 1000),
        highlights: [
          { label: 'Ronde Selesai', value: `${s.stagesCleared}` },
          { label: 'Panjang Maks', value: `${s.tileCount} angka` },
        ],
      });
    },
    [difficulty, onFinish]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishNow(TOTAL_SECONDS);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finishNow]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Nyawa', value: `${'♥'.repeat(lives)}${'♡'.repeat(Math.max(0, 3 - lives))}` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, lives, timeLeft, difficulty, onHudChange]);

  const handleTileClick = (tile: BoardTile) => {
    if (finishedRef.current || tile.num === null || tile.num < nextExpected) return;

    if (tile.num === nextExpected) {
      soundFX.playCorrect(Math.min(nextExpected + 1, 10));
      if (nextExpected === 1) {
        setHidden(true);
      }

      if (nextExpected === tileCount) {
        const nextCount = Math.min(10, tileCount + 1);
        setScore((s) => s + 160 + tileCount * 35);
        setStagesCleared((c) => c + 1);
        setTileCount(nextCount);
        setNextExpected(1);
        setHidden(false);
        setBoard(buildRound(nextCount, totalSlots));
      } else {
        setScore((s) => s + 35);
        setNextExpected((n) => n + 1);
      }
    } else {
      soundFX.playError();
      setMistakes((m) => m + 1);
      const remainingLives = lives - 1;
      setLives(remainingLives);
      if (remainingLives <= 0) {
        finishNow(TOTAL_SECONDS - timeLeft);
        return;
      }
      setNextExpected(1);
      setHidden(false);
      setBoard(buildRound(tileCount, totalSlots));
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {!hidden ? (
            <>Klik angka <strong>1</strong> — sisanya langsung tertutup!</>
          ) : (
            <>Lanjutkan ke angka <strong className="text-[#6A63C9] dark:text-[#B4AEFA]">{nextExpected}</strong> dari ingatan!</>
          )}
        </span>
        <span className="font-mono-num text-xs text-slate-500">Target: {tileCount} angka</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-[#6F68CE] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div className={`grid gap-2.5 mx-auto ${totalSlots === 16 ? 'grid-cols-4 max-w-sm' : 'grid-cols-5 max-w-md'}`}>
        {board.map((tile) => {
          const isDone = tile.num !== null && tile.num < nextExpected;
          const hasNum = tile.num !== null && !isDone;
          const showNum = hasNum && !hidden;

          return (
            <button
              key={tile.slot}
              type="button"
              disabled={!hasNum}
              onClick={() => handleTileClick(tile)}
              className={`aspect-square rounded-2xl border-2 font-display text-2xl font-bold transition-all flex items-center justify-center select-none ${
                showNum
                  ? 'bg-white dark:bg-slate-800 border-[#D4CBF9] border-b-4 dark:border-slate-600 text-[#352F66] dark:text-white hover:border-[#6F68CE] cursor-pointer active:translate-y-0.5'
                  : hasNum && hidden
                    ? 'bg-[#EAE5FC] dark:bg-[#2F2B4D] border-[#6F68CE] border-b-4 text-transparent hover:bg-[#DFD7FA] cursor-pointer active:translate-y-0.5'
                    : 'bg-slate-100/50 dark:bg-slate-800/40 border-transparent text-transparent cursor-default'
              }`}
            >
              {showNum ? tile.num : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
