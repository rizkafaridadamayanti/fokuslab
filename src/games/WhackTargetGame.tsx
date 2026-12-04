import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Target } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface WhackTargetGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface ActiveTarget {
  id: number;
  slot: number;
  kind: 'good' | 'decoy';
}

export function WhackTargetGame({ difficulty, onHudChange, onFinish }: WhackTargetGameProps) {
  const TOTAL_SECONDS = 35;
  const gridSize = difficulty === 'ekstrem' ? 4 : 3;
  const totalSlots = gridSize * gridSize;
  const spawnIntervalMs = difficulty === 'santai' ? 880 : difficulty === 'fokus' ? 680 : 520;
  const stayDurationMs = difficulty === 'santai' ? 1450 : difficulty === 'fokus' ? 1100 : 850;
  const decoyChance = difficulty === 'santai' ? 0.15 : difficulty === 'fokus' ? 0.28 : 0.35;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [targets, setTargets] = useState<ActiveTarget[]>([]);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);

  const nextIdRef = useRef(1);
  const statsRef = useRef({ score: 0, hits: 0, mistakes: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, hits, mistakes };
  }, [score, hits, mistakes]);

  useEffect(() => {
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(countdown);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 || finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const total = s.hits + s.mistakes;
    const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'whack',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Target Kena', value: `${s.hits}` },
        { label: 'Salah Klik', value: `${s.mistakes}` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  useEffect(() => {
    const spawner = window.setInterval(() => {
      if (finishedRef.current) return;
      const targetId = nextIdRef.current++;

      setTargets((prev) => {
        const occupied = new Set(prev.map((t) => t.slot));
        const freeSlots = Array.from({ length: totalSlots }, (_, i) => i).filter((i) => !occupied.has(i));
        if (freeSlots.length === 0) return prev;
        const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)];
        const kind: 'good' | 'decoy' = Math.random() < decoyChance ? 'decoy' : 'good';
        return [...prev, { id: targetId, slot, kind }];
      });

      window.setTimeout(() => {
        setTargets((prev) => prev.filter((t) => t.id !== targetId));
      }, stayDurationMs);
    }, spawnIntervalMs);

    return () => window.clearInterval(spawner);
  }, [totalSlots, decoyChance, spawnIntervalMs, stayDurationMs]);

  const totalClicks = hits + mistakes;
  const accuracy = totalClicks > 0 ? Math.round((hits / totalClicks) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, combo, timeLeft, difficulty, onHudChange]);

  const handleSlotClick = useCallback(
    (slotIdx: number) => {
      if (finishedRef.current) return;
      const found = targets.find((t) => t.slot === slotIdx);
      if (!found) return;

      setTargets((prev) => prev.filter((t) => t.id !== found.id));

      if (found.kind === 'good') {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo, 10));
        setCombo(nextCombo);
        setHits((h) => h + 1);
        setScore((s) => s + 90 + Math.min(nextCombo, 8) * 15);
      } else {
        soundFX.playError();
        setCombo(0);
        setMistakes((m) => m + 1);
        setScore((s) => Math.max(0, s - 70));
      }
    },
    [targets, combo]
  );

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Klik cepat blok <strong className="text-emerald-600 dark:text-emerald-400">Hijau</strong>, hindari blok <strong className="text-rose-600 dark:text-rose-400">Merah</strong>!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-[#8FB3FA] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`grid gap-3 mx-auto ${gridSize === 4 ? 'grid-cols-4 max-w-md' : 'grid-cols-3 max-w-sm'}`}
      >
        {Array.from({ length: totalSlots }, (_, idx) => {
          const item = targets.find((t) => t.slot === idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSlotClick(idx)}
              aria-label={item ? (item.kind === 'good' ? 'Target hijau' : 'Jebakan merah') : 'Lubang kosong'}
              className={`aspect-square rounded-2xl border-2 transition-all flex flex-col items-center justify-center cursor-pointer select-none ${
                item?.kind === 'good'
                  ? 'bg-[#A7E3CE] border-[#74C4AA] border-b-4 text-[#1E4A3B] active:translate-y-0.5'
                  : item?.kind === 'decoy'
                    ? 'bg-[#F8C2C8] border-[#E3949D] border-b-4 text-[#6B232D] active:translate-y-0.5'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-transparent cursor-default'
              }`}
            >
              {item?.kind === 'good' && <Target className="w-7 h-7" />}
              {item?.kind === 'decoy' && <AlertTriangle className="w-7 h-7" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
