import { useCallback, useEffect, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface GradasiGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface RoundSpec {
  gridSize: number;
  baseHue: number;
  baseSat: number;
  baseLight: number;
  oddLight: number;
  oddIndex: number;
}

function generateRound(difficulty: DifficultyLevel): RoundSpec {
  const gridSize = difficulty === 'santai' ? 3 : difficulty === 'fokus' ? 4 : 5;
  const total = gridSize * gridSize;
  const baseHue = Math.floor(Math.random() * 360);
  const baseSat = 60 + Math.floor(Math.random() * 22);
  const baseLight = 50 + Math.floor(Math.random() * 14);
  const delta = difficulty === 'santai' ? 15 : difficulty === 'fokus' ? 9 : 6;
  const direction = Math.random() < 0.5 ? 1 : -1;

  return {
    gridSize,
    baseHue,
    baseSat,
    baseLight,
    oddLight: Math.max(12, Math.min(88, baseLight + delta * direction)),
    oddIndex: Math.floor(Math.random() * total),
  };
}

export function GradasiGame({ difficulty, onHudChange, onFinish }: GradasiGameProps) {
  const TOTAL_ROUNDS = difficulty === 'santai' ? 6 : difficulty === 'fokus' ? 8 : 10;

  const [round, setRound] = useState(1);
  const [spec, setSpec] = useState<RoundSpec>(() => generateRound(difficulty));
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [correctIdx, setCorrectIdx] = useState<number | null>(null);

  const statsRef = useRef({ score: 0, solved: 0, mistakes: 0 });
  const startTimeRef = useRef(performance.now());
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, solved, mistakes };
  }, [score, solved, mistakes]);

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
    const acc = attempts > 0 ? Math.round((s.solved / attempts) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'gradasi',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy: acc,
      durationMs: Math.max(1000, Math.round(performance.now() - startTimeRef.current)),
      highlights: [
        { label: 'Ronde Selesai', value: `${s.solved}` },
        { label: 'Ukuran Grid', value: `${spec.gridSize}x${spec.gridSize}` },
      ],
    });
  }, [difficulty, onFinish, spec.gridSize]);

  const handlePick = useCallback(
    (idx: number) => {
      if (lockedRef.current || finishedRef.current) return;

      if (idx === spec.oddIndex) {
        lockedRef.current = true;
        soundFX.playCorrect(Math.min(round + 2, 8));
        setCorrectIdx(idx);
        setSolved((prev) => prev + 1);
        setScore((prev) => prev + 120);

        window.setTimeout(() => {
          if (round >= TOTAL_ROUNDS) {
            finishGame();
          } else {
            setRound((r) => r + 1);
            setSpec(generateRound(difficulty));
            setCorrectIdx(null);
            setWrongIdx(null);
            lockedRef.current = false;
          }
        }, 450);
      } else {
        soundFX.playError();
        setMistakes((prev) => prev + 1);
        setScore((prev) => Math.max(0, prev - 40));
        setWrongIdx(idx);
        window.setTimeout(() => setWrongIdx((cur) => (cur === idx ? null : cur)), 320);
      }
    },
    [spec.oddIndex, round, difficulty, TOTAL_ROUNDS, finishGame]
  );

  const total = spec.gridSize * spec.gridSize;

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <Palette className="w-4 h-4 shrink-0" />
          <span>
            Klik kotak yang{' '}
            <strong className="text-slate-900 dark:text-white">nuansa warnanya berbeda</strong>.
          </span>
        </span>
        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {round}/{TOTAL_ROUNDS}
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-indigo-600 dark:bg-indigo-500 transition-[width] duration-300"
          style={{ width: `${(round / TOTAL_ROUNDS) * 100}%` }}
        />
      </div>

      <div
        className="grid gap-2.5 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${spec.gridSize}, minmax(0, 1fr))`,
          maxWidth: spec.gridSize === 5 ? '420px' : '380px',
        }}
      >
        {Array.from({ length: total }, (_, idx) => {
          const isOdd = idx === spec.oddIndex;
          const isWrong = wrongIdx === idx;
          const isCorrect = correctIdx === idx;
          const light = isOdd ? spec.oddLight : spec.baseLight;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(idx)}
              aria-label={`Kotak ${idx + 1}`}
              className={`aspect-square min-h-[44px] rounded-xl border-2 border-b-[4px] transition-all cursor-pointer ${
                isCorrect
                  ? 'border-emerald-500 scale-105'
                  : isWrong
                    ? 'border-rose-500 animate-gentle-shake'
                    : 'border-white/70 dark:border-white/10 hover:scale-[1.03]'
              }`}
              style={{ backgroundColor: `hsl(${spec.baseHue}, ${spec.baseSat}%, ${light}%)` }}
            />
          );
        })}
      </div>

      <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
        Jawaban benar menambah skor, jawaban salah mengurangi skor.
      </p>
    </div>
  );
}
