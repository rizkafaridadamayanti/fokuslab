import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface TrueFalseGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface Question {
  text: string;
  isTrue: boolean;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateQuestion(difficulty: DifficultyLevel): Question {
  let left = '';
  let actual = 0;

  if (difficulty === 'santai') {
    let a = randInt(5, 40);
    let b = randInt(1, 25);
    if (Math.random() < 0.5) {
      actual = a + b;
      left = `${a} + ${b}`;
    } else {
      if (a < b) [a, b] = [b, a];
      actual = a - b;
      left = `${a} - ${b}`;
    }
  } else if (difficulty === 'fokus') {
    const mode = Math.floor(Math.random() * 3);
    if (mode === 0) {
      const a = randInt(10, 50);
      const b = randInt(5, 30);
      actual = a + b;
      left = `${a} + ${b}`;
    } else if (mode === 1) {
      let a = randInt(20, 80);
      let b = randInt(2, 20);
      if (a < b) [a, b] = [b, a];
      actual = a - b;
      left = `${a} - ${b}`;
    } else {
      const a = randInt(4, 15);
      const b = randInt(3, 12);
      actual = a * b;
      left = `${a} x ${b}`;
    }
  } else {
    const mode = Math.floor(Math.random() * 4);
    if (mode === 0) {
      const a = randInt(30, 90);
      const b = randInt(10, 40);
      actual = a + b;
      left = `${a} + ${b}`;
    } else if (mode === 1) {
      let a = randInt(40, 99);
      let b = randInt(10, 40);
      if (a < b) [a, b] = [b, a];
      actual = a - b;
      left = `${a} - ${b}`;
    } else if (mode === 2) {
      const a = randInt(6, 19);
      const b = randInt(4, 15);
      actual = a * b;
      left = `${a} x ${b}`;
    } else {
      const a = randInt(3, 9);
      const b = randInt(2, 7);
      const c = randInt(1, 12);
      actual = a * b + c;
      left = `${a} x ${b} + ${c}`;
    }
  }

  const isTrue = Math.random() < 0.5;
  let claim = actual;
  if (!isTrue) {
    const offset = randInt(1, 9) * (Math.random() < 0.5 ? 1 : -1);
    claim = actual + offset;
  }

  return { text: `${left} = ${claim}`, isTrue };
}

export function TrueFalseGame({ difficulty, onHudChange, onFinish }: TrueFalseGameProps) {
  const TOTAL_SECONDS = 40;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [question, setQuestion] = useState<Question>(() => generateQuestion(difficulty));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const statsRef = useRef({ score: 0, correct: 0, wrong: 0, maxCombo: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, correct: correctCount, wrong: wrongCount, maxCombo };
  }, [score, correctCount, wrongCount, maxCombo]);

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
    const attempted = s.correct + s.wrong;
    const accuracy = attempted > 0 ? Math.round((s.correct / attempted) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'truesalah',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Jawaban Benar', value: `${s.correct}` },
        { label: 'Kombo Terbaik', value: `${s.maxCombo}x` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const attempted = correctCount + wrongCount;
  const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}x` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [score, combo, timeLeft, accuracy, difficulty, onHudChange]);

  const handleAnswer = useCallback(
    (saysTrue: boolean) => {
      if (finishedRef.current) return;

      if (saysTrue === question.isTrue) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(nextCombo);
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setCorrectCount((prev) => prev + 1);
        setScore((prev) => prev + 100 + Math.min(nextCombo, 10) * 20);
        setFeedback('correct');
      } else {
        soundFX.playError();
        setCombo(0);
        setWrongCount((prev) => prev + 1);
        setScore((prev) => Math.max(0, prev - 30));
        setFeedback('wrong');
      }

      window.setTimeout(() => setFeedback(null), 160);
      setQuestion(generateQuestion(difficulty));
    },
    [question, combo, difficulty]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'b') {
        e.preventDefault();
        handleAnswer(true);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleAnswer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAnswer]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Nilai pernyataan ini <strong className="text-slate-900 dark:text-white">Benar atau Salah</strong>.
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
          Tombol: B / S
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-sky-600 dark:bg-sky-500 transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-2xl border py-14 px-6 text-center mb-6 transition-colors duration-150 ${
          feedback === 'correct'
            ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
            : feedback === 'wrong'
              ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20 animate-gentle-shake'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50'
        }`}
      >
        <div className="font-mono-num text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
          {question.text}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => handleAnswer(true)}
          className="min-h-[64px] px-5 py-3 rounded-xl border border-emerald-300 dark:border-emerald-700 border-b-[4px] border-b-emerald-400 dark:border-b-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-display text-lg font-bold transition-all active:border-b active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Check className="w-5 h-5" />
          <span>BENAR</span>
        </button>
        <button
          type="button"
          onClick={() => handleAnswer(false)}
          className="min-h-[64px] px-5 py-3 rounded-xl border border-rose-300 dark:border-rose-700 border-b-[4px] border-b-rose-400 dark:border-b-rose-800 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-display text-lg font-bold transition-all active:border-b active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer"
        >
          <X className="w-5 h-5" />
          <span>SALAH</span>
        </button>
      </div>
    </div>
  );
}
