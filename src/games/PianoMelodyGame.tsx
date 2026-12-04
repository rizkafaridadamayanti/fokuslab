import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface PianoMelodyGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const KEYS = [
  { id: 0, note: 'Do', color: 'bg-[#F6B8AA] border-[#DF8B79] text-[#5E2216]' },
  { id: 1, note: 'Re', color: 'bg-[#F8D89C] border-[#E0B361] text-[#593F0F]' },
  { id: 2, note: 'Mi', color: 'bg-[#A7E3CE] border-[#66BA9E] text-[#194A39]' },
  { id: 3, note: 'Sol', color: 'bg-[#B9D1FD] border-[#7FA3EA] text-[#1D3B6E]' },
  { id: 4, note: 'La', color: 'bg-[#D4CBF9] border-[#998CE8] text-[#352B6B]' },
  { id: 5, note: 'Do+', color: 'bg-[#F5C6DF] border-[#DF8DB8] text-[#5E1D40]' },
];

function makeMelody(length: number, keyCount: number): number[] {
  return Array.from({ length }, () => Math.floor(Math.random() * keyCount));
}

export function PianoMelodyGame({ difficulty, onHudChange, onFinish }: PianoMelodyGameProps) {
  const TOTAL_ROUNDS = 5;
  const keyCount = difficulty === 'santai' ? 4 : difficulty === 'fokus' ? 5 : 6;
  const baseLen = difficulty === 'santai' ? 3 : difficulty === 'fokus' ? 4 : 5;

  const [round, setRound] = useState(1);
  const [melody, setMelody] = useState<number[]>(() => makeMelody(baseLen, keyCount));
  const [phase, setPhase] = useState<'DEMO' | 'PLAY'>('DEMO');
  const [activeKey, setActiveKey] = useState<number | null>(null);
  const [userIdx, setUserIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correctNotes, setCorrectNotes] = useState(0);
  const [wrongNotes, setWrongNotes] = useState(0);

  const startedAtRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, correctNotes: 0, wrongNotes: 0 });

  useEffect(() => {
    statsRef.current = { score, correctNotes, wrongNotes };
  }, [score, correctNotes, wrongNotes]);

  const playSequence = useCallback(async (seq: number[]) => {
    setPhase('DEMO');
    for (let i = 0; i < seq.length; i++) {
      await new Promise((r) => window.setTimeout(r, 420));
      if (finishedRef.current) return;
      const k = seq[i];
      setActiveKey(k);
      soundFX.playNote(k);
      await new Promise((r) => window.setTimeout(r, 260));
      setActiveKey(null);
    }
    setUserIdx(0);
    setPhase('PLAY');
  }, []);

  useEffect(() => {
    playSequence(melody);
  }, [melody, playSequence]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Melodi', value: `${round}/${TOTAL_ROUNDS}` },
      { label: 'Giliran', value: phase === 'DEMO' ? 'Dengarkan' : 'Mainkan!' },
    ]);
  }, [score, round, phase, difficulty, onHudChange]);

  const handleKeyPress = (keyId: number) => {
    if (phase !== 'PLAY' || finishedRef.current) return;
    soundFX.playNote(keyId);
    setActiveKey(keyId);
    window.setTimeout(() => setActiveKey(null), 160);

    if (keyId === melody[userIdx]) {
      const nextScore = statsRef.current.score + 70;
      const nextCorrect = statsRef.current.correctNotes + 1;
      setScore(nextScore);
      setCorrectNotes(nextCorrect);

      if (userIdx + 1 >= melody.length) {
        const bonusScore = nextScore + 110;
        setScore(bonusScore);
        if (round >= TOTAL_ROUNDS) {
          finishedRef.current = true;
          const total = nextCorrect + statsRef.current.wrongNotes;
          const accuracy = total > 0 ? Math.round((nextCorrect / total) * 100) : 100;
          soundFX.playComplete();
          onFinish({
            gameId: 'piano',
            difficulty,
            score: Math.round(bonusScore * DIFFICULTIES[difficulty].multiplier),
            accuracy,
            durationMs: Date.now() - startedAtRef.current,
            highlights: [
              { label: 'Melodi Lulus', value: `${TOTAL_ROUNDS}/${TOTAL_ROUNDS}` },
              { label: 'Nada Tepat', value: `${nextCorrect}` },
            ],
          });
        } else {
          const nextRound = round + 1;
          setRound(nextRound);
          window.setTimeout(() => {
            setMelody(makeMelody(baseLen + Math.floor(nextRound / 2), keyCount));
          }, 500);
        }
      } else {
        setUserIdx((u) => u + 1);
      }
    } else {
      soundFX.playError();
      setWrongNotes((w) => w + 1);
      setScore((s) => Math.max(0, s - 40));
      setUserIdx(0);
    }
  };

  const keys = KEYS.slice(0, keyCount);

  return (
    <div className="max-w-xl mx-auto text-center">
      <div className="flex items-center justify-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 mb-6">
        <Volume2 className="w-4 h-4 text-[#3F8A72]" />
        <span>
          {phase === 'DEMO'
            ? 'Perhatikan dan dengarkan urutan tuts yang menyala...'
            : `Ulangi nada ke-${userIdx + 1} dari ${melody.length}!`}
        </span>
      </div>

      <div className="grid grid-cols-3 @xl:grid-cols-6 gap-2.5 @xl:gap-3 max-w-lg mx-auto">
        {keys.map((k) => {
          const lit = activeKey === k.id;
          return (
            <button
              key={k.id}
              type="button"
              disabled={phase === 'DEMO'}
              onClick={() => handleKeyPress(k.id)}
              className={`h-24 @xl:h-36 rounded-2xl border-2 border-b-[5px] @xl:border-b-[6px] font-display text-base @xl:text-lg font-bold flex flex-col items-center justify-end pb-3 @xl:pb-4 transition-all select-none ${
                k.color
              } ${lit ? 'scale-95 brightness-110 ring-4 ring-white shadow-lg' : ''} ${
                phase === 'PLAY' ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-1' : 'cursor-default'
              }`}
            >
              <span>{k.note}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
