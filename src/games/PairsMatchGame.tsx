import { useCallback, useEffect, useRef, useState } from 'react';
import { Anchor, Compass, Feather, Flame, Leaf, Moon, Mountain, Shield, Star, Sun } from 'lucide-react';
import { DIFFICULTIES } from '../data/gamesCatalog';
import { DifficultyLevel, GameResultPayload } from '../types/game';
import { soundFX } from '../utils/sound';

interface PairsMatchGameProps {
  difficulty: DifficultyLevel;
  onHudChange: (items: Array<{ label: string; value: string }>) => void;
  onFinish: (result: GameResultPayload) => void;
}

const SYMBOL_ICONS = [Leaf, Sun, Mountain, Star, Flame, Compass, Anchor, Shield, Feather, Moon];

interface CardItem {
  id: number;
  pairId: number;
  flipped: boolean;
  matched: boolean;
}

function buildDeck(pairCount: number): CardItem[] {
  const list: CardItem[] = [];
  for (let p = 0; p < pairCount; p++) {
    list.push({ id: p * 2, pairId: p, flipped: false, matched: false });
    list.push({ id: p * 2 + 1, pairId: p, flipped: false, matched: false });
  }
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function PairsMatchGame({ difficulty, onHudChange, onFinish }: PairsMatchGameProps) {
  const pairCount = difficulty === 'santai' ? 6 : difficulty === 'fokus' ? 8 : 10;
  const colsClass = difficulty === 'ekstrem' ? 'grid-cols-5 max-w-xl' : 'grid-cols-4 max-w-md';

  const [cards, setCards] = useState<CardItem[]>(() => buildDeck(pairCount));
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startRef = useRef(performance.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!finishedRef.current) {
        setElapsedMs(performance.now() - startRef.current);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, []);

  const accuracy = moves > 0 ? Math.min(100, Math.round((matchedPairs / moves) * 100)) : 100;

  useEffect(() => {
    onHudChange([
      { label: 'Pasangan', value: `${matchedPairs} / ${pairCount}` },
      { label: 'Langkah', value: `${moves}` },
      { label: 'Waktu', value: `${(elapsedMs / 1000).toFixed(1)} dtk` },
    ]);
  }, [matchedPairs, pairCount, moves, elapsedMs, onHudChange]);

  const handleFlip = useCallback(
    (idx: number) => {
      if (locked || finishedRef.current) return;
      const target = cards[idx];
      if (!target || target.flipped || target.matched) return;

      soundFX.playTap();
      const updated = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
      const nextOpen = [...openIndices, idx];
      setCards(updated);
      setOpenIndices(nextOpen);

      if (nextOpen.length === 2) {
        setLocked(true);
        const nextMoves = moves + 1;
        setMoves(nextMoves);
        const [firstIdx, secondIdx] = nextOpen;
        const firstCard = updated[firstIdx];
        const secondCard = updated[secondIdx];

        if (firstCard.pairId === secondCard.pairId) {
          const nextMatched = matchedPairs + 1;
          soundFX.playCorrect(nextMatched);
          window.setTimeout(() => {
            setCards((prev) =>
              prev.map((c, i) =>
                i === firstIdx || i === secondIdx ? { ...c, matched: true } : c
              )
            );
            setMatchedPairs(nextMatched);
            setOpenIndices([]);
            setLocked(false);

            if (nextMatched === pairCount && !finishedRef.current) {
              finishedRef.current = true;
              const finalDuration = Math.max(1000, Math.round(performance.now() - startRef.current));
              const finalAccuracy = Math.min(100, Math.round((pairCount / nextMoves) * 100));
              const speedBonus = Math.max(0.5, Math.min(2.0, (pairCount * 5) / (finalDuration / 1000)));
              const rawScore = pairCount * 180 * speedBonus * (finalAccuracy / 100);
              soundFX.playComplete();
              onFinish({
                gameId: 'pairs',
                difficulty,
                score: Math.round(rawScore * DIFFICULTIES[difficulty].multiplier),
                accuracy: finalAccuracy,
                durationMs: finalDuration,
                highlights: [
                  { label: 'Total Langkah', value: `${nextMoves}` },
                  { label: 'Pasangan', value: `${pairCount}` },
                ],
              });
            }
          }, 220);
        } else {
          window.setTimeout(() => {
            setCards((prev) =>
              prev.map((c, i) =>
                i === firstIdx || i === secondIdx ? { ...c, flipped: false } : c
              )
            );
            setOpenIndices([]);
            setLocked(false);
          }, 600);
        }
      }
    },
    [cards, locked, openIndices, moves, matchedPairs, pairCount, difficulty, onFinish]
  );

  return (
    <div className="max-w-xl mx-auto">
      <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="text-sm text-slate-600 dark:text-slate-300">
          Buka dua kartu dan cocokkan semua {pairCount} pasangan simbol!
        </span>
        <span className="font-mono-num text-xs text-slate-500">Efisiensi {accuracy}%</span>
      </div>

      <div className={`grid ${colsClass} gap-3 mx-auto`}>
        {cards.map((card, idx) => {
          const IconComp = SYMBOL_ICONS[card.pairId % SYMBOL_ICONS.length];
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              disabled={revealed || locked}
              onClick={() => handleFlip(idx)}
              aria-label={revealed ? `Simbol ${card.pairId + 1}` : `Kartu tertutup ${idx + 1}`}
              className={`aspect-square min-h-[54px] rounded-2xl border-2 transition-all duration-150 flex items-center justify-center cursor-pointer ${
                card.matched
                  ? 'bg-emerald-100/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                  : revealed
                    ? 'bg-white dark:bg-slate-800 border-[#8FB3FA] text-[#5A7EC8] dark:text-[#9BB8FA]'
                    : 'bg-slate-100/90 dark:bg-slate-800 border-slate-200 dark:border-slate-700 border-b-4 hover:border-[#8FB3FA] active:border-b-2 active:translate-y-0.5'
              }`}
            >
              {revealed ? (
                <IconComp className="w-7 h-7" strokeWidth={2.2} />
              ) : (
                <span className="w-3 h-3 rounded-sm bg-slate-400/60 dark:bg-slate-600" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
