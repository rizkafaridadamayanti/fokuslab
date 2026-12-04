export type GameId =
  | 'schulte'
  | 'stroop'
  | 'memory'
  | 'nback'
  | 'math'
  | 'anomaly'
  | 'reaction'
  | 'simon'
  | 'pairs'
  | 'scramble'
  | 'path'
  | 'whack'
  | 'rhythm'
  | 'sort'
  | 'sequence'
  | 'typing'
  | 'track'
  | 'arrow'
  | 'compare'
  | 'ruleflip'
  | 'mirror'
  | 'echo'
  | 'piano'
  | 'chain'
  | 'gradasi'
  | 'truesalah'
  | 'simbolhilang'
  | 'polaangka';

export type DifficultyLevel = 'santai' | 'fokus' | 'ekstrem';

export type GamePhase = 'READY' | 'PLAYING' | 'SUMMARY';

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  tagline: string;
  multiplier: number;
}

export type GameGroup = 'mata' | 'memori' | 'logika';

export interface GameMetadata {
  id: GameId;
  title: string;
  category: string;
  group: GameGroup;
  durationLabel: string;
  shortDesc: string;
  arcadeHook: string;
  benefit: string;
  iconPath?: string;
  stageBgClass: string;
  arenaHeaderClass: string;
  accentButtonClass: string;
  accentTextClass: string;
  difficultyNotes: Record<DifficultyLevel, string>;
}

export interface GameResultPayload {
  gameId: GameId;
  difficulty: DifficultyLevel;
  score: number;
  accuracy: number;
  durationMs: number;
  highlights: { label: string; value: string }[];
}
