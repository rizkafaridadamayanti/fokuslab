import { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Apple,
  Bell,
  Cloud,
  Crown,
  Feather,
  Flame,
  Flower2,
  Gem,
  Heart,
  KeyRound,
  Leaf,
  Moon,
  Rocket,
  Sun,
  Umbrella,
} from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface EchoChangeGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const SYMBOLS = [
  { id: 'sun', label: 'Matahari', Icon: Sun, tone: 'text-amber-500' },
  { id: 'moon', label: 'Bulan', Icon: Moon, tone: 'text-indigo-500' },
  { id: 'heart', label: 'Hati', Icon: Heart, tone: 'text-rose-500' },
  { id: 'leaf', label: 'Daun', Icon: Leaf, tone: 'text-emerald-600' },
  { id: 'gem', label: 'Permata', Icon: Gem, tone: 'text-sky-500' },
  { id: 'bell', label: 'Lonceng', Icon: Bell, tone: 'text-orange-500' },
  { id: 'crown', label: 'Mahkota', Icon: Crown, tone: 'text-yellow-600' },
  { id: 'cloud', label: 'Awan', Icon: Cloud, tone: 'text-blue-400' },
  { id: 'flame', label: 'Api', Icon: Flame, tone: 'text-red-500' },
  { id: 'rocket', label: 'Roket', Icon: Rocket, tone: 'text-violet-500' },
  { id: 'flower', label: 'Bunga', Icon: Flower2, tone: 'text-pink-500' },
  { id: 'key', label: 'Kunci', Icon: KeyRound, tone: 'text-teal-600' },
  { id: 'anchor', label: 'Jangkar', Icon: Anchor, tone: 'text-slate-600' },
  { id: 'apple', label: 'Apel', Icon: Apple, tone: 'text-rose-600' },
  { id: 'feather', label: 'Bulu', Icon: Feather, tone: 'text-purple-500' },
  { id: 'umbrella', label: 'Payung', Icon: Umbrella, tone: 'text-cyan-600' },
];

interface EchoRound {
  initial: typeof SYMBOLS;
  changed: typeof SYMBOLS;
  newItemId: string;
}

function makeRound(count: number): EchoRound {
  const shuffled = [...SYMBOLS].sort(() => Math.random() - 0.5);
  const initial = shuffled.slice(0, count);
  const swapIdx = Math.floor(Math.random() * count);
  const replacement = shuffled[count];
  const changed = initial.map((item, idx) => (idx === swapIdx ? replacement : item));
  // Lightly shuffle changed grid on harder visual scan
  const reordered = [...changed].sort(() => Math.random() - 0.5);
  return {
    initial,
    changed: reordered,
    newItemId: replacement.id,
  };
}

export function EchoChangeGame({ difficulty, onHudChange, onFinish }: EchoChangeGameProps) {
  const TOTAL_ROUNDS = 5;
  const itemCount = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 6 : 9;
  const peekMs = difficulty === 'santai' ? 2500 : difficulty === 'fokus' ? 2200 : 1900;

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'MEMORIZE' | 'PICK'>('MEMORIZE');
  const [data, setData] = useState<EchoRound>(() => makeRound(itemCount));
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);

  const startedAtRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, correct: 0, wrong: 0 });

  useEffect(() => {
    statsRef.current = { score, correct, wrong };
  }, [score, correct, wrong]);

  useEffect(() => {
    if (phase !== 'MEMORIZE') return;
    const t = window.setTimeout(() => setPhase('PICK'), peekMs);
    return () => window.clearTimeout(t);
  }, [phase, round, peekMs]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Ronde', value: `${round}/${TOTAL_ROUNDS}` },
      { label: 'Fase', value: phase === 'MEMORIZE' ? 'Hafalkan...' : 'Cari yg Baru!' },
    ]);
  }, [score, round, phase, difficulty, onHudChange]);

  const handleSelect = (id: string) => {
    if (phase !== 'PICK' || finishedRef.current) return;
    let nextScore = statsRef.current.score;
    let nextCorrect = statsRef.current.correct;
    let nextWrong = statsRef.current.wrong;

    if (id === data.newItemId) {
      soundFX.playCorrect(round + 1);
      nextCorrect += 1;
      nextScore += 180;
      setCorrect(nextCorrect);
      setScore(nextScore);
    } else {
      soundFX.playError();
      nextWrong += 1;
      nextScore = Math.max(0, nextScore - 40);
      setWrong(nextWrong);
      setScore(nextScore);
    }

    if (round >= TOTAL_ROUNDS) {
      finishedRef.current = true;
      const total = nextCorrect + nextWrong;
      const accuracy = total > 0 ? Math.round((nextCorrect / total) * 100) : 0;
      soundFX.playComplete();
      onFinish({
        gameId: 'echo',
        difficulty,
        score: Math.round(nextScore * DIFFICULTIES[difficulty].multiplier),
        accuracy,
        durationMs: Date.now() - startedAtRef.current,
        highlights: [
          { label: 'Tebakan Benar', value: `${nextCorrect}/${TOTAL_ROUNDS}` },
          { label: 'Salah Pilih', value: `${nextWrong}` },
        ],
      });
    } else {
      setRound((r) => r + 1);
      setData(makeRound(itemCount));
      setPhase('MEMORIZE');
    }
  };

  const list = phase === 'MEMORIZE' ? data.initial : data.changed;
  const colsClass = itemCount === 4 ? 'grid-cols-2 max-w-xs' : 'grid-cols-3 max-w-md';

  return (
    <div className="max-w-lg mx-auto text-center">
      <div className="mb-5 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {phase === 'MEMORIZE'
          ? 'Hafalkan semua simbol di bawah sebelum satu di antaranya diganti!'
          : 'Satu simbol baru saja masuk menggantikan yang lama. Klik simbol BARU itu!'}
      </div>

      <div className={`grid ${colsClass} gap-3.5 mx-auto`}>
        {list.map((item) => {
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              disabled={phase === 'MEMORIZE'}
              onClick={() => handleSelect(item.id)}
              className={`p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all ${
                phase === 'MEMORIZE'
                  ? 'bg-[#F2EFFD] dark:bg-[#292644] border-[#D4CBF9] dark:border-slate-700 cursor-default'
                  : 'bg-white dark:bg-slate-800 border-[#EAE3DA] border-b-4 dark:border-slate-600 hover:border-[#6F68CE] cursor-pointer active:translate-y-0.5'
              }`}
            >
              <Icon className={`w-9 h-9 ${item.tone}`} strokeWidth={2.2} />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
