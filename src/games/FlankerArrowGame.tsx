import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface FlankerArrowGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

type Dir = 'left' | 'right' | 'up' | 'down';

interface FlankerPrompt {
  arrows: Dir[];
  center: Dir;
}

function buildFlanker(difficulty: DifficultyLevel): FlankerPrompt {
  const pool: Dir[] = difficulty === 'santai' ? ['left', 'right'] : ['left', 'right', 'up', 'down'];
  const center = pool[Math.floor(Math.random() * pool.length)];
  const congruent = Math.random() < (difficulty === 'santai' ? 0.45 : 0.25);
  const decoyChoices = pool.filter((d) => d !== center);
  const outer = congruent ? center : decoyChoices[Math.floor(Math.random() * decoyChoices.length)];
  return {
    arrows: [outer, outer, center, outer, outer],
    center,
  };
}

function ArrowGlyph({ dir, isCenter }: { dir: Dir; isCenter: boolean }) {
  const cls = `w-8 h-8 sm:w-10 sm:h-10 ${
    isCenter ? 'text-[#D45B43] dark:text-[#F29682]' : 'text-[#5A7FD1] dark:text-[#96B7FA]'
  }`;
  if (dir === 'left') return <ArrowLeft className={cls} strokeWidth={2.8} />;
  if (dir === 'right') return <ArrowRight className={cls} strokeWidth={2.8} />;
  if (dir === 'up') return <ArrowUp className={cls} strokeWidth={2.8} />;
  return <ArrowDown className={cls} strokeWidth={2.8} />;
}

export function FlankerArrowGame({ difficulty, onHudChange, onFinish }: FlankerArrowGameProps) {
  const TOTAL_SECONDS = 40;
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [prompt, setPrompt] = useState<FlankerPrompt>(() => buildFlanker(difficulty));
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
      gameId: 'arrow',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Tebakan Tepat', value: `${s.correct}` },
        { label: 'Terkecoh', value: `${s.wrong}` },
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

  const handleAnswer = useCallback(
    (dir: Dir) => {
      if (finishedRef.current) return;
      if (dir === prompt.center) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo, 10));
        setCombo(nextCombo);
        setCorrect((c) => c + 1);
        setScore((s) => s + 85 + Math.min(nextCombo, 8) * 12);
      } else {
        soundFX.playError();
        setCombo(0);
        setWrong((w) => w + 1);
        setScore((s) => Math.max(0, s - 50));
        setShake(true);
        window.setTimeout(() => setShake(false), 180);
      }
      setPrompt(buildFlanker(difficulty));
    },
    [prompt, combo, difficulty]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleAnswer('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleAnswer('right');
      } else if (e.key === 'ArrowUp' && difficulty !== 'santai') {
        e.preventDefault();
        handleAnswer('up');
      } else if (e.key === 'ArrowDown' && difficulty !== 'santai') {
        e.preventDefault();
        handleAnswer('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAnswer, difficulty]);

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Fokus pada panah <strong>TENGAH</strong> saja—abaikan panah di kiri kanannya!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#5A7FD1] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-3xl border-2 border-[#C8D9FB] dark:border-slate-700 bg-[#EDF3FE] dark:bg-[#232D47] py-10 px-4 flex items-center justify-center gap-3 sm:gap-5 mb-7 shadow-sm ${
          shake ? 'animate-gentle-shake' : ''
        }`}
      >
        {prompt.arrows.map((dir, i) => (
          <div
            key={i}
            className={`p-2 rounded-xl ${
              i === 2 && difficulty === 'santai'
                ? 'bg-white/80 dark:bg-slate-800/80 shadow-xs'
                : ''
            }`}
          >
            <ArrowGlyph dir={dir} isCenter={i === 2 && difficulty === 'santai'} />
          </div>
        ))}
      </div>

      <div
        className={`grid gap-3 mx-auto ${
          difficulty === 'santai' ? 'grid-cols-2 max-w-xs' : 'grid-cols-4 max-w-md'
        }`}
      >
        {(
          (difficulty === 'santai'
            ? [
                { dir: 'left' as Dir, label: 'Kiri', Icon: ArrowLeft },
                { dir: 'right' as Dir, label: 'Kanan', Icon: ArrowRight },
              ]
            : [
                { dir: 'left' as Dir, label: 'Kiri', Icon: ArrowLeft },
                { dir: 'up' as Dir, label: 'Atas', Icon: ArrowUp },
                { dir: 'down' as Dir, label: 'Bawah', Icon: ArrowDown },
                { dir: 'right' as Dir, label: 'Kanan', Icon: ArrowRight },
              ])
        ).map(({ dir, label, Icon }) => (
          <button
            key={dir}
            type="button"
            onClick={() => handleAnswer(dir)}
            className="flex flex-col items-center justify-center gap-1 py-3.5 rounded-2xl bg-white dark:bg-slate-800 border-2 border-[#EAE3DA] border-b-4 dark:border-slate-600 text-[#2B2A33] dark:text-white font-bold text-xs hover:border-[#5A7FD1] transition-all active:border-b-2 active:translate-y-0.5 cursor-pointer"
          >
            <Icon className="w-5 h-5 text-[#5A7FD1]" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
