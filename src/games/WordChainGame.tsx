import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface WordChainGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const WORD_POOL = [
  'awan', 'nanas', 'senja', 'angin', 'nada', 'alam', 'mata', 'api', 'ikan',
  'nyala', 'arus', 'sinar', 'rasa', 'asri', 'indah', 'hujan', 'nusa', 'akar',
  'riang', 'gemar', 'ramah', 'harmoni', 'ide', 'elang', 'gema', 'ombak', 'kopi',
  'ilmu', 'udara', 'aman', 'nyaman', 'musik', 'karya', 'taman', 'fajar', 'cerah',
  'segar', 'fokus', 'santai', 'lembut', 'tenang', 'pagi', 'bintang', 'pelangi',
];

interface ChainStep {
  currentWord: string;
  targetChar: string;
  options: Array<{ word: string; isCorrect: boolean }>;
}

function makeChainStep(current: string, difficulty: DifficultyLevel): ChainStep {
  const targetChar = current[current.length - 1];
  const matching = WORD_POOL.filter((w) => w !== current && w.startsWith(targetChar));
  const correctWord =
    matching.length > 0
      ? matching[Math.floor(Math.random() * matching.length)]
      : `${targetChar}wan`;

  const distractorCount = difficulty === 'santai' ? 2 : 3;
  const nonMatching = WORD_POOL.filter((w) => w !== current && !w.startsWith(targetChar))
    .sort(() => Math.random() - 0.5)
    .slice(0, distractorCount);

  const options = [
    { word: correctWord, isCorrect: true },
    ...nonMatching.map((word) => ({ word, isCorrect: false })),
  ].sort(() => Math.random() - 0.5);

  return { currentWord: current, targetChar, options };
}

export function WordChainGame({ difficulty, onHudChange, onFinish }: WordChainGameProps) {
  const TOTAL_SECONDS = 45;
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [step, setStep] = useState<ChainStep>(() => makeChainStep('kopi', difficulty));
  const [score, setScore] = useState(0);
  const [chained, setChained] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shake, setShake] = useState(false);

  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, chained: 0, wrong: 0 });

  useEffect(() => {
    statsRef.current = { score, chained, wrong };
  }, [score, chained, wrong]);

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
    const total = s.chained + s.wrong;
    const accuracy = total > 0 ? Math.round((s.chained / total) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'chain',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Kata Tersambung', value: `${s.chained}` },
        { label: 'Salah Sambung', value: `${s.wrong}` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const total = chained + wrong;
  const accuracy = total > 0 ? Math.round((chained / total) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Rantai', value: `${chained} kata` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, chained, timeLeft, difficulty, onHudChange]);

  const handleOption = useCallback(
    (opt: { word: string; isCorrect: boolean }) => {
      if (finishedRef.current) return;
      if (opt.isCorrect) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo, 10));
        setCombo(nextCombo);
        setChained((c) => c + 1);
        setScore((s) => s + 95 + Math.min(nextCombo, 8) * 12);
        setStep(makeChainStep(opt.word, difficulty));
      } else {
        soundFX.playError();
        setCombo(0);
        setWrong((w) => w + 1);
        setScore((s) => Math.max(0, s - 45));
        setShake(true);
        window.setTimeout(() => setShake(false), 180);
      }
    },
    [combo, difficulty]
  );

  const prefix = step.currentWord.slice(0, -1);
  const lastLetter = step.currentWord.slice(-1);

  return (
    <div className="max-w-lg mx-auto text-center">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Pilih kata yang berawalan huruf <strong className="text-[#3F8A72] uppercase">{step.targetChar}</strong>!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#48967D] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-3xl border-2 border-[#C2E3D6] dark:border-slate-700 bg-[#EAF6F1] dark:bg-[#203531] py-8 px-6 mb-6 shadow-sm ${
          shake ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="text-xs font-bold text-[#3F8A72] dark:text-[#86D3BA] mb-2">
          Kombo {combo}×
        </div>
        <div className="font-display text-4xl sm:text-5xl font-bold tracking-wide text-[#2B2A33] dark:text-white uppercase">
          {prefix}
          <span className="text-[#D45B43] dark:text-[#F29682] underline decoration-[3px] underline-offset-4">
            {lastLetter}
          </span>
        </div>
      </div>

      <div className={`grid gap-2.5 @xl:gap-3 ${step.options.length === 3 ? 'grid-cols-1 @xl:grid-cols-3' : 'grid-cols-2'}`}>
        {step.options.map((opt) => (
          <button
            key={opt.word}
            type="button"
            onClick={() => handleOption(opt)}
            className="py-3.5 @xl:py-4 px-3 @xl:px-4 rounded-2xl bg-white dark:bg-slate-800 border-2 border-[#EAE3DA] border-b-4 dark:border-slate-600 font-display text-base @xl:text-lg font-bold text-[#2B2A33] dark:text-white uppercase hover:border-[#48967D] transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer truncate"
          >
            {opt.word}
          </button>
        ))}
      </div>
    </div>
  );
}
