import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface QuickSortGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface SortCard {
  promptLabel: string;
  leftOption: string;
  rightOption: string;
  token: string;
  tokenSub?: string;
  correctSide: 'left' | 'right';
}

const VOWELS = ['A', 'I', 'U', 'E', 'O'];
const CONSONANTS = ['B', 'K', 'M', 'P', 'R', 'S', 'T', 'N', 'D'];
const WARM_COLORS = [
  { name: 'Koral', hex: '#D45B43' },
  { name: 'Persik', hex: '#E88A61' },
  { name: 'Mawar', hex: '#D96B84' },
];
const COOL_COLORS = [
  { name: 'Langit', hex: '#5A7FD1' },
  { name: 'Mint', hex: '#48967D' },
  { name: 'Lavender', hex: '#6F68CE' },
];

function generateCard(difficulty: DifficultyLevel, index: number): SortCard {
  const modes = difficulty === 'santai' ? [0, 1] : difficulty === 'fokus' ? [0, 1, 2] : [0, 1, 2, 3];
  const mode =
    difficulty === 'ekstrem'
      ? modes[Math.floor(Math.random() * modes.length)]
      : modes[Math.floor(index / 4) % modes.length];

  if (mode === 0) {
    const n = 2 + Math.floor(Math.random() * 97);
    const isEven = n % 2 === 0;
    return {
      promptLabel: 'Pilah Angka',
      leftOption: 'Genap',
      rightOption: 'Ganjil',
      token: `${n}`,
      correctSide: isEven ? 'left' : 'right',
    };
  }

  if (mode === 1) {
    const n = 10 + Math.floor(Math.random() * 89);
    const actual = n === 50 ? 51 : n;
    return {
      promptLabel: 'Bandingkan 50',
      leftOption: 'Kecil (< 50)',
      rightOption: 'Besar (> 50)',
      token: `${actual}`,
      correctSide: actual < 50 ? 'left' : 'right',
    };
  }

  if (mode === 2) {
    const pickVowel = Math.random() < 0.5;
    const ch = pickVowel
      ? VOWELS[Math.floor(Math.random() * VOWELS.length)]
      : CONSONANTS[Math.floor(Math.random() * CONSONANTS.length)];
    return {
      promptLabel: 'Jenis Huruf',
      leftOption: 'Vokal',
      rightOption: 'Konsonan',
      token: ch,
      correctSide: pickVowel ? 'left' : 'right',
    };
  }

  const pickWarm = Math.random() < 0.5;
  const col = pickWarm
    ? WARM_COLORS[Math.floor(Math.random() * WARM_COLORS.length)]
    : COOL_COLORS[Math.floor(Math.random() * COOL_COLORS.length)];
  return {
    promptLabel: 'Nuansa Warna',
    leftOption: 'Hangat',
    rightOption: 'Sejuk',
    token: col.name,
    tokenSub: col.hex,
    correctSide: pickWarm ? 'left' : 'right',
  };
}

export function QuickSortGame({ difficulty, onHudChange, onFinish }: QuickSortGameProps) {
  const TOTAL_SECONDS = 40;
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [cardIndex, setCardIndex] = useState(0);
  const [card, setCard] = useState<SortCard>(() => generateCard(difficulty, 0));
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
      gameId: 'sort',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Pilahan Benar', value: `${s.correct}` },
        { label: 'Salah Arah', value: `${s.wrong}` },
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

  const handleSort = useCallback(
    (side: 'left' | 'right') => {
      if (finishedRef.current) return;
      if (side === card.correctSide) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo, 10));
        setCombo(nextCombo);
        setCorrect((c) => c + 1);
        setScore((s) => s + 80 + Math.min(nextCombo, 8) * 12);
      } else {
        soundFX.playError();
        setCombo(0);
        setWrong((w) => w + 1);
        setScore((s) => Math.max(0, s - 45));
        setShake(true);
        window.setTimeout(() => setShake(false), 200);
      }
      const nextIndex = cardIndex + 1;
      setCardIndex(nextIndex);
      setCard(generateCard(difficulty, nextIndex));
    },
    [card, cardIndex, combo, difficulty]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        handleSort('left');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleSort('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSort]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Gunakan panah <strong>← / →</strong> atau klik kategori yang sesuai!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#D45B43] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      {/* Central Sort Card */}
      <div
        className={`rounded-3xl border-2 border-[#F5CEC0] dark:border-slate-700 bg-[#FDF1EB] dark:bg-[#2F2326] p-8 text-center mb-6 shadow-sm ${
          shake ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="text-xs font-bold tracking-wide text-[#D45B43] dark:text-[#F29682] mb-2">
          {card.promptLabel}
        </div>
        {card.tokenSub ? (
          <div className="flex flex-col items-center gap-3 my-2">
            <div
              className="w-16 h-16 rounded-2xl border-2 border-white shadow-sm"
              style={{ backgroundColor: card.tokenSub }}
            />
            <div className="font-display text-3xl font-bold text-[#2B2A33] dark:text-white">
              {card.token}
            </div>
          </div>
        ) : (
          <div className="font-display text-5xl sm:text-6xl font-bold text-[#2B2A33] dark:text-white my-3 font-mono-num">
            {card.token}
          </div>
        )}
      </div>

      {/* Left / Right Action Buttons */}
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => handleSort('left')}
          className="flex items-center justify-center gap-2.5 py-4 px-5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-[#EAE3DA] border-b-4 dark:border-slate-600 text-[#2B2A33] dark:text-white font-display text-lg font-bold hover:border-[#D45B43] transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 text-[#D45B43]" />
          <span>{card.leftOption}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSort('right')}
          className="flex items-center justify-center gap-2.5 py-4 px-5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-[#EAE3DA] border-b-4 dark:border-slate-600 text-[#2B2A33] dark:text-white font-display text-lg font-bold hover:border-[#4F74C4] transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer"
        >
          <span>{card.rightOption}</span>
          <ArrowRight className="w-5 h-5 text-[#4F74C4]" />
        </button>
      </div>
    </div>
  );
}
