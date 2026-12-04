import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, SkipForward } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface WordScrambleGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

interface WordEntry {
  word: string;
  hint: string;
}

const WORD_BANK: Record<DifficultyLevel, WordEntry[]> = {
  santai: [
    { word: 'BUKU', hint: 'Bacaan' },
    { word: 'KOPI', hint: 'Minuman hangat' },
    { word: 'MEJA', hint: 'Perabot kerja' },
    { word: 'AWAN', hint: 'Di langit' },
    { word: 'DAUN', hint: 'Bagian pohon' },
    { word: 'JAMU', hint: 'Minuman tradisional' },
    { word: 'PENA', hint: 'Alat tulis' },
    { word: 'ROTI', hint: 'Sarapan' },
    { word: 'KACA', hint: 'Benda bening' },
    { word: 'KAYU', hint: 'Bahan meja' },
  ],
  fokus: [
    { word: 'FOKUS', hint: 'Pusat perhatian' },
    { word: 'CERAH', hint: 'Cuaca terang' },
    { word: 'SEGAR', hint: 'Tidak mengantuk' },
    { word: 'LAMPU', hint: 'Penerang ruangan' },
    { word: 'PINTU', hint: 'Akses masuk' },
    { word: 'KERTAS', hint: 'Media menulis' },
    { word: 'LAYAR', hint: 'Bagian monitor' },
    { word: 'LOGIKA', hint: 'Pola pikir' },
    { word: 'TEPAT', hint: 'Akurat' },
    { word: 'SANTAI', hint: 'Tidak tegang' },
  ],
  ekstrem: [
    { word: 'KREATIF', hint: 'Penuh ide baru' },
    { word: 'MEMORI', hint: 'Daya ingat' },
    { word: 'STRATEGI', hint: 'Rencana matang' },
    { word: 'KOMPUTER', hint: 'Perangkat kerja' },
    { word: 'SEMANGAT', hint: 'Energi positif' },
    { word: 'PRODUKTIF', hint: 'Menghasilkan karya' },
    { word: 'INOVASI', hint: 'Pembaruan' },
    { word: 'REFLEKSI', hint: 'Penyegaran diri' },
    { word: 'TANGKAS', hint: 'Cepat & sigap' },
    { word: 'KONSEN', hint: 'Fokus penuh' },
  ],
};

function scrambleLetters(word: string): string[] {
  const letters = word.split('');
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    if (letters.join('') !== word) break;
  }
  return letters;
}

function pickWord(difficulty: DifficultyLevel, exclude?: string): { entry: WordEntry; tiles: string[] } {
  const pool = WORD_BANK[difficulty].filter((item) => item.word !== exclude);
  const entry = pool[Math.floor(Math.random() * pool.length)] || WORD_BANK[difficulty][0];
  return { entry, tiles: scrambleLetters(entry.word) };
}

export function WordScrambleGame({ difficulty, onHudChange, onFinish }: WordScrambleGameProps) {
  const TOTAL_SECONDS = 45;

  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [current, setCurrent] = useState(() => pickWord(difficulty));
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [solvedWords, setSolvedWords] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const statsRef = useRef({ score: 0, solvedWords: 0, attempts: 0 });
  const finishedRef = useRef(false);

  useEffect(() => {
    statsRef.current = { score, solvedWords, attempts };
  }, [score, solvedWords, attempts]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeLeft > 0 || finishedRef.current) return;
    finishedRef.current = true;
    const s = statsRef.current;
    const accuracy = s.attempts > 0 ? Math.round((s.solvedWords / s.attempts) * 100) : 0;
    soundFX.playComplete();
    onFinish({
      gameId: 'scramble',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Kata Tersusun', value: `${s.solvedWords}` },
        { label: 'Level Kata', value: DIFFICULTIES[difficulty].label },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  const accuracy = attempts > 0 ? Math.round((solvedWords / attempts) * 100) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Kata Benar', value: `${solvedWords}` },
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [solvedWords, score, timeLeft, difficulty, onHudChange]);

  const handleSelectTile = useCallback(
    (tileIdx: number) => {
      if (finishedRef.current || usedIndices.includes(tileIdx)) return;

      soundFX.playTap();
      const nextUsed = [...usedIndices, tileIdx];
      setUsedIndices(nextUsed);

      if (nextUsed.length === current.entry.word.length) {
        const formed = nextUsed.map((i) => current.tiles[i]).join('');
        setAttempts((a) => a + 1);

        if (formed === current.entry.word) {
          soundFX.playCorrect(solvedWords + 1);
          setSolvedWords((prev) => prev + 1);
          setScore((prev) => prev + current.entry.word.length * 40);
          setFeedback('correct');
          window.setTimeout(() => {
            setFeedback(null);
            setCurrent((prev) => pickWord(difficulty, prev.entry.word));
            setUsedIndices([]);
          }, 220);
        } else {
          soundFX.playError();
          setFeedback('wrong');
          window.setTimeout(() => {
            setFeedback(null);
            setUsedIndices([]);
          }, 280);
        }
      }
    },
    [usedIndices, current, solvedWords, difficulty]
  );

  const handleSkip = () => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    setUsedIndices([]);
    setCurrent((prev) => pickWord(difficulty, prev.entry.word));
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Petunjuk: <strong className="text-slate-900 dark:text-white">{current.entry.hint}</strong>
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-6">
        <div
          className="h-full bg-[#8FB3FA] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      {/* Answer Slots */}
      <div
        className={`flex flex-wrap justify-center gap-2 p-5 rounded-2xl border-2 mb-6 transition-colors ${
          feedback === 'correct'
            ? 'border-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30'
            : feedback === 'wrong'
              ? 'border-rose-300 bg-rose-50/80 dark:bg-rose-950/30 animate-gentle-shake'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60'
        }`}
      >
        {current.entry.word.split('').map((_, slotIdx) => {
          const tileIdx = usedIndices[slotIdx];
          const letter = tileIdx !== undefined ? current.tiles[tileIdx] : '';
          return (
            <div
              key={slotIdx}
              className={`w-11 h-12 rounded-xl border-2 flex items-center justify-center font-display text-xl font-bold ${
                letter
                  ? 'bg-white dark:bg-slate-900 border-[#8FB3FA] text-slate-800 dark:text-white'
                  : 'bg-white/50 dark:bg-slate-900/50 border-dashed border-slate-300 dark:border-slate-700 text-transparent'
              }`}
            >
              {letter || '_'}
            </div>
          );
        })}
      </div>

      {/* Scrambled Letter Tiles */}
      <div className="flex flex-wrap justify-center gap-2.5 mb-6">
        {current.tiles.map((char, idx) => {
          const isUsed = usedIndices.includes(idx);
          return (
            <button
              key={`${char}-${idx}`}
              type="button"
              disabled={isUsed}
              onClick={() => handleSelectTile(idx)}
              className={`w-12 h-12 rounded-xl border-2 font-display text-xl font-bold transition-all cursor-pointer ${
                isUsed
                  ? 'opacity-25 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 cursor-default'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 border-b-4 hover:border-[#8FB3FA] active:border-b-2 active:translate-y-0.5 text-slate-800 dark:text-white'
              }`}
            >
              {char}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setUsedIndices([])}
          disabled={usedIndices.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Huruf</span>
        </button>
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>Lewati Kata</span>
        </button>
      </div>
    </div>
  );
}
