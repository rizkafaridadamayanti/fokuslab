import { useState } from 'react';
import { GameId } from '../types/game';
import {
  ArrowLeftRight,
  Brain,
  CheckCheck,
  Compass,
  Eye,
  FlipHorizontal,
  Grid3X3,
  Keyboard,
  Layers,
  Link2,
  ListOrdered,
  Music,
  Orbit,
  Palette,
  Piano,
  Plus,
  Scale,
  SearchX,
  Shuffle,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  Split,
  Target,
  TrafficCone,
  Type,
  Zap,
} from 'lucide-react';

interface GameIconProps {
  gameId: GameId;
  src?: string;
  alt: string;
  className?: string;
}

const FALLBACK_ICON_MAP: Record<GameId, typeof Grid3X3> = {
  schulte: Grid3X3,
  stroop: Sparkles,
  memory: Layers,
  nback: Brain,
  math: Plus,
  anomaly: Eye,
  reaction: Zap,
  simon: Music,
  pairs: Shuffle,
  scramble: Type,
  path: Compass,
  whack: Target,
  rhythm: SlidersHorizontal,
  sort: Split,
  sequence: ListOrdered,
  typing: Keyboard,
  track: Orbit,
  arrow: ArrowLeftRight,
  compare: Scale,
  ruleflip: TrafficCone,
  mirror: FlipHorizontal,
  echo: Sparkles,
  piano: Piano,
  chain: Link2,
  gradasi: Palette,
  truesalah: CheckCheck,
  simbolhilang: SearchX,
  polaangka: Sigma,
};

function VoxelSvgIcon({ gameId }: { gameId: GameId }) {
  switch (gameId) {
    case 'reaction':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="20" y="18" width="56" height="60" rx="14" fill="#F9DFD4" />
          <rect x="24" y="20" width="48" height="52" rx="12" fill="#FFFFFF" />
          <polygon points="52,24 34,52 47,52 43,70 62,44 49,44" fill="#E47A64" />
          <polygon points="52,24 49,44 62,44" fill="#F3A796" />
        </svg>
      );
    case 'simon':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="16" width="29" height="29" rx="7" fill="#F19885" />
          <rect x="51" y="16" width="29" height="29" rx="7" fill="#8EAEEB" />
          <rect x="16" y="51" width="29" height="29" rx="7" fill="#8CD2B9" />
          <rect x="51" y="51" width="29" height="29" rx="7" fill="#A9A2EA" />
          <circle cx="48" cy="48" r="10" fill="#FFFDFB" />
        </svg>
      );
    case 'pairs':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="24" width="38" height="48" rx="8" fill="#A9A2EA" />
          <rect x="22" y="30" width="26" height="36" rx="5" fill="#EDEAFD" />
          <rect x="42" y="18" width="38" height="48" rx="8" fill="#7D76D6" />
          <rect x="48" y="24" width="26" height="36" rx="5" fill="#FFFFFF" />
          <rect x="55" y="36" width="12" height="12" rx="3" fill="#8E87E2" />
        </svg>
      );
    case 'scramble':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="30" width="28" height="28" rx="7" fill="#FFFFFF" stroke="#EBC9BD" strokeWidth="2.5" />
          <rect x="34" y="20" width="28" height="28" rx="7" fill="#E47A64" />
          <rect x="54" y="40" width="28" height="28" rx="7" fill="#FCEBE4" stroke="#E9A896" strokeWidth="2.5" />
          <text x="48" y="40" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="bold" fontFamily="monospace">A</text>
          <text x="68" y="59" textAnchor="middle" fill="#8A3E30" fontSize="15" fontWeight="bold" fontFamily="monospace">Z</text>
        </svg>
      );
    case 'path':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="58" width="20" height="20" rx="5" fill="#87A6E3" />
          <rect x="38" y="58" width="20" height="20" rx="5" fill="#B5CAF2" />
          <rect x="38" y="36" width="20" height="20" rx="5" fill="#87A6E3" />
          <rect x="60" y="36" width="20" height="20" rx="5" fill="#B5CAF2" />
          <rect x="60" y="14" width="20" height="20" rx="5" fill="#5A7FD1" />
          <circle cx="70" cy="24" r="4" fill="#FFFFFF" />
        </svg>
      );
    case 'rhythm':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="12" y="34" width="72" height="28" rx="10" fill="#DDE8FC" />
          <rect x="34" y="34" width="28" height="28" rx="6" fill="#9BB8FA" />
          <rect x="44" y="22" width="8" height="52" rx="4" fill="#D45B43" />
          <circle cx="48" cy="48" r="5" fill="#FFFFFF" />
        </svg>
      );
    case 'sort':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="30" width="28" height="36" rx="8" fill="#F4A593" />
          <rect x="54" y="30" width="28" height="36" rx="8" fill="#9BB8FA" />
          <rect x="31" y="22" width="34" height="44" rx="9" fill="#FFFFFF" stroke="#EBC9BD" strokeWidth="2.5" />
          <polygon points="40,44 46,38 46,50" fill="#D45B43" />
          <polygon points="56,44 50,38 50,50" fill="#5A7FD1" />
        </svg>
      );
    case 'sequence':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="16" width="28" height="28" rx="7" fill="#6F68CE" />
          <rect x="52" y="16" width="28" height="28" rx="7" fill="#D4CBF9" />
          <rect x="16" y="52" width="28" height="28" rx="7" fill="#EAE5FC" />
          <rect x="52" y="52" width="28" height="28" rx="7" fill="#A9A2EA" />
          <text x="30" y="36" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="bold" fontFamily="monospace">1</text>
          <text x="66" y="36" textAnchor="middle" fill="#352F66" fontSize="16" fontWeight="bold" fontFamily="monospace">2</text>
          <text x="66" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="bold" fontFamily="monospace">3</text>
        </svg>
      );
    case 'typing':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="28" width="68" height="40" rx="10" fill="#CFEFE3" stroke="#8CD2B9" strokeWidth="2.5" />
          <rect x="22" y="36" width="12" height="10" rx="3" fill="#FFFFFF" />
          <rect x="38" y="36" width="12" height="10" rx="3" fill="#48967D" />
          <rect x="54" y="36" width="12" height="10" rx="3" fill="#FFFFFF" />
          <rect x="26" y="52" width="44" height="8" rx="4" fill="#48967D" />
        </svg>
      );
    case 'track':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <circle cx="32" cy="34" r="12" fill="#D45B43" />
          <circle cx="64" cy="36" r="11" fill="#8EAEEB" />
          <circle cx="48" cy="64" r="12" fill="#5A7FD1" />
          <path d="M32 46 Q42 54 48 52" stroke="#9BB8FA" strokeWidth="3" fill="none" strokeDasharray="4 4" />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="12" y="28" width="72" height="40" rx="12" fill="#E3ECFD" />
          <polygon points="26,48 36,38 36,58" fill="#8EAEEB" />
          <polygon points="56,48 44,36 44,60" fill="#D45B43" />
          <polygon points="62,48 72,38 72,58" fill="#8EAEEB" />
        </svg>
      );
    case 'compare':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="24" width="30" height="48" rx="9" fill="#F9DFD4" stroke="#E9A896" strokeWidth="2" />
          <rect x="52" y="24" width="30" height="48" rx="9" fill="#DCE8FD" stroke="#9BB8FA" strokeWidth="2" />
          <text x="29" y="54" textAnchor="middle" fill="#C84E37" fontSize="18" fontWeight="bold">&gt;</text>
          <text x="67" y="54" textAnchor="middle" fill="#4F74C4" fontSize="18" fontWeight="bold">&lt;</text>
        </svg>
      );
    case 'ruleflip':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="20" y="20" width="56" height="56" rx="16" fill="#A7E3CE" stroke="#66BA9E" strokeWidth="3" />
          <polygon points="48,30 53,42 66,42 55,50 59,62 48,54 37,62 41,50 30,42 43,42" fill="#FFFFFF" />
        </svg>
      );
    case 'mirror':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="24" width="24" height="20" rx="5" fill="#6F68CE" />
          <rect x="16" y="50" width="24" height="20" rx="5" fill="#D4CBF9" />
          <line x1="48" y1="18" x2="48" y2="78" stroke="#8E86E3" strokeWidth="3" strokeDasharray="5 4" />
          <rect x="56" y="24" width="24" height="20" rx="5" fill="#48967D" />
          <rect x="56" y="50" width="24" height="20" rx="5" fill="#EAE5FC" />
        </svg>
      );
    case 'echo':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="18" y="18" width="26" height="26" rx="7" fill="#D4CBF9" />
          <rect x="52" y="18" width="26" height="26" rx="7" fill="#EAE5FC" />
          <rect x="18" y="52" width="26" height="26" rx="7" fill="#EAE5FC" />
          <rect x="52" y="52" width="26" height="26" rx="7" fill="#6F68CE" />
          <circle cx="65" cy="65" r="6" fill="#FFFFFF" />
        </svg>
      );
    case 'piano':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="24" width="14" height="48" rx="5" fill="#F6B8AA" />
          <rect x="32" y="24" width="14" height="48" rx="5" fill="#F8D89C" />
          <rect x="50" y="24" width="14" height="48" rx="5" fill="#A7E3CE" />
          <rect x="68" y="24" width="14" height="48" rx="5" fill="#B9D1FD" />
        </svg>
      );
    case 'chain':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="34" width="32" height="28" rx="8" fill="#8CD2B9" />
          <rect x="50" y="34" width="32" height="28" rx="8" fill="#48967D" />
          <line x1="38" y1="48" x2="58" y2="48" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'gradasi':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="16" width="28" height="28" rx="6" fill="#5A7FD1" />
          <rect x="52" y="16" width="28" height="28" rx="6" fill="#5A7FD1" />
          <rect x="16" y="52" width="28" height="28" rx="6" fill="#5A7FD1" />
          <rect x="52" y="52" width="28" height="28" rx="6" fill="#9BB8FA" />
        </svg>
      );
    case 'truesalah':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="12" y="24" width="34" height="48" rx="9" fill="#CFEFE3" />
          <path d="M20 48 l8 8 l14 -16" stroke="#28967B" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="50" y="24" width="34" height="48" rx="9" fill="#F9DFD4" />
          <path d="M58 38 l18 18 M76 38 l-18 18" stroke="#D45B43" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'simbolhilang':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="16" y="16" width="24" height="24" rx="6" fill="#A9A2EA" />
          <rect x="48" y="16" width="24" height="24" rx="6" fill="#D4CBF9" />
          <rect x="16" y="48" width="24" height="24" rx="6" fill="#D4CBF9" />
          <rect x="48" y="48" width="24" height="24" rx="6" fill="none" stroke="#6F68CE" strokeWidth="2.5" strokeDasharray="5 4" />
        </svg>
      );
    case 'polaangka':
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <rect x="14" y="20" width="16" height="16" rx="4" fill="#8CD2B9" />
          <rect x="34" y="32" width="16" height="16" rx="4" fill="#48967D" />
          <rect x="54" y="44" width="16" height="16" rx="4" fill="#28967B" />
          <path d="M68 58 l10 -10 M78 48 l-1 9 M78 48 l-9 1" stroke="#176451" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'whack':
    default:
      return (
        <svg viewBox="0 0 96 96" className="w-full h-full p-3" aria-hidden="true">
          <ellipse cx="48" cy="68" rx="30" ry="10" fill="#CFEADF" />
          <rect x="30" y="28" width="36" height="36" rx="9" fill="#6BB69C" />
          <rect x="30" y="24" width="36" height="10" rx="5" fill="#92D6BE" />
          <rect x="38" y="40" width="6" height="6" rx="1.5" fill="#FFFFFF" />
          <rect x="52" y="40" width="6" height="6" rx="1.5" fill="#FFFFFF" />
          <rect x="44" y="49" width="8" height="4" rx="1.5" fill="#E3F5EE" />
        </svg>
      );
  }
}

export function GameIcon({ gameId, src, alt, className = 'w-24 h-24' }: GameIconProps) {
  const [hasError, setHasError] = useState(false);
  const FallbackIcon = FALLBACK_ICON_MAP[gameId];

  if (!src) {
    return (
      <div
        className={`${className} rounded-2xl overflow-hidden bg-[#F7F9FC] dark:bg-slate-800 border border-white/90 dark:border-slate-700 shadow-sm shrink-0 flex items-center justify-center`}
        aria-label={alt}
      >
        <VoxelSvgIcon gameId={gameId} />
      </div>
    );
  }

  if (hasError) {
    return (
      <div
        className={`${className} rounded-2xl bg-[#F7F9FC] dark:bg-slate-800 border border-white/90 dark:border-slate-700 shadow-sm flex items-center justify-center shrink-0`}
        aria-label={alt}
      >
        <FallbackIcon className="w-9 h-9 text-[#5A7EC8] dark:text-[#9BB8FA]" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-2xl overflow-hidden bg-[#F4F5F7] border border-white/80 dark:border-slate-700 shadow-sm shrink-0 flex items-center justify-center`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
