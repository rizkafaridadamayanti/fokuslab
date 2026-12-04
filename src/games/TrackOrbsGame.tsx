import { useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface TrackOrbsGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface Orb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

type StagePhase = 'SHOW' | 'MOVE' | 'PICK';

function spawnOrbs(total: number, targets: number, speed: number): Orb[] {
  return Array.from({ length: total }, (_, idx) => {
    const angle = Math.random() * Math.PI * 2;
    return {
      id: idx,
      x: 14 + Math.random() * 72,
      y: 16 + Math.random() * 68,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      isTarget: idx < targets,
    };
  });
}

export function TrackOrbsGame({ difficulty, onHudChange, onFinish }: TrackOrbsGameProps) {
  const TOTAL_ROUNDS = 4;
  const baseOrbs = difficulty === 'santai' ? 6 : difficulty === 'fokus' ? 8 : 10;
  const targetCount = difficulty === 'santai' ? 2 : difficulty === 'fokus' ? 3 : 4;
  const speed = difficulty === 'santai' ? 22 : difficulty === 'fokus' ? 32 : 42;

  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<StagePhase>('SHOW');
  const [orbs, setOrbs] = useState<Orb[]>(() => spawnOrbs(baseOrbs, targetCount, speed));
  const [picked, setPicked] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const startedAtRef = useRef(Date.now());
  const orbsRef = useRef(orbs);
  const finishedRef = useRef(false);
  const scoreRef = useRef(0);
  const statsRef = useRef({ hits: 0, attempts: 0 });

  useEffect(() => {
    orbsRef.current = orbs;
  }, [orbs]);

  useEffect(() => {
    scoreRef.current = score;
    statsRef.current = { hits, attempts };
  }, [score, hits, attempts]);

  // Round phase transitions: SHOW (1.8s) -> MOVE (4.2s) -> PICK
  useEffect(() => {
    if (phase === 'SHOW') {
      const t = window.setTimeout(() => setPhase('MOVE'), 1800);
      return () => window.clearTimeout(t);
    }
    if (phase === 'MOVE') {
      const t = window.setTimeout(() => setPhase('PICK'), 4200);
      return () => window.clearTimeout(t);
    }
  }, [phase, round]);

  // Smooth rAF orb movement during MOVE phase
  useEffect(() => {
    if (phase !== 'MOVE') return;
    let rafId = 0;
    let lastTs: number | null = null;

    const tick = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const updated = orbsRef.current.map((orb) => {
        let nx = orb.x + orb.vx * dt;
        let ny = orb.y + orb.vy * dt;
        let nvx = orb.vx;
        let nvy = orb.vy;

        if (nx <= 8 || nx >= 92) {
          nvx = -nvx;
          nx = Math.max(8, Math.min(92, nx));
        }
        if (ny <= 12 || ny >= 88) {
          nvy = -nvy;
          ny = Math.max(12, Math.min(88, ny));
        }
        return { ...orb, x: nx, y: ny, vx: nvx, vy: nvy };
      });

      orbsRef.current = updated;
      setOrbs(updated);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Ronde', value: `${round}/${TOTAL_ROUNDS}` },
      {
        label: 'Status',
        value: phase === 'SHOW' ? 'Hafal!' : phase === 'MOVE' ? 'Lacak...' : `Pilih ${targetCount - picked.length}`,
      },
    ]);
  }, [score, round, phase, picked.length, targetCount, difficulty, onHudChange]);

  const handlePick = (orb: Orb) => {
    if (phase !== 'PICK' || finishedRef.current || picked.includes(orb.id)) return;
    const nextPicked = [...picked, orb.id];
    setPicked(nextPicked);
    setAttempts((a) => a + 1);

    let nextScore = scoreRef.current;
    let nextHits = statsRef.current.hits;

    if (orb.isTarget) {
      soundFX.playCorrect(nextPicked.length);
      nextHits += 1;
      nextScore += 140;
      setHits(nextHits);
      setScore(nextScore);
    } else {
      soundFX.playError();
      nextScore = Math.max(0, nextScore - 50);
      setScore(nextScore);
    }

    if (nextPicked.length >= targetCount) {
      const nextAttempts = statsRef.current.attempts + 1;
      if (round >= TOTAL_ROUNDS) {
        finishedRef.current = true;
        const accuracy = nextAttempts > 0 ? Math.round((nextHits / nextAttempts) * 100) : 0;
        soundFX.playComplete();
        onFinish({
          gameId: 'track',
          difficulty,
          score: Math.round(nextScore * DIFFICULTIES[difficulty].multiplier),
          accuracy,
          durationMs: Date.now() - startedAtRef.current,
          highlights: [
            { label: 'Bola Tepat', value: `${nextHits}/${TOTAL_ROUNDS * targetCount}` },
            { label: 'Ronde Selesai', value: `${TOTAL_ROUNDS}` },
          ],
        });
      } else {
        window.setTimeout(() => {
          setRound((r) => r + 1);
          setPicked([]);
          setOrbs(spawnOrbs(baseOrbs, targetCount, speed + round * 4));
          setPhase('SHOW');
        }, 550);
      }
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-4 text-sm text-slate-600 dark:text-slate-300">
        <span>
          {phase === 'SHOW'
            ? `Perhatikan ${targetCount} bola koral yang menyala!`
            : phase === 'MOVE'
              ? 'Jangan sampai lepas pandangan—bola sedang bergerak!'
              : `Klik ${targetCount - picked.length} bola target yang kamu lacak tadi!`}
        </span>
      </div>

      <div className="relative w-full h-56 sm:h-72 md:h-80 rounded-3xl bg-[#EDF3FE]/85 dark:bg-[#20283D]/90 border-2 border-[#C8D9FB] dark:border-slate-700 overflow-hidden shadow-inner">
        {orbs.map((orb) => {
          const isPicked = picked.includes(orb.id);
          const highlightTarget = phase === 'SHOW' && orb.isTarget;
          const pickedCorrect = isPicked && orb.isTarget;
          const pickedWrong = isPicked && !orb.isTarget;

          return (
            <button
              key={orb.id}
              type="button"
              onClick={() => handlePick(orb)}
              disabled={phase !== 'PICK'}
              aria-label={`Bola ${orb.id + 1}`}
              style={{
                left: `${orb.x}%`,
                top: `${orb.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 shadow-md transition-colors flex items-center justify-center font-bold text-sm ${
                highlightTarget || pickedCorrect
                  ? 'bg-[#D45B43] border-white text-white scale-110'
                  : pickedWrong
                    ? 'bg-rose-400 border-white text-white opacity-70'
                    : 'bg-[#5A7FD1] border-white/90 text-white hover:scale-105'
              } ${phase === 'PICK' && !isPicked ? 'cursor-pointer' : 'cursor-default'}`}
            >
              {highlightTarget || pickedCorrect ? '★' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
