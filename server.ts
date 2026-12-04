import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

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
  | 'chain';
export type DifficultyLevel = 'santai' | 'fokus' | 'ekstrem';

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  gameId: GameId;
  difficulty: DifficultyLevel;
  score: number;
  accuracy: number;
  durationMs: number;
  createdAt: string;
}

const VALID_GAMES = new Set<GameId>([
  'schulte',
  'stroop',
  'memory',
  'nback',
  'math',
  'anomaly',
  'reaction',
  'simon',
  'pairs',
  'scramble',
  'path',
  'whack',
  'rhythm',
  'sort',
  'sequence',
  'typing',
  'track',
  'arrow',
  'compare',
  'ruleflip',
  'mirror',
  'echo',
  'piano',
  'chain',
]);
const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['santai', 'fokus', 'ekstrem']);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'leaderboard.json');

function ensureDataFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

function readLeaderboard(): LeaderboardEntry[] {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLeaderboard(entries: LeaderboardEntry[]): void {
  ensureDataFile();
  const tempFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(entries, null, 2), 'utf-8');
  fs.renameSync(tempFile, DATA_FILE);
}

function sortEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return a.durationMs - b.durationMs;
  });
}

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/leaderboard', (req, res) => {
    const gameParam = typeof req.query.gameId === 'string' ? req.query.gameId : 'all';
    const diffParam = typeof req.query.difficulty === 'string' ? req.query.difficulty : 'all';

    let entries = readLeaderboard();

    if (gameParam !== 'all' && VALID_GAMES.has(gameParam as GameId)) {
      entries = entries.filter((e) => e.gameId === gameParam);
    }
    if (diffParam !== 'all' && VALID_DIFFICULTIES.has(diffParam as DifficultyLevel)) {
      entries = entries.filter((e) => e.difficulty === diffParam);
    }

    const sorted = sortEntries(entries);
    res.json({
      entries: sorted.slice(0, 50),
      totalCount: sorted.length,
    });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = req.body ?? {};
    const rawName = typeof body.playerName === 'string' ? body.playerName.trim() : '';
    const playerName = rawName.replace(/\s+/g, ' ').slice(0, 28);
    const gameId = body.gameId as GameId;
    const difficulty = body.difficulty as DifficultyLevel;
    const score = Number(body.score);
    const accuracy = Number(body.accuracy);
    const durationMs = Number(body.durationMs);

    if (!playerName || playerName.length < 2) {
      res.status(400).json({ error: 'Nama pemain minimal 2 karakter.' });
      return;
    }
    if (!VALID_GAMES.has(gameId)) {
      res.status(400).json({ error: 'Permainan tidak valid.' });
      return;
    }
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      res.status(400).json({ error: 'Tingkat kesulitan tidak valid.' });
      return;
    }
    if (!Number.isFinite(score) || score < 0 || score > 500000) {
      res.status(400).json({ error: 'Skor tidak valid.' });
      return;
    }
    if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) {
      res.status(400).json({ error: 'Akurasi tidak valid.' });
      return;
    }
    if (!Number.isFinite(durationMs) || durationMs < 500 || durationMs > 3600000) {
      res.status(400).json({ error: 'Durasi tidak valid.' });
      return;
    }

    const newEntry: LeaderboardEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      playerName,
      gameId,
      difficulty,
      score: Math.round(score),
      accuracy: Math.round(accuracy),
      durationMs: Math.round(durationMs),
      createdAt: new Date().toISOString(),
    };

    const existing = readLeaderboard();
    const updated = sortEntries([...existing, newEntry]).slice(0, 500);
    writeLeaderboard(updated);

    const gameFiltered = updated.filter((e) => e.gameId === gameId && e.difficulty === difficulty);
    const rank = gameFiltered.findIndex((e) => e.id === newEntry.id) + 1;

    res.status(201).json({
      entry: newEntry,
      rank: rank > 0 ? rank : null,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
