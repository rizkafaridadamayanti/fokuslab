import { useEffect, useRef, useState } from 'react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface TypingSprintGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const EASY_WORDS = [
  'kopi', 'awan', 'senja', 'segar', 'fokus', 'fajar', 'angin', 'hujan',
  'taman', 'bintang', 'damai', 'cerah', 'riang', 'pulau', 'karya', 'jernih',
];

const MEDIUM_WORDS = [
  'semangat', 'pelangi', 'cahaya', 'kreatif', 'istirahat', 'pikiran',
  'seimbang', 'inspirasi', 'tangkas', 'konsisten', 'meluncur', 'harmoni',
];

const HARD_PHRASES = [
  'otak segar', 'mata jeli', 'fokus penuh', 'gerak kilat', 'napas tenang',
  'ide cemerlang', 'tempo cepat', 'energi pagi', 'pikiran jernih', 'kunci sukses',
];

function pickPrompt(difficulty: DifficultyLevel, prev: string): string {
  const pool = difficulty === 'santai' ? EASY_WORDS : difficulty === 'fokus' ? MEDIUM_WORDS : HARD_PHRASES;
  const filtered = pool.filter((w) => w !== prev);
  return filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
}

export function TypingSprintGame({ difficulty, onHudChange, onFinish }: TypingSprintGameProps) {
  const TOTAL_SECONDS = 45;
  const [timeLeft, setTimeLeft] = useState(TOTAL_SECONDS);
  const [prompt, setPrompt] = useState(() => pickPrompt(difficulty, ''));
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState(0);
  const [wordsDone, setWordsDone] = useState(0);
  const [correctChars, setCorrectChars] = useState(0);
  const [errorChars, setErrorChars] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shake, setShake] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const finishedRef = useRef(false);
  const statsRef = useRef({ score: 0, wordsDone: 0, correctChars: 0, errorChars: 0 });

  useEffect(() => {
    statsRef.current = { score, wordsDone, correctChars, errorChars };
  }, [score, wordsDone, correctChars, errorChars]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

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
    const totalChars = s.correctChars + s.errorChars;
    const accuracy = totalChars > 0 ? Math.round((s.correctChars / totalChars) * 100) : 0;
    const kpm = Math.round((s.correctChars / 5) / (TOTAL_SECONDS / 60));
    soundFX.playComplete();
    onFinish({
      gameId: 'typing',
      difficulty,
      score: Math.round(s.score * DIFFICULTIES[difficulty].multiplier),
      accuracy,
      durationMs: TOTAL_SECONDS * 1000,
      highlights: [
        { label: 'Kata Selesai', value: `${s.wordsDone}` },
        { label: 'Kecepatan', value: `${kpm} KPM` },
      ],
    });
  }, [timeLeft, difficulty, onFinish]);

  useEffect(() => {
    onHudChange([
      { label: 'Skor', value: `${Math.round(score * DIFFICULTIES[difficulty].multiplier)}` },
      { label: 'Kata', value: `${wordsDone}` },
      { label: 'Sisa Waktu', value: `${timeLeft} dtk` },
    ]);
  }, [score, wordsDone, timeLeft, difficulty, onHudChange]);

  const handleInputChange = (val: string) => {
    if (finishedRef.current) return;
    const normalized = val.toLowerCase();
    const expectedPrefix = prompt.slice(0, normalized.length);

    if (normalized === expectedPrefix) {
      if (normalized.length > typed.length) {
        soundFX.playTap();
        setCorrectChars((c) => c + 1);
      }
      setTyped(normalized);

      if (normalized === prompt) {
        const nextCombo = combo + 1;
        soundFX.playCorrect(Math.min(nextCombo + 1, 10));
        setCombo(nextCombo);
        setWordsDone((w) => w + 1);
        setScore((s) => s + 110 + prompt.length * 10 + Math.min(nextCombo, 8) * 15);
        setTyped('');
        setPrompt((prev) => pickPrompt(difficulty, prev));
      }
    } else {
      soundFX.playError();
      setCombo(0);
      setErrorChars((e) => e + 1);
      setShake(true);
      window.setTimeout(() => setShake(false), 180);
    }
  };

  const totalChars = correctChars + errorChars;
  const accuracy = totalChars > 0 ? Math.round((correctChars / totalChars) * 100) : 100;

  return (
    <div
      className="max-w-xl mx-auto"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Ketik kata yang tampil secepat dan setepat mungkin!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Akurasi {accuracy}%</span>
      </div>

      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-7">
        <div
          className="h-full bg-[#48967D] transition-[width] duration-1000 linear"
          style={{ width: `${(timeLeft / TOTAL_SECONDS) * 100}%` }}
        />
      </div>

      <div
        className={`rounded-3xl border-2 border-[#C2E3D6] dark:border-slate-700 bg-[#EAF6F1] dark:bg-[#203531] p-8 text-center mb-6 shadow-sm ${
          shake ? 'animate-gentle-shake' : ''
        }`}
      >
        <div className="text-xs font-bold tracking-wide text-[#3F8A72] dark:text-[#86D3BA] mb-3">
          Kombo {combo}×
        </div>
        <div className="font-mono-num text-3xl sm:text-4xl font-bold tracking-wider flex flex-wrap justify-center gap-0.5 select-none">
          {prompt.split('').map((ch, idx) => {
            const isTyped = idx < typed.length;
            const isCursor = idx === typed.length;
            return (
              <span
                key={`${prompt}-${idx}`}
                className={`px-0.5 rounded transition-colors ${
                  isTyped
                    ? 'text-[#3F8A72] dark:text-[#86D3BA]'
                    : isCursor
                      ? 'text-[#2B2A33] dark:text-white underline decoration-[#D45B43] decoration-[3px] underline-offset-4'
                      : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            );
          })}
        </div>
      </div>

      <div className="max-w-sm mx-auto">
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Ketik di sini..."
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-label="Kolom ketik kata"
          className="w-full px-5 py-3.5 rounded-2xl border-2 border-[#EAE3DA] dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono-num text-lg font-semibold text-[#2B2A33] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#48967D]"
        />
      </div>
    </div>
  );
}
