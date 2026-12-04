import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface MirrorPatternGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

function generatePattern(rows: number, halfCols: number, count: number): number[] {
  const total = rows * halfCols;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

function mirrorIndex(idx: number, halfCols: number): number {
  const r = Math.floor(idx / halfCols);
  const c = idx % halfCols;
  return r * halfCols + (halfCols - 1 - c);
}

export function MirrorPatternGame({ difficulty, onHudChange, onFinish }: MirrorPatternGameProps) {
  const TOTAL_SECONDS = 50;
  const rows = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 4 : 5;
  const halfCols = difficulty === 'santai' ? 2 : 3;
  const baseCount = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [stage, setStage] = useState(1);
  const [leftActive, setLeftActive] = useState<number[]>(() =>
    generatePattern(rows, halfCols, baseCount)
  );
  const [rightPicked, setRightPicked] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, hits: 0, mistakes: 0, stage: 1 });

  useEffect(() => {
    statsRef.current = { score, hits, mistakes, stage };
  }, [score, hits, mistakes, stage]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 || finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const total = s.hits + s.mistakes;
    const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'mirror',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Pola Selesai', value: `${s.stage - 1}` },
        { label: 'Kotak Tepat', value: `${s.hits}` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Pola', value: `#${stage}` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, stage, timeLeft, difficulty, onHudChange]);

  const expectedRight = new Set(leftActive.map((idx) => mirrorIndex(idx, halfCols)));

  const handleRightTap = useCallback(
    (idx: number) => {
      if (finishedRef.current || rightPicked.includes(idx)) return;
      if (expectedRight.has(idx)) {
        const nextPicked = [...rightPicked, idx];
        soundFX.playCorrect(Math.min(nextPicked.length, 10));
        setRightPicked(nextPicked);
        setHits((h) => h + 1);
        setScore((s) => s + 65);

        if (nextPicked.length === expectedRight.size) {
          const nextStage = stage + 1;
          const nextCount = Math.min(rows * halfCols - 2, baseCount + Math.floor(nextStage / 2));
          setScore((s) => s + 120);
          setStage(nextStage);
          window.setTimeout(() => {
            setRightPicked([]);
            setLeftActive(generatePattern(rows, halfCols, nextCount));
          }, 220);
        }
      } else {
        soundFX.playError();
        setMistakes((m) => m + 1);
        setScore((s) => Math.max(0, s - 45));
      }
    },
    [rightPicked, expectedRight, stage, rows, halfCols, baseCount]
  );

  const totalSlots = rows * halfCols;
  const leftSet = new Set(leftActive);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Ketuk kotak di papan <strong>KANAN</strong> agar menjadi cerminan simetris papan kiri!
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#6F68CE] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div className="flex items-center justify-center gap-4 sm:gap-6">
        {/* Left Reference Grid */}
        <div
          className={`grid gap-2 p-3 rounded-2xl bg-[#F2EFFD] dark:bg-[#292644] border border-[#D4CBF9] dark:border-slate-700 ${
            halfCols === 2 ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          {Array.from({ length: totalSlots }, (_, idx) => (
            <div
              key={idx}
              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 transition-colors ${
                leftSet.has(idx)
                  ? 'bg-[#6F68CE] border-[#5952B8]'
                  : 'bg-white/80 dark:bg-slate-800/60 border-white dark:border-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Center Mirror Axis */}
        <div className="h-44 w-0.5 bg-dashed border-l-2 border-dashed border-[#6F68CE]/60" />

        {/* Right Interactive Mirror Grid */}
        <div
          className={`grid gap-2 p-3 rounded-2xl bg-[#F2EFFD] dark:bg-[#292644] border border-[#D4CBF9] dark:border-slate-700 ${
            halfCols === 2 ? 'grid-cols-2' : 'grid-cols-3'
          }`}
        >
          {Array.from({ length: totalSlots }, (_, idx) => {
            const done = rightPicked.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleRightTap(idx)}
                aria-label={`Kotak cermin ${idx + 1}`}
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                  done
                    ? 'bg-[#48967D] border-[#357A64]'
                    : 'bg-white dark:bg-slate-800 border-[#D4CBF9] dark:border-slate-600 hover:border-[#6F68CE]'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
