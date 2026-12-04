import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface RhythmTapGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

export function RhythmTapGame({ difficulty, onHudChange, onFinish }: RhythmTapGameProps) {
  const TOTAL_SECONDS = 35;
  const baseZoneWidth = difficulty === 'santai' ? 28 : difficulty === 'fokus' ? 20 : 15;
  const baseSpeed = difficulty === 'santai' ? 58 : difficulty === 'fokus' ? 82 : 112;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [cursorPos, setCursorPos] = useState(10);
  const [zoneCenter, setZoneCenter] = useState(50);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'perfect' | 'good' | 'miss' } | null>(null);

  const posRef = useRef(10);
  const dirRef = useRef(1);
  const lastFrameRef = useRef<number | null>(null);
  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, hits: 0, perfects: 0, misses: 0, bestCombo: 0 });
  const comboRef = useRef(0);
  const zoneCenterRef = useRef(50);

  useEffect(() => {
    statsRef.current = { score, hits, perfects, misses, bestCombo };
  }, [score, hits, perfects, misses, bestCombo]);

  useEffect(() => {
    comboRef.current = combo;
  }, [combo]);

  useEffect(() => {
    zoneCenterRef.current = zoneCenter;
  }, [zoneCenter]);

  // Countdown timer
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
    const total = s.hits + s.misses;
    const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'rhythm',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Ketukan Pas', value: `${s.hits} (${s.perfects} sempurna)` },
        { label: 'Kombo Terbaik', value: `${s.bestCombo}×` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  // 60fps needle sweep
  useEffect(() => {
    let rafId = 0;
    const step = (ts: number) => {
      if (finishedRef.current) return;
      if (lastFrameRef.current === null) {
        lastFrameRef.current = ts;
      }
      const dt = Math.min(0.05, (ts - lastFrameRef.current) / 1000);
      lastFrameRef.current = ts;

      const speedBoost = Math.min(48, comboRef.current * 3.5);
      const speed = baseSpeed + speedBoost;

      let next = posRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      posRef.current = next;
      setCursorPos(next);

      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [baseSpeed]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kombo', value: `${combo}×` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, combo, timeLeft, difficulty, onHudChange]);

  const handleTap = useCallback(() => {
    if (finishedRef.current) return;
    const distance = Math.abs(posRef.current - zoneCenterRef.current);
    const halfZone = baseZoneWidth / 2;
    const perfectRadius = halfZone * 0.42;

    if (distance <= perfectRadius) {
      const nextCombo = comboRef.current + 1;
      soundFX.playCorrect(Math.min(nextCombo + 2, 12));
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHits((h) => h + 1);
      setPerfects((p) => p + 1);
      setScore((s) => s + 140 + Math.min(nextCombo, 10) * 18);
      setFeedback({ text: 'Sempurna!', tone: 'perfect' });
      if (difficulty !== 'santai') {
        setZoneCenter(24 + Math.round(Math.random() * 52));
      }
    } else if (distance <= halfZone) {
      const nextCombo = comboRef.current + 1;
      soundFX.playCorrect(Math.min(nextCombo, 10));
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setHits((h) => h + 1);
      setScore((s) => s + 85 + Math.min(nextCombo, 10) * 10);
      setFeedback({ text: 'Tepat!', tone: 'good' });
      if (difficulty === 'ekstrem') {
        setZoneCenter(22 + Math.round(Math.random() * 56));
      }
    } else {
      soundFX.playError();
      setCombo(0);
      setMisses((m) => m + 1);
      setFeedback({ text: 'Meleset!', tone: 'miss' });
    }
  }, [baseZoneWidth, difficulty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap]);

  const totalAttempts = hits + misses;
  const accuracy = totalAttempts > 0 ? Math.round((hits / totalAttempts) * 100) : 100;

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Tekan <strong className="text-[#4F74C4] dark:text-[#96B7FA]">Spasi</strong> atau klik tombol saat jarum masuk zona target!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-8">
        <div
          className="h-full bg-[#5A7FD1] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      {/* Feedback Display */}
      <div className="h-9 flex items-center justify-center mb-4">
        {feedback ? (
          <span
            className={`font-display text-2xl font-bold ${
              feedback.tone === 'perfect'
                ? 'text-[#3F8A72] dark:text-[#86D3BA]'
                : feedback.tone === 'good'
                  ? 'text-[#4F74C4] dark:text-[#96B7FA]'
                  : 'text-[#D45B43] dark:text-[#F29682]'
            }`}
          >
            {feedback.text}
          </span>
        ) : (
          <span className="text-sm text-slate-400">Siapkan matamu & ketuk tepat di zona biru...</span>
        )}
      </div>

      {/* Timing Sweep Bar */}
      <div className="relative h-20 rounded-2xl bg-[#EDF3FE] dark:bg-[#232D47] border-2 border-[#C8D9FB] dark:border-slate-700 overflow-hidden mb-8 shadow-inner">
        {/* Sweet Spot Target Zone */}
        <div
          className="absolute top-0 bottom-0 bg-[#9BB8FA]/45 dark:bg-[#5A7FD1]/45 border-x-2 border-[#5A7FD1] transition-all duration-200"
          style={{
            left: `${zoneCenter - baseZoneWidth / 2}%`,
            width: `${baseZoneWidth}%`,
          }}
        >
          {/* Dead Center Perfect Core */}
          <div className="mx-auto w-[42%] h-full bg-[#48967D]/35 dark:bg-[#86D3BA]/35 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-[#214B3D] dark:text-white opacity-70" />
          </div>
        </div>

        {/* Sweeping Needle Marker */}
        <div
          className="absolute top-2 bottom-2 w-3 -ml-1.5 rounded-full bg-[#D45B43] border-2 border-white dark:border-slate-900 shadow-md will-change-transform"
          style={{ left: `${cursorPos}%` }}
        />
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleTap}
          className="w-full sm:w-72 py-4 rounded-2xl bg-[#5A7FD1] hover:bg-[#4B70C2] border-b-4 border-[#3F5EA6] text-white font-display text-xl font-bold shadow-sm transition-all active:border-b active:translate-y-0.5 cursor-pointer"
        >
          Ketuk Sekarang!
        </button>
      </div>
    </div>
  );
}
