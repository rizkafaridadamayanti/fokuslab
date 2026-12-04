import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface NBackGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const TOKENS = ['A', 'K', 'M', 'R', 'T', 'X'];

function buildSequence(length: number, nStep: number): string[] {
  const seq: string[] = [];
  for (let i = 0; i < length; i++) {
    if (i >= nStep && Math.random() < 0.38) {
      seq.push(seq[i - nStep]);
    } else {
      const candidates = i >= nStep ? TOKENS.filter((t) => t !== seq[i - nStep]) : TOKENS;
      seq.push(candidates[Math.floor(Math.random() * candidates.length)]);
    }
  }
  return seq;
}

export function NBackGame({ difficulty, onHudChange, onFinish }: NBackGameProps) {
  const nStep = difficulty === 'santai' ? 1 : difficulty === 'fokus' ? 2 : 3;
  const totalTrials = difficulty === 'santai' ? 16 : difficulty === 'fokus' ? 20 : 24;
  const stepDurationMs = difficulty === 'santai' ? 2800 : difficulty === 'fokus' ? 2300 : 1900;

  const [sequence] = useState<string[]>(() => buildSequence(totalTrials, nStep));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [judgedCount, setJudgedCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [cardProgress, setCardProgress] = useState(100);

  const startRef = useRef(performance.now());
  const stepStartRef = useRef(performance.now());
  const answeredRef = useRef(false);
  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, correctCount: 0, judgedCount: 0, combo: 0 });

  useEffect(() => {
    statsRef.current = { score, correctCount, judgedCount, combo };
  }, [score, correctCount, judgedCount, combo]);

  const finishGame = useCallback(
    (finalScore: number, finalCorrect: number, finalJudged: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const durationMs = Math.max(1000, Math.round(performance.now() - startRef.current));
      const accuracy = finalJudged > 0 ? Math.round((finalCorrect / finalJudged) * 100) : 0;
      soundFX.playComplete();
      onFinish({
        gameId: 'nback',
        difficulty,
        score: Math.round(finalScore * DIFFICULTIES[difficulty].multiplier),
        accuracy,
        durationMs,
        highlights: [
          { label: 'Mode Memori', value: `${nStep}-Back` },
          { label: 'Tebakan Tepat', value: `${finalCorrect} / ${finalJudged}` },
        ],
      });
    },
    [difficulty, nStep, onFinish]
  );

  const advanceIndex = useCallback(
    (nextIdx: number, nextScore: number, nextCorrect: number, nextJudged: number) => {
      if (nextIdx >= totalTrials) {
        finishGame(nextScore, nextCorrect, nextJudged);
        return;
      }
      answeredRef.current = false;
      stepStartRef.current = performance.now();
      setCardProgress(100);
      setIndex(nextIdx);
    },
    [finishGame, totalTrials]
  );

  // Warmup auto-advance for the first nStep items; active countdown for judged items
  useEffect(() => {
    stepStartRef.current = performance.now();
    answeredRef.current = false;

    const timer = window.setInterval(() => {
      if (finishedRef.current) return;
      const elapsed = performance.now() - stepStartRef.current;
      const limit = index < nStep ? 1500 : stepDurationMs;
      const pct = Math.max(0, 100 - (elapsed / limit) * 100);
      setCardProgress(pct);

      if (elapsed >= limit) {
        window.clearInterval(timer);
        if (index < nStep) {
          advanceIndex(index + 1, statsRef.current.score, statsRef.current.correctCount, statsRef.current.judgedCount);
        } else if (!answeredRef.current) {
          // Missed window counts as an error
          answeredRef.current = true;
          soundFX.playError();
          const nextJudged = statsRef.current.judgedCount + 1;
          setJudgedCount(nextJudged);
          setCombo(0);
          setFeedback('wrong');
          window.setTimeout(() => setFeedback(null), 160);
          advanceIndex(index + 1, statsRef.current.score, statsRef.current.correctCount, nextJudged);
        }
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [index, nStep, stepDurationMs, advanceIndex]);

  const accuracy = judgedCount > 0 ? Math.round((correctCount / judgedCount) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Langkah', value: `${index + 1} / ${totalTrials}` },
      { label: 'Mode', value: `${nStep}-Back` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Akurasi', value: `${accuracy}%` },
    ]);
  }, [index, totalTrials, nStep, score, accuracy, difficulty, onHudChange]);

  const handleDecision = useCallback(
    (userSaysMatch: boolean) => {
      if (index < nStep || answeredRef.current || finishedRef.current) return;
      answeredRef.current = true;

      const isActualMatch = sequence[index] === sequence[index - nStep];
      const isRight = userSaysMatch === isActualMatch;

      const nextJudged = judgedCount + 1;
      setJudgedCount(nextJudged);

      let nextScore = score;
      let nextCorrect = correctCount;

      if (isRight) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(nextCombo);
        setCombo(nextCombo);
        nextCorrect += 1;
        setCorrectCount(nextCorrect);
        nextScore += 120 + Math.min(nextCombo, 8) * 15;
        setScore(nextScore);
        setFeedback('correct');
      } else {
        soundFX.playError();
        setCombo(0);
        nextScore = Math.max(0, score - 30);
        setScore(nextScore);
        setFeedback('wrong');
      }

      window.setTimeout(() => {
        setFeedback(null);
        advanceIndex(index + 1, nextScore, nextCorrect, nextJudged);
      }, 170);
    },
    [index, nStep, sequence, judgedCount, score, correctCount, combo, advanceIndex]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleDecision(true);
      } else if (e.key.toLowerCase() === 'b' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleDecision(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDecision]);

  const isWarmup = index < nStep;

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400 block">Instruksi</span>
          <span className="text-base font-bold text-slate-900 dark:text-white">
            {isWarmup
              ? `Hafalkan simbol awal (${index + 1}/${nStep})...`
              : `Apakah simbol ini sama dengan ${nStep} langkah sebelumnya?`}
          </span>
        </div>
        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
          {nStep}-Back
        </span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-8">
        <div
          className="h-full bg-blue-600 dark:bg-blue-500 transition-[width] duration-75"
          style={{ width: `${cardProgress}%` }}
        />
      </div>

      <div
        className={`w-48 h-48 mx-auto rounded-2xl border flex items-center justify-center mb-8 transition-colors duration-150 ${
          feedback === 'correct'
            ? 'border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30'
            : feedback === 'wrong'
              ? 'border-rose-500 bg-rose-50/60 dark:bg-rose-950/30 animate-gentle-shake'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70'
        }`}
      >
        <span className="font-display text-7xl font-bold text-slate-900 dark:text-white select-none">
          {sequence[index]}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          disabled={isWarmup}
          onClick={() => handleDecision(true)}
          className="min-h-[56px] px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-amber-500 hover:bg-amber-50/50 dark:hover:bg-amber-950/20 text-slate-900 dark:text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:border-b active:translate-y-[2px] disabled:opacity-40 cursor-pointer"
        >
          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Cocok (Spasi)</span>
        </button>

        <button
          type="button"
          disabled={isWarmup}
          onClick={() => handleDecision(false)}
          className="min-h-[56px] px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 border-b-[3px] border-b-slate-300 dark:border-b-slate-950 bg-white dark:bg-slate-800 hover:border-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-900 dark:text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:border-b active:translate-y-[2px] disabled:opacity-40 cursor-pointer"
        >
          <X className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span>Berbeda (B)</span>
        </button>
      </div>
    </div>
  );
}
