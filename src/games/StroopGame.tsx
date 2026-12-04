import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface StroopGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface ColorSpec {
  id: string;
  label: string;
  colorClass: string;
}

const COLOR_POOL: ColorSpec[] = [
  { id: 'merah', label: 'MERAH', colorClass: 'text-red-600 dark:text-red-400' },
  { id: 'biru', label: 'BIRU', colorClass: 'text-blue-600 dark:text-blue-400' },
  { id: 'hijau', label: 'HIJAU', colorClass: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'kuning', label: 'KUNING', colorClass: 'text-amber-600 dark:text-amber-400' },
  { id: 'ungu', label: 'UNGU', colorClass: 'text-violet-600 dark:text-violet-400' },
];

type StroopRule = 'INK' | 'WORD';

interface PromptCard {
  word: ColorSpec;
  ink: ColorSpec;
  rule: StroopRule;
}

function generateCard(difficulty: DifficultyLevel): PromptCard {
  const activePool = difficulty === 'ekstrem' ? COLOR_POOL : COLOR_POOL.slice(0, 4);
  const word = activePool[Math.floor(Math.random() * activePool.length)];
  const otherColors = activePool.filter((c) => c.id !== word.id);
  const ink =
    Math.random() < 0.85
      ? otherColors[Math.floor(Math.random() * otherColors.length)]
      : word;

  let rule: StroopRule = 'INK';
  if (difficulty === 'fokus') {
    rule = Math.random() < 0.65 ? 'INK' : 'WORD';
  } else if (difficulty === 'ekstrem') {
    rule = Math.random() < 0.5 ? 'INK' : 'WORD';
  }

  return { word, ink, rule };
}

export function StroopGame({ difficulty, onHudChange, onFinish }: StroopGameProps) {
  const TOTAL_SECONDS = 45;
  const activePool = difficulty === 'ekstrem' ? COLOR_POOL : COLOR_POOL.slice(0, 4);

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [card, setCard] = useState<PromptCard>(() => generateCard(difficulty));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const statsRef = useRef({ score: 0, correctCount: 0, totalAnswered: 0, maxCombo: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, correctCount, totalAnswered, maxCombo };
  }, [score, correctCount, totalAnswered, maxCombo]);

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
    const accuracy = s.totalAnswered > 0 ? Math.round((s.correctCount / s.totalAnswered) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'stroop',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Jawaban Benar', value: `${s.correctCount}` },
        { label: 'Kombo Tertinggi', value: `${s.maxCombo}×` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor Sementara', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [score, combo, timeLeft, accuracy, difficulty, onHudChange]);

  const handleChoice = useCallback(
    (chosenId: string) => {
      if (finishedRef.current) return;
      const expectedId = card.rule === 'INK' ? card.ink.id : card.word.id;
      const isRight = chosenId === expectedId;

      setTotalAnswered((prev) => prev + 1);
      if (isRight) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(nextCombo);
        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setCorrectCount((prev) => prev + 1);
        setScore((prev) => prev + 100 + Math.min(nextCombo, 10) * 15);
        setFeedback('correct');
      } else {
        soundFX.playError();
        setCombo(0);
        setScore((prev) => Math.max(0, prev - 35));
        setFeedback('wrong');
      }

      window.setTimeout(() => setFeedback(null), 160);
      setCard(generateCard(difficulty));
    },
    [card, combo, difficulty]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < activePool.length) {
        handleChoice(activePool[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePool, handleChoice]);

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Perintah Aktif</span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {card.rule === 'INK' ? 'Pilih WARNA TINTA teks di bawah' : 'Pilih ARTI KATA yang tertulis'}
          </span>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
          Tombol cepat: 1–{activePool.length}
        </div>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-emerald-600 dark:bg-emerald-500 transition-[width] duration-1000 linear"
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
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
          {card.rule === 'INK' ? 'Fokus pada warna tintanya' : 'Fokus pada arti tulisannya'}
        </div>
        <div
          className={`font-display text-5xl sm:text-6xl font-bold tracking-tight select-none ${card.ink.colorClass}`}
        >
          {card.word.label}
        </div>
      </div>

      <div className={`grid gap-3 ${activePool.length === 5 ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {activePool.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleChoice(item.id)}
            className="min-h-[54px] px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-emerald-600 dark:hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-slate-900 dark:text-white font-semibold text-sm transition-all active:border-b active:translate-y-[2px] flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="font-mono-num text-xs text-slate-400">{idx + 1}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
