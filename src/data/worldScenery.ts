import bgKecoh from '../assets/images/bg_world_kecoh_1796355067155.jpg';
import bgLogika from '../assets/images/bg_world_logika_1796355067875.jpg';
import bgMata from '../assets/images/bg_world_mata_1796355065692.jpg';
import bgMemori from '../assets/images/bg_world_memori_1796355067100.jpg';
import bgSkyHub from '../assets/images/blue_sky_sanctuary_hub_1796369689858.jpg';
import bgSkyHubPortrait from '../assets/images/blue_sky_sanctuary_portrait_1796369690368.jpg';
import { GameId } from '../types/game';

export type WorldKey = 'cover' | 'mata' | 'kecoh' | 'memori' | 'logika';

export const WORLD_SCENERY: Record<
  WorldKey,
  { bgSrc: string; portraitBgSrc?: string; label: string }
> = {
  cover: {
    bgSrc: bgSkyHub,
    portraitBgSrc: bgSkyHubPortrait,
    label: 'Pulau Utama FokusLab',
  },
  mata: {
    bgSrc: bgMata,
    label: 'Pulau Mata Kilat',
  },
  kecoh: {
    bgSrc: bgKecoh,
    label: 'Arena Anti Kecoh',
  },
  memori: {
    bgSrc: bgMemori,
    label: 'Taman Memori Pola',
  },
  logika: {
    bgSrc: bgLogika,
    label: 'Studio Kata & Nada',
  },
};

export function getWorldKeyForGame(gameId: GameId | null): WorldKey {
  if (!gameId) return 'cover';
  if (
    gameId === 'schulte' ||
    gameId === 'reaction' ||
    gameId === 'anomaly' ||
    gameId === 'rhythm' ||
    gameId === 'track' ||
    gameId === 'arrow' ||
    gameId === 'gradasi'
  ) {
    return 'mata';
  }
  if (
    gameId === 'stroop' ||
    gameId === 'whack' ||
    gameId === 'math' ||
    gameId === 'sort' ||
    gameId === 'compare' ||
    gameId === 'ruleflip' ||
    gameId === 'truesalah'
  ) {
    return 'kecoh';
  }
  if (
    gameId === 'memory' ||
    gameId === 'path' ||
    gameId === 'pairs' ||
    gameId === 'sequence' ||
    gameId === 'mirror' ||
    gameId === 'echo' ||
    gameId === 'simbolhilang'
  ) {
    return 'memori';
  }
  return 'logika';
}
