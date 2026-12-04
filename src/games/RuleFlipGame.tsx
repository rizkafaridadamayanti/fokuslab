import { useCallback, useEffect, useRef, useState } from 'react';
import { Circle, Diamond, Square, Star } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface RuleFlipGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

type ShapeKind = 'circle' | 'star' | 'square' | 'diamond';
type ToneKind = 'mint' | 'coral' | 'sky';

interface SignalCard {
  shape: ShapeKind;
  tone: ToneKind;
  shouldTap: boolean;
}

const TONE_MAP: Record<ToneKind, { label: string; box: string }> = {
  mint: { label: 'Hijau', box: 'bg-[#A7E3CE] border-[#66BA9E] text-[#1D4B3B]' },
  coral: { label: 'Merah', box: 'bg-[#F8C2C8] border-[#DF8B95] text-[#66222B]' },
  sky: { label: 'Biru', box: 'bg-[#B9D1FD] border-[#7FA3EA] text-[#1E3B6E]' },
};

function makeSignal(difficulty: DifficultyLevel): SignalCard {
  const shapes: ShapeKind[] = ['circle', 'star', 'square', 'diamond'];
  const tones: ToneKind[] = ['mint', 'coral', 'sky'];
  const shape = shapes[Math.floor(Math.random() * shapes.length)];
  const tone = tones[Math.floor(Math.random() * tones.length)];

  // Santai: tap anything Hijau; Fokus: tap Bintang Hijau or Lingkaran Biru; Ekstrem: tap Bintang (non-merah)
  const shouldTap =
    difficulty === 'santai'
      ? tone === 'mint'
      : difficulty === 'fokus'
        ? shape === 'star' && tone !== 'coral'
        : (shape === 'star' && tone === 'mint') || (shape === 'diamond' && tone === 'sky');

  // Boost probability so players get plenty of real Go signals
  if (!shouldTap && Math.random() < 0.35) {
    if (difficulty === 'santai') return { shape, tone: 'mint', shouldTap: true };
    if (difficulty === 'fokus') return { shape: 'star', tone: Math.random() < 0.5 ? 'mint' : 'sky', shouldTap: true };
    return Math.random() < 0.5
      ? { shape: 'star', tone: 'mint', shouldTap: true }
      : { shape: 'diamond', tone: 'sky', shouldTap: true };
  }

  return { shape, tone, shouldTap };
}

function ShapeIcon({ shape }: { shape: ShapeKind }) {
  const cls = 'w-14 h-14 fill-current';
  if (shape === 'circle') return <Circle className={cls} />;
  if (shape === 'star') return <Star className={cls} />;
  if (shape === 'square') return <Square className={cls} />;
  return <Diamond className={cls} />;
}

export function RuleFlipGame({ difficulty, onHudChange, onFinish }: RuleFlipGameProps) {
  const TOTAL_SECONDS = 35;
  const intervalMs = difficulty === 'santai' ? 1450 : difficulty === 'fokus' ? 1150 : 920;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [signal, setSignal] = useState<SignalCard>(() => makeSignal(difficulty));
  const [acted, setActed] = useState(false);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [combo, setCombo] = useState(0);

  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, hits: 0, mistakes: 0 });
  const actedRef = useRef(false);
  const signalRef = useRef(signal);

  useEffect(() => {
    statsRef.current = { score, hits, mistakes };
  }, [score, hits, mistakes]);

  useEffect(() => {
    signalRef.current = signal;
    actedRef.current = acted;
  }, [signal, acted]);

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
    const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 100;
    soundFX.playComplete();
    onFinish({
      gameId: 'ruleflip',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Reaksi Tepat', value: `${s.hits}` },
        { label: 'Salah Klik', value: `${s.mistakes}` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  useEffect(() => {
    const cycler = window.setInterval(() => {
      if (finishedRef.current) return;
      if (!actedRef.current && signalRef.current.shouldTap) {
        setCombo(0);
      } else if (!actedRef.current && !signalRef.current.shouldTap) {
        setHits((h) => h + 1);
      }
      setActed(false);
      setSignal(makeSignal(difficulty));
    }, intervalMs);
    return () => window.clearInterval(cycler);
  }, [difficulty, intervalMs]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, combo, timeLeft, difficulty, onHudChange]);

  const handleTap = useCallback(() => {
    if (finishedRef.current || actedRef.current) return;
    setActed(true);
    actedRef.current = true;

    if (signalRef.current.shouldTap) {
      const nextCombo = combo + 1;
      soundFX.playCorrect(Math.min(nextCombo, 10));
      setCombo(nextCombo);
      setHits((h) => h + 1);
      setScore((s) => s + 115 + Math.min(nextCombo, 8) * 15);
    } else {
      soundFX.playError();
      setCombo(0);
      setMistakes((m) => m + 1);
      setScore((s) => Math.max(0, s - 65));
    }
  }, [combo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleTap]);

  const ruleText =
    difficulty === 'santai'
      ? 'Klik hanya saat warna HIJAU muncul!'
      : difficulty === 'fokus'
        ? 'Klik BINTANG warna Hijau atau Biru (jangan Merah)!'
        : 'Klik BINTANG HIJAU atau WAJIK BIRU saja!';

  return (
    <div className="max-w-lg mx-auto text-center">
      <div className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
        {ruleText}
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#D45B43] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <button
        type="button"
        onClick={handleTap}
        className={`w-52 h-52 mx-auto rounded-3xl border-4 border-b-8 flex flex-col items-center justify-center gap-3 shadow-md transition-transform active:scale-95 cursor-pointer ${
          TONE_MAP[signal.tone].box
        } ${acted ? 'opacity-55 scale-95' : ''}`}
      >
        <ShapeIcon shape={signal.shape} />
        <span className="font-display text-sm font-bold">
          {acted ? 'Tercatat!' : 'Ketuk jika Cocok!'}
        </span>
      </button>
    </div>
  );
}
