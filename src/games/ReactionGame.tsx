import { useCallback, useEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface ReactionGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

export function ReactionGame({ difficulty, onHudChange, onFinish }: ReactionGameProps) {
  const TOTAL_ROUNDS = 5;
  const gridCells = difficulty === 'ekstrem' ? 4 : 1;

  const [round, setRound] = useState(1);
  const [state, setState] = useState<'WAIT' | 'GO' | 'TOO_EARLY' | 'RESULT'>('WAIT');
  const [activeSlot, setActiveSlot] = useState(0);
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [falseStarts, setFalseStarts] = useState(0);
  const [lastMs, setLastMs] = useState<number | null>(null);

  const goTimestampRef = useRef<number>(0);
  const startTimeRef = useRef<number>(performance.now());
  const timeoutRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const scheduleSignal = useCallback(() => {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    setState('WAIT');
    const delay =
      difficulty === 'santai'
        ? 1100 + Math.random() * 1400
        : difficulty === 'fokus'
          ? 900 + Math.random() * 1800
          : 700 + Math.random() * 1800;

    timeoutRef.current = window.setTimeout(() => {
      if (finishedRef.current) return;
      setActiveSlot(Math.floor(Math.random() * gridCells));
      goTimestampRef.current = performance.now();
      setState('GO');
      soundFX.playTap();
    }, delay);
  }, [difficulty, gridCells]);

  useEffect(() => {
    scheduleSignal();
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [scheduleSignal]);

  const avgMs =
    reactionTimes.length > 0
      ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
      : 0;

  useEffect(() => {
    onHudChange([
      { label: 'Ronde', value: `${round} / ${TOTAL_ROUNDS}` },
      { label: 'Rata-Rata', value: avgMs > 0 ? `${avgMs} ms` : '—' },
      { label: 'Salah Start', value: `${falseStarts}` },
    ]);
  }, [round, avgMs, falseStarts, onHudChange]);

  const handlePanelClick = (slotIdx: number) => {
    if (finishedRef.current) return;

    if (state === 'WAIT') {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      soundFX.playError();
      setFalseStarts((prev) => prev + 1);
      setState('TOO_EARLY');
      timeoutRef.current = window.setTimeout(() => {
        scheduleSignal();
      }, 900);
      return;
    }

    if (state === 'GO') {
      if (difficulty === 'ekstrem' && slotIdx !== activeSlot) {
        soundFX.playError();
        setFalseStarts((prev) => prev + 1);
        return;
      }

      const deltaMs = Math.max(80, Math.round(performance.now() - goTimestampRef.current));
      const nextTimes = [...reactionTimes, deltaMs];
      setReactionTimes(nextTimes);
      setLastMs(deltaMs);
      soundFX.playCorrect(Math.min(nextTimes.length + 2, 8));

      if (round >= TOTAL_ROUNDS) {
        finishedRef.current = true;
        const mean = Math.round(nextTimes.reduce((a, b) => a + b, 0) / nextTimes.length);
        const fastest = Math.min(...nextTimes);
        const totalAttempts = TOTAL_ROUNDS + falseStarts;
        const accuracy = Math.round((TOTAL_ROUNDS / totalAttempts) * 100);
        const speedScore = Math.max(250, Math.round((900 - Math.min(750, mean)) * 2.4));
        const finalScore = Math.round(speedScore * (accuracy / 100) * DIFFICULTIES[difficulty].multiplier);

        soundFX.playComplete();
        onFinish({
          gameId: 'reaction',
          difficulty,
          score: finalScore,
          accuracy,
          durationMs: Math.max(1000, Math.round(performance.now() - startTimeRef.current)),
          highlights: [
            { label: 'Rata-Rata Reaksi', value: `${mean} ms` },
            { label: 'Tercepat', value: `${fastest} ms` },
          ],
        });
      } else {
        setState('RESULT');
        timeoutRef.current = window.setTimeout(() => {
          setRound((r) => r + 1);
          scheduleSignal();
        }, 750);
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          {difficulty === 'ekstrem'
            ? 'Tunggu hingga salah satu kotak berubah hijau, lalu klik kotak itu secepatnya!'
            : 'Tunggu warna berubah menjadi hijau, lalu klik secepat kilat!'}
        </span>
        <span className="font-mono-num text-xs font-bold text-slate-500">
          {round}/{TOTAL_ROUNDS}
        </span>
      </div>

      {gridCells === 1 ? (
        <button
          type="button"
          onClick={() => handlePanelClick(0)}
          className={`w-full h-64 rounded-2xl border-2 border-b-[5px] flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer select-none ${
            state === 'GO'
              ? 'bg-emerald-500 border-emerald-700 text-white'
              : state === 'TOO_EARLY'
                ? 'bg-rose-500 border-rose-700 text-white animate-gentle-shake'
                : state === 'RESULT'
                  ? 'bg-[#DBEAFE] dark:bg-blue-950/60 border-blue-400 text-slate-900 dark:text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100'
          }`}
        >
          <Zap className="w-9 h-9" />
          <div className="font-display text-2xl sm:text-3xl font-bold">
            {state === 'GO'
              ? 'KLIK SEKARANG!'
              : state === 'TOO_EARLY'
                ? 'Terlalu Cepat! Tunggu hijau'
                : state === 'RESULT'
                  ? `${lastMs} ms`
                  : 'Siap-siap... Tunggu Hijau'}
          </div>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 4 }, (_, idx) => {
            const isGoTile = state === 'GO' && activeSlot === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePanelClick(idx)}
                className={`h-32 rounded-2xl border-2 border-b-[5px] flex flex-col items-center justify-center transition-colors cursor-pointer select-none ${
                  isGoTile
                    ? 'bg-emerald-500 border-emerald-700 text-white'
                    : state === 'TOO_EARLY'
                      ? 'bg-rose-500 border-rose-700 text-white animate-gentle-shake'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="font-display text-lg font-bold">
                  {isGoTile
                    ? 'KLIK!'
                    : state === 'RESULT' && idx === activeSlot
                      ? `${lastMs} ms`
                      : state === 'TOO_EARLY'
                        ? 'Tunggu!'
                        : 'Siap...'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
