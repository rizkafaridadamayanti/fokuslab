import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface MissingSymbolGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const SYMBOLS = [
  '🍎', '🍌', '🍇', '🍓', '🍉', '🍒', '🥝', '🍍',
  '🥑', '🍋', '🌟', '⚡', '🔥', '💧', '🌙', '🎈',
  '🎵', '🐱', '🐶', '🐼', '🦊', '🐸', '🦉', '🍩',
];

type Phase = 'MEMORIZE' | 'RECALL' | 'FEEDBACK';

interface RoundSpec {
  original: string[];
  missing: string;
  remaining: string[];
  options: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sample<T>(arr: T[], count: number): T[] {
  return shuffle(arr).slice(0, count);
}

function generateRound(difficulty: DifficultyLevel): RoundSpec {
  const count = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const original = sample(SYMBOLS, count);
  const missing = original[Math.floor(Math.random() * original.length)];
  const remaining = shuffle(original.filter((symbol) => symbol !== missing));
  const decoyPool = SYMBOLS.filter((symbol) => !original.includes(symbol));
  const options = shuffle([missing, ...sample(decoyPool, 3)]);

  return { original, missing, remaining, options };
}

export function MissingSymbolGame({ difficulty, onHudChange, onFinish }: MissingSymbolGameProps) {
  const TOTAL_ROUNDS = difficulty === 'santai' ? 5 : difficulty === 'fokus' ? 6 : 7;
  const MEMORIZE_MS = difficulty === 'santai' ? 2200 : difficulty === 'fokus' ? 1700 : 1300;

  const [round, setRound] = useState(1);
  const [spec, setSpec] = useState<RoundSpec>(() => generateRound(difficulty));
  const [phase, setPhase] = useState<Phase>('MEMORIZE');
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);

  const statsRef = useRef({ score: 0, solved: 0, mistakes: 0 });
  const startTimeRef = useRef(performance.now());
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, solved, mistakes };
  }, [score, solved, mistakes]);

  useEffect(() => {
    if (phase !== 'MEMORIZE') return;
    const timer = window.setTimeout(() => setPhase('RECALL'), MEMORIZE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, spec, MEMORIZE_MS]);

  useEffect(() => {
    onHudChange([
      { label: 'Ronde', value: `${round} / ${TOTAL_ROUNDS}` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Salah', value: `${mistakes}` },
    ]);
  }, [round, score, mistakes, difficulty, onHudChange, TOTAL_ROUNDS]);

  const finishGame = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const attempts = s.solved + s.mistakes;
    const accuracy = attempts > 0 ? Math.round((s.solved / attempts) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'simbolhilang',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: Math.max(1000, Math.round(performance.now() - startTimeRef.current)),
      highlights: [
        { label: 'Ronde Selesai', value: `${s.solved}` },
        { label: 'Jumlah Simbol', value: `${spec.original.length}` },
      ],
    });
  }, [difficulty, onFinish, spec.original.length]);

  const handlePick = useCallback(
    (symbol: string) => {
      if (phase !== 'RECALL' || lockedRef.current || finishedRef.current) return;
      lockedRef.current = true;
      setPicked(symbol);
      setPhase('FEEDBACK');

      if (symbol === spec.missing) {
        soundFX.playCorrect(Math.min(round + 2, 8));
        setSolved((prev) => prev + 1);
        setScore((prev) => prev + 150);
      } else {
        soundFX.playError();
        setMistakes((prev) => prev + 1);
        setScore((prev) => Math.max(0, prev - 50));
      }

      window.setTimeout(() => {
        if (round >= TOTAL_ROUNDS) {
          finishGame();
        } else {
          setRound((r) => r + 1);
          setSpec(generateRound(difficulty));
          setPicked(null);
          setPhase('MEMORIZE');
          lockedRef.current = false;
        }
      }, 900);
    },
    [phase, spec.missing, round, difficulty, TOTAL_ROUNDS, finishGame]
  );

  const isFeedback = phase === 'FEEDBACK';

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          {phase === 'MEMORIZE' ? (
            <>
              <Eye className="w-4 h-4 shrink-0" />
              <span>Hafalkan semua simbol ini...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4 shrink-0" />
              <span>
                Klik simbol yang <strong className="text-slate-900 dark:text-white">hilang</strong>.
              </span>
            </>
          )}
        </span>
        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {round}/{TOTAL_ROUNDS}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-violet-600 dark:bg-violet-500 transition-[width] duration-300"
          style={{ width: `${(round / TOTAL_ROUNDS) * 100}%` }}
        />
      </div>

      {phase === 'MEMORIZE' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 py-10 px-5">
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {spec.original.map((symbol) => (
              <div
                key={symbol}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm flex items-center justify-center text-3xl sm:text-4xl select-none"
              >
                {symbol}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 py-4 px-5 mb-5">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2 text-center">
              Simbol yang tersisa
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {spec.remaining.map((symbol) => (
                <span
                  key={symbol}
                  className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xl select-none"
                >
                  {symbol}
                </span>
              ))}
            </div>
          </div>

          <div className="text-center text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5">
            Simbol mana yang tadi ada, tapi sekarang hilang?
          </div>

          <div className="grid grid-cols-2 gap-3">
            {spec.options.map((symbol) => {
              const isCorrect = isFeedback && symbol === spec.missing;
              const isWrongPick = isFeedback && symbol === picked && symbol !== spec.missing;
              return (
                <button
                  key={symbol}
                  type="button"
                  disabled={isFeedback}
                  onClick={() => handlePick(symbol)}
                  className={`min-h-[72px] rounded-2xl border-2 border-b-[4px] flex items-center justify-center text-4xl transition-all cursor-pointer ${
                    isCorrect
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30'
                      : isWrongPick
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 animate-gentle-shake'
                        : 'border-slate-200 dark:border-slate-700 border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-violet-500 hover:bg-violet-50/40 dark:hover:bg-violet-950/20 active:border-b active:translate-y-[2px]'
                  }`}
                >
                  {symbol}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
