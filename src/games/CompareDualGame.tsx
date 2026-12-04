import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface CompareDualGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface DualPair {
  rule: 'max' | 'min';
  leftText: string;
  rightText: string;
  winner: 'left' | 'right';
}

function makeExpr(difficulty: DifficultyLevel): { text: string; value: number } {
  if (difficulty === 'santai') {
    const a = 5 + Math.floor(Math.random() * 25);
    const b = 2 + Math.floor(Math.random() * 14);
    const add = Math.random() < 0.6;
    return add ? { text: `${a} + ${b}`, value: a + b } : { text: `${a + b} - ${b}`, value: a };
  }
  if (difficulty === 'fokus') {
    const a = 4 + Math.floor(Math.random() * 11);
    const b = 3 + Math.floor(Math.random() * 9);
    if (Math.random() < 0.5) {
      return { text: `${a} × ${b}`, value: a * b };
    }
    const c = 15 + Math.floor(Math.random() * 45);
    const d = 7 + Math.floor(Math.random() * 20);
    return { text: `${c} + ${d}`, value: c + d };
  }
  const a = 5 + Math.floor(Math.random() * 12);
  const b = 4 + Math.floor(Math.random() * 9);
  const offset = Math.floor(Math.random() * 9) - 4;
  return offset >= 0
    ? { text: `${a} × ${b} + ${offset}`, value: a * b + offset }
    : { text: `${a} × ${b} - ${Math.abs(offset)}`, value: a * b + offset };
}

function buildPair(difficulty: DifficultyLevel): DualPair {
  let left = makeExpr(difficulty);
  let right = makeExpr(difficulty);
  let guard = 0;
  while (left.value === right.value && guard < 12) {
    right = makeExpr(difficulty);
    guard++;
  }
  if (left.value === right.value) {
    right = { text: `${right.text} + 1`, value: right.value + 1 };
  }
  const rule: 'max' | 'min' = difficulty === 'ekstrem' && Math.random() < 0.4 ? 'min' : 'max';
  const winner =
    rule === 'max'
      ? left.value > right.value
        ? 'left'
        : 'right'
      : left.value < right.value
        ? 'left'
        : 'right';
  return {
    rule,
    leftText: left.text,
    rightText: right.text,
    winner,
  };
}

export function CompareDualGame({ difficulty, onHudChange, onFinish }: CompareDualGameProps) {
  const TOTAL_SECONDS = 40;
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [pair, setPair] = useState<DualPair>(() => buildPair(difficulty));
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shake, setShake] = useState(false);

  const statsRef = useRef({ score: 0, correct: 0, wrong: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, correct, wrong };
  }, [score, correct, wrong]);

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
    const total = s.correct + s.wrong;
    const accuracy = total > 0 ? Math.round((s.correct / total) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'compare',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Banding Benar', value: `${s.correct}` },
        { label: 'Salah Pilih', value: `${s.wrong}` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const total = correct + wrong;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, combo, timeLeft, difficulty, onHudChange]);

  const handlePick = useCallback(
    (side: 'left' | 'right') => {
      if (finishedRef.current) return;
      if (side === pair.winner) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo, 10));
        setCombo(nextCombo);
        setCorrect((c) => c + 1);
        setScore((s) => s + 95 + Math.min(nextCombo, 8) * 14);
      } else {
        soundFX.playError();
        setCombo(0);
        setWrong((w) => w + 1);
        setScore((s) => Math.max(0, s - 55));
        setShake(true);
        window.setTimeout(() => setShake(false), 180);
      }
      setPair(buildPair(difficulty));
    },
    [pair, combo, difficulty]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePick('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePick('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handlePick]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Klik sisi dengan hasil{' '}
          <strong className={pair.rule === 'max' ? 'text-[#D45B43]' : 'text-[#4F74C4]'}>
            {pair.rule === 'max' ? 'LEBIH BESAR' : 'LEBIH KECIL'}
          </strong>
          !
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#D45B43] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div className={`grid grid-cols-2 gap-4 ${shake ? 'animate-gentle-shake' : ''}`}>
        <button
          type="button"
          onClick={() => handlePick('left')}
          className="py-12 px-4 rounded-3xl bg-[#FDF1EB] dark:bg-[#382628] border-2 border-[#F5CEC0] border-b-4 dark:border-slate-700 hover:border-[#D45B43] font-mono-num text-2xl sm:text-3xl font-bold text-[#2B2A33] dark:text-white transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer"
        >
          {pair.leftText}
        </button>

        <button
          type="button"
          onClick={() => handlePick('right')}
          className="py-12 px-4 rounded-3xl bg-[#EDF3FE] dark:bg-[#232D47] border-2 border-[#C8D9FB] border-b-4 dark:border-slate-700 hover:border-[#5A7FD1] font-mono-num text-2xl sm:text-3xl font-bold text-[#2B2A33] dark:text-white transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer"
        >
          {pair.rightText}
        </button>
      </div>
    </div>
  );
}
