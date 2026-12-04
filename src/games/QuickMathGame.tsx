import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface QuickMathGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface MathProblem {
  prompt: string;
  answer: number;
  options: number[];
}

function makeOptions(answer: number): number[] {
  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const delta = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1);
    const candidate = answer + delta;
    if (candidate >= 0) {
      set.add(candidate);
    }
  }
  const arr = Array.from(set);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateProblem(difficulty: DifficultyLevel): MathProblem {
  if (difficulty === 'santai') {
    const isAdd = Math.random() < 0.55;
    const a = Math.floor(Math.random() * 35) + 12;
    const b = Math.floor(Math.random() * 25) + 5;
    const answer = isAdd ? a + b : Math.max(a, b) - Math.min(a, b);
    const prompt = isAdd ? `${a} + ${b} = ?` : `${Math.max(a, b)} − ${Math.min(a, b)} = ?`;
    return { prompt, answer, options: makeOptions(answer) };
  }

  if (difficulty === 'fokus') {
    const mode = Math.random();
    if (mode < 0.45) {
      const a = Math.floor(Math.random() * 11) + 4;
      const b = Math.floor(Math.random() * 9) + 3;
      const answer = a * b;
      return { prompt: `${a} × ${b} = ?`, answer, options: makeOptions(answer) };
    }
    if (mode < 0.75) {
      const b = Math.floor(Math.random() * 9) + 3;
      const answer = Math.floor(Math.random() * 12) + 4;
      const a = b * answer;
      return { prompt: `${a} ÷ ${b} = ?`, answer, options: makeOptions(answer) };
    }
    const a = Math.floor(Math.random() * 7) + 3;
    const b = Math.floor(Math.random() * 7) + 3;
    const c = Math.floor(Math.random() * 15) + 4;
    const answer = a * b + c;
    return { prompt: `(${a} × ${b}) + ${c} = ?`, answer, options: makeOptions(answer) };
  }

  // Ekstrem: missing operands & rapid multi-step
  const mode = Math.random();
  if (mode < 0.5) {
    const factor = Math.floor(Math.random() * 11) + 4;
    const missing = Math.floor(Math.random() * 11) + 4;
    const product = factor * missing;
    return { prompt: `? × ${factor} = ${product}`, answer: missing, options: makeOptions(missing) };
  }
  const start = Math.floor(Math.random() * 45) + 18;
  const missing = Math.floor(Math.random() * 38) + 11;
  const total = start + missing;
  return { prompt: `${start} + ? = ${total}`, answer: missing, options: makeOptions(missing) };
}

export function QuickMathGame({ difficulty, onHudChange, onFinish }: QuickMathGameProps) {
  const TOTAL_SECONDS = 45;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [problem, setProblem] = useState<MathProblem>(() => generateProblem(difficulty));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [solved, setSolved] = useState(0);
  const [attempted, setAttempted] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const statsRef = useRef({ score: 0, solved: 0, attempted: 0, maxCombo: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, solved, attempted, maxCombo };
  }, [score, solved, attempted, maxCombo]);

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
    const accuracy = s.attempted > 0 ? Math.round((s.solved / s.attempted) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'math',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Soal Terjawab', value: `${s.solved}` },
        { label: 'Kombo Terbaik', value: `${s.maxCombo}×` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const accuracy = attempted > 0 ? Math.round((solved / attempted) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [score, combo, timeLeft, accuracy, difficulty, onHudChange]);

  const handleAnswer = useCallback(
    (chosen: number) => {
      if (finishedRef.current) return;
      setAttempted((prev) => prev + 1);

      if (chosen === problem.answer) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(nextCombo);
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setSolved((prev) => prev + 1);
        setScore((prev) => prev + 100 + Math.min(nextCombo, 10) * 20);
        setFeedback('correct');
      } else {
        soundFX.playError();
        setCombo(0);
        setScore((prev) => Math.max(0, prev - 30));
        setFeedback('wrong');
      }

      window.setTimeout(() => setFeedback(null), 150);
      setProblem(generateProblem(difficulty));
    },
    [problem, combo, difficulty]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < problem.options.length) {
        handleAnswer(problem.options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [problem, handleAnswer]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Pilih hasil yang tepat secepat mungkin.
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
          Tombol cepat: 1–4
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-teal-600 dark:bg-teal-500 transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-2xl border py-12 px-6 text-center mb-7 transition-colors duration-150 ${
          feedback === 'correct'
            ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
            : feedback === 'wrong'
              ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20 animate-gentle-shake'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50'
        }`}
      >
        <div className="font-mono-num text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
          {problem.prompt}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        {problem.options.map((opt, idx) => (
          <button
            key={`${opt}-${idx}`}
            type="button"
            onClick={() => handleAnswer(opt)}
            className="min-h-[58px] px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-teal-600 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 font-mono-num text-xl font-bold text-slate-900 dark:text-white transition-all active:border-b active:translate-y-[2px] flex items-center justify-center gap-3 cursor-pointer"
          >
            <span className="text-xs text-slate-400 font-normal">{idx + 1}</span>
            <span>{opt}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
