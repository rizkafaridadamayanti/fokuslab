import { useCallback, useEffect, useRef, useState } from 'react';
import { Sigma } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface NumberSeriesGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface Series {
  sequence: number[];
  answer: number;
  options: number[];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeOptions(answer: number): number[] {
  const set = new Set<number>([answer]);
  const spread = Math.max(3, Math.round(answer * 0.18));
  while (set.size < 4) {
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? 1 : -1);
    const candidate = answer + delta;
    if (candidate >= 0) set.add(candidate);
  }
  return shuffle(Array.from(set));
}

function generateSeries(difficulty: DifficultyLevel): Series {
  let sequence: number[] = [];
  let answer = 0;

  if (difficulty === 'santai') {
    const start = randInt(1, 20);
    const step = randInt(2, 7);
    sequence = [start, start + step, start + 2 * step, start + 3 * step];
    answer = start + 4 * step;
  } else if (difficulty === 'fokus') {
    const mode = Math.floor(Math.random() * 3);
    if (mode === 0) {
      const start = randInt(2, 20);
      const step = randInt(3, 9);
      sequence = [start, start + step, start + 2 * step, start + 3 * step];
      answer = start + 4 * step;
    } else if (mode === 1) {
      const start = randInt(1, 6);
      const factor = Math.random() < 0.5 ? 2 : 3;
      sequence = [start, start * factor, start * factor ** 2, start * factor ** 3];
      answer = start * factor ** 4;
    } else {
      const start = randInt(15, 40);
      const a = randInt(3, 9);
      const b = randInt(2, 6);
      sequence = [start, start + a, start + a - b, start + a - b + a];
      answer = start + 2 * a - 2 * b;
    }
  } else {
    const mode = Math.floor(Math.random() * 4);
    if (mode === 0) {
      const a = randInt(1, 6);
      const b = randInt(2, 7);
      sequence = [a, b, a + b, a + 2 * b];
      answer = 2 * a + 3 * b;
    } else if (mode === 1) {
      const add = Math.random() < 0.5 ? 1 : -1;
      const start = add === -1 ? randInt(2, 6) : randInt(1, 5);
      sequence = [start];
      for (let i = 0; i < 3; i += 1) {
        sequence.push(sequence[sequence.length - 1] * 2 + add);
      }
      answer = sequence[sequence.length - 1] * 2 + add;
    } else if (mode === 2) {
      const offset = randInt(0, 5);
      const base = randInt(1, 4);
      sequence = [0, 1, 2, 3].map((n) => (base + n) ** 2 + offset);
      answer = (base + 4) ** 2 + offset;
    } else {
      const start = randInt(2, 10);
      let step = randInt(2, 4);
      sequence = [start];
      for (let i = 0; i < 3; i += 1) {
        sequence.push(sequence[sequence.length - 1] + step);
        step += 2;
      }
      answer = sequence[sequence.length - 1] + step;
    }
  }

  return { sequence, answer, options: makeOptions(answer) };
}

export function NumberSeriesGame({ difficulty, onHudChange, onFinish }: NumberSeriesGameProps) {
  const TOTAL_SECONDS = 45;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [series, setSeries] = useState<Series>(() => generateSeries(difficulty));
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
      gameId: 'polaangka',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Deret Terjawab', value: `${s.correct}` },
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
    (chosen: number) => {
      if (finishedRef.current) return;

      if (chosen === series.answer) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(nextCombo);
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setCorrectCount((prev) => prev + 1);
        setScore((prev) => prev + 110 + Math.min(nextCombo, 10) * 20);
        setFeedback('correct');
      } else {
        soundFX.playError();
        setCombo(0);
        setWrongCount((prev) => prev + 1);
        setScore((prev) => Math.max(0, prev - 35));
        setFeedback('wrong');
      }

      window.setTimeout(() => setFeedback(null), 160);
      setSeries(generateSeries(difficulty));
    },
    [series.answer, combo, difficulty]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < series.options.length) {
        handleAnswer(series.options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [series.options, handleAnswer]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <Sigma className="w-4 h-4 shrink-0" />
          <span>
            Pilih <strong className="text-slate-900 dark:text-white">angka berikutnya</strong> dari deret.
          </span>
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
          Tombol cepat: 1-4
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-teal-600 dark:bg-teal-500 transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-2xl border py-10 px-5 text-center mb-6 transition-colors duration-150 ${
          feedback === 'correct'
            ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
            : feedback === 'wrong'
              ? 'border-rose-400 bg-rose-50/40 dark:bg-rose-950/20 animate-gentle-shake'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 font-mono-num text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          {series.sequence.map((value, idx) => (
            <span key={`${value}-${idx}`} className="inline-flex items-center gap-2">
              <span>{value}</span>
              <span className="text-slate-400 dark:text-slate-500">,</span>
            </span>
          ))}
          <span className="inline-flex items-center justify-center min-w-[3rem] h-12 px-3 rounded-xl bg-[#2B7BF6] text-white">
            ?
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        {series.options.map((option, idx) => (
          <button
            key={`${option}-${idx}`}
            type="button"
            onClick={() => handleAnswer(option)}
            className="min-h-[58px] px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-teal-600 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 font-mono-num text-xl font-bold text-slate-900 dark:text-white transition-all active:border-b active:translate-y-[2px] flex items-center justify-center gap-3 cursor-pointer"
          >
            <span className="text-xs text-slate-400 font-normal">{idx + 1}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
