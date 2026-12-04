import { useCallback, useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface SimonGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const PAD_STYLES = [
  { label: 'Hijau', idle: 'bg-emerald-500/20 border-emerald-500', active: 'bg-emerald-500 border-emerald-700 scale-[0.97]' },
  { label: 'Biru', idle: 'bg-blue-500/20 border-blue-500', active: 'bg-blue-600 border-blue-800 scale-[0.97]' },
  { label: 'Kuning', idle: 'bg-amber-400/25 border-amber-500', active: 'bg-amber-400 border-amber-600 scale-[0.97]' },
  { label: 'Koral', idle: 'bg-[#FF5A36]/20 border-[#FF5A36]', active: 'bg-[#FF5A36] border-[#C43415] scale-[0.97]' },
  { label: 'Ungu', idle: 'bg-violet-500/20 border-violet-500', active: 'bg-violet-500 border-violet-700 scale-[0.97]' },
  { label: 'Toska', idle: 'bg-cyan-500/20 border-cyan-500', active: 'bg-cyan-500 border-cyan-700 scale-[0.97]' },
];

export function SimonGame({ difficulty, onHudChange, onFinish }: SimonGameProps) {
  const padCount = difficulty === 'santai' ? 4 : 6;
  const maxRound = difficulty === 'santai' ? 6 : difficulty === 'fokus' ? 8 : 10;
  const flashMs = difficulty === 'santai' ? 520 : difficulty === 'fokus' ? 410 : 310;

  const [sequence, setSequence] = useState<number[]>(() => [Math.floor(Math.random() * padCount)]);
  const [userStep, setUserStep] = useState(0);
  const [isShowing, setIsShowing] = useState(true);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctPresses, setCorrectPresses] = useState(0);
  const [totalPresses, setTotalPresses] = useState(0);

  const startRef = useRef(performance.now());
  const finishedRef = useRef(false);

  const playSequence = useCallback(
    (seq: number[]) => {
      setIsShowing(true);
      setUserStep(0);
      const timers: number[] = [];

      seq.forEach((padIdx, i) => {
        const startDelay = 420 + i * (flashMs + 160);
        timers.push(
          window.setTimeout(() => {
            setLitPad(padIdx);
            soundFX.playNote(padIdx);
          }, startDelay)
        );
        timers.push(
          window.setTimeout(() => {
            setLitPad(null);
          }, startDelay + flashMs)
        );
      });

      timers.push(
        window.setTimeout(() => {
          setIsShowing(false);
        }, 420 + seq.length * (flashMs + 160))
      );

      return () => timers.forEach((t) => window.clearTimeout(t));
    },
    [flashMs]
  );

  useEffect(() => {
    const cleanup = playSequence(sequence);
    return cleanup;
  }, [sequence, playSequence]);

  const accuracy = totalPresses > 0 ? Math.round((correctPresses / totalPresses) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Urutan', value: `${sequence.length} / ${maxRound}` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [sequence.length, maxRound, score, accuracy, difficulty, onHudChange]);

  const finalize = useCallback(
    (finalScore: number, finalCorrect: number, finalTotal: number, reachedLen: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const finalAccuracy = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
      soundFX.playComplete();
      onFinish({
        gameId: 'simon',
        difficulty,
        score: Math.round(finalScore * DIFFICULTIES[difficulty].multiplier),
        accuracy: finalAccuracy,
        durationMs: Math.max(1000, Math.round(performance.now() - startRef.current)),
        highlights: [
          { label: 'Panjang Urutan', value: `${reachedLen} langkah` },
          { label: 'Langkah Tepat', value: `${finalCorrect}` },
        ],
      });
    },
    [difficulty, onFinish]
  );

  const handlePadClick = (padIdx: number) => {
    if (isShowing || finishedRef.current) return;

    const nextTotal = totalPresses + 1;
    setTotalPresses(nextTotal);
    setLitPad(padIdx);
    window.setTimeout(() => setLitPad((curr) => (curr === padIdx ? null : curr)), 180);

    if (padIdx === sequence[userStep]) {
      soundFX.playNote(padIdx);
      const nextCorrect = correctPresses + 1;
      const nextScore = score + 80 + sequence.length * 15;
      setCorrectPresses(nextCorrect);
      setScore(nextScore);

      if (userStep + 1 === sequence.length) {
        if (sequence.length >= maxRound) {
          finalize(nextScore + 250, nextCorrect, nextTotal, sequence.length);
        } else {
          const nextSeq = [...sequence, Math.floor(Math.random() * padCount)];
          window.setTimeout(() => {
            setSequence(nextSeq);
          }, 350);
        }
      } else {
        setUserStep((s) => s + 1);
      }
    } else {
      soundFX.playError();
      finalize(score, correctPresses, nextTotal, Math.max(0, sequence.length - 1));
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {isShowing
            ? 'Perhatikan urutan cahaya yang menyala...'
            : `Giliranmu! Ulangi ${sequence.length} langkah (${userStep}/${sequence.length})`}
        </span>
        <span className="font-mono-num text-xs text-slate-500">{padCount} Pad</span>
      </div>

      <div className={`grid gap-4 ${padCount === 4 ? 'grid-cols-2 max-w-sm' : 'grid-cols-3 max-w-md'} mx-auto`}>
        {PAD_STYLES.slice(0, padCount).map((pad, idx) => {
          const active = litPad === idx;
          return (
            <button
              key={pad.label}
              type="button"
              disabled={isShowing}
              onClick={() => handlePadClick(idx)}
              aria-label={`Pad ${pad.label}`}
              className={`aspect-square rounded-2xl border-2 border-b-[5px] transition-all duration-100 flex items-center justify-center font-display font-bold text-sm cursor-pointer ${
                active
                  ? `${pad.active} text-white shadow-md`
                  : `${pad.idle} text-slate-800 dark:text-slate-100 hover:brightness-95`
              }`}
            >
              {pad.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
