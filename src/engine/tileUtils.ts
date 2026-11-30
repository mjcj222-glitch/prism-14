import type { DeckModifiers, SuitType, TileId, TileInstance } from './types';

export interface TileDisplayInfo {
  readonly tileId: TileId;
  readonly suit: SuitType;
  readonly rank: number; // 1..9 for numbers, 0..3 for wind, 0..2 for relic
  readonly suitName: string;
  readonly symbol: string;
  readonly label: string;
  readonly subLabel: string;
  readonly shortLabel: string;
  readonly color: string;
}

const WIND_LABELS = ['동', '남', '서', '북'] as const;
const WIND_CODES = ['E', 'S', 'W', 'N'] as const;
const RELIC_LABELS = ['백', '발', '중'] as const;
const RELIC_SUBS = ['광휘', '번영', '적심'] as const;
const RELIC_SYMBOLS = ['◇', '✦', '❖'] as const;

export const MAX_NUMBER_RANK = 7;

export const ACTIVE_NUMBER_TILE_IDS: readonly TileId[] = [
  0, 1, 2, 3, 4, 5, 6,
  9, 10, 11, 12, 13, 14, 15,
  18, 19, 20, 21, 22, 23, 24,
];
export const TERMINAL_TILE_IDS: readonly TileId[] = [0, 6, 9, 15, 18, 24];
export const HONOR_TILE_IDS: readonly TileId[] = [31, 32, 33];
export const KOKUSHI_TILE_IDS: readonly TileId[] = [...TERMINAL_TILE_IDS, ...HONOR_TILE_IDS];
export const ACTIVE_TILE_IDS: readonly TileId[] = [...ACTIVE_NUMBER_TILE_IDS, ...HONOR_TILE_IDS];

export function getSuit(tileId: TileId): SuitType {
  if (tileId >= 0 && tileId <= 8) return 'ruby';
  if (tileId >= 9 && tileId <= 17) return 'cobalt';
  if (tileId >= 18 && tileId <= 26) return 'emerald';
  if (tileId >= 27 && tileId <= 30) return 'wind';
  return 'relic';
}

export function getRank(tileId: TileId): number {
  if (tileId < 27) return (tileId % 9) + 1;
  if (tileId < 31) return tileId - 27;
  return tileId - 31;
}

export function isNumberTile(tileId: TileId): boolean {
  return tileId >= 0 && tileId < 27 && tileId % 9 < MAX_NUMBER_RANK;
}

export function isTerminal(tileId: TileId): boolean {
  if (!isNumberTile(tileId)) return false;
  const r = tileId % 9;
  return r === 0 || r === MAX_NUMBER_RANK - 1;
}

export function isSimple(tileId: TileId): boolean {
  if (!isNumberTile(tileId)) return false;
  const r = tileId % 9;
  return r >= 1 && r <= MAX_NUMBER_RANK - 2;
}

export function isWind(tileId: TileId): boolean {
  return tileId >= 27 && tileId <= 30;
}

export function isDragon(tileId: TileId): boolean {
  return tileId >= 31 && tileId <= 33;
}

export function isHonor(tileId: TileId): boolean {
  return tileId >= 31 && tileId <= 33;
}

export function isTerminalOrHonor(tileId: TileId): boolean {
  return isTerminal(tileId) || isHonor(tileId);
}

export function getTileDisplay(tileId: TileId): TileDisplayInfo {
  const suit = getSuit(tileId);
  const rank = getRank(tileId);
  if (suit === 'ruby') {
    return {
      tileId,
      suit,
      rank,
      suitName: '루비',
      symbol: '◆',
      label: `${rank}`,
      subLabel: 'RUBY',
      shortLabel: `◆${rank}`,
      color: '#ff3b6b',
    };
  }
  if (suit === 'cobalt') {
    return {
      tileId,
      suit,
      rank,
      suitName: '코발트',
      symbol: '◎',
      label: `${rank}`,
      subLabel: 'COBALT',
      shortLabel: `◎${rank}`,
      color: '#00d2ff',
    };
  }
  if (suit === 'emerald') {
    return {
      tileId,
      suit,
      rank,
      suitName: '에메랄드',
      symbol: '❖',
      label: `${rank}`,
      subLabel: 'EMERALD',
      shortLabel: `❖${rank}`,
      color: '#10e88a',
    };
  }
  if (suit === 'wind') {
    const label = WIND_LABELS[rank] ?? '동';
    const code = WIND_CODES[rank] ?? 'E';
    return {
      tileId,
      suit,
      rank,
      suitName: '4방위',
      symbol: '🧭',
      label,
      subLabel: code,
      shortLabel: `${label}(${code})`,
      color: '#a78bfa',
    };
  }
  const label = RELIC_LABELS[rank] ?? '백';
  const subLabel = RELIC_SUBS[rank] ?? '광휘';
  const symbol = RELIC_SYMBOLS[rank] ?? '◇';
  return {
    tileId,
    suit,
    rank,
    suitName: '3성물',
    symbol,
    label,
    subLabel,
    shortLabel: `${symbol}${label}`,
    color: '#f5c65c',
  };
}

export function tilesToCounts(tiles: readonly TileInstance[]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const t of tiles) {
    if (t.tileId >= 0 && t.tileId < 34) {
      counts[t.tileId] += 1;
    }
  }
  return counts;
}

export function idsToCounts(ids: readonly TileId[]): number[] {
  const counts = new Array<number>(34).fill(0);
  for (const id of ids) {
    if (id >= 0 && id < 34) counts[id] += 1;
  }
  return counts;
}

export function sortTiles(tiles: readonly TileInstance[]): TileInstance[] {
  return [...tiles].sort((a, b) => a.tileId - b.tileId || a.uid.localeCompare(b.uid));
}

export function shiftTileId(tileId: TileId, delta: number): TileId | null {
  if (!isNumberTile(tileId)) return null;
  const suitStart = Math.floor(tileId / 9) * 9;
  const rank0 = tileId % 9;
  const nextRank0 = rank0 + delta;
  if (nextRank0 < 0 || nextRank0 >= MAX_NUMBER_RANK) return null;
  return suitStart + nextRank0;
}

export function wrapNextTileId(tileId: TileId): TileId {
  if (!isNumberTile(tileId)) return tileId;
  const suitStart = Math.floor(tileId / 9) * 9;
  return suitStart + (((tileId % 9) + 1) % MAX_NUMBER_RANK);
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function suitStartIndex(suit: SuitType): number {
  if (suit === 'ruby') return 0;
  if (suit === 'cobalt') return 9;
  if (suit === 'emerald') return 18;
  return 0;
}

export function createFullDeck(
  deckMods?: DeckModifiers,
  rng: () => number = Math.random,
): TileInstance[] {
  const rawIds: TileId[] = [];
  for (const id of ACTIVE_TILE_IDS) {
    for (let c = 0; c < 4; c += 1) {
      rawIds.push(id);
    }
  }

  if (deckMods) {
    for (const rem of deckMods.removedTileIds) {
      const idx = rawIds.indexOf(rem);
      if (idx !== -1) rawIds.splice(idx, 1);
    }
    for (const add of deckMods.addedTileIds) {
      rawIds.push(add);
    }
    for (const rc of deckMods.recolorFromTo) {
      let remaining = rc.count;
      const fromStart = suitStartIndex(rc.fromSuit);
      const toStart = suitStartIndex(rc.toSuit);
      for (let i = 0; i < rawIds.length && remaining > 0; i += 1) {
        const id = rawIds[i];
        if (id >= fromStart && id < fromStart + 9) {
          rawIds[i] = toStart + (id - fromStart);
          remaining -= 1;
        }
      }
    }
  }

  const goldenSet = new Set<TileId>(deckMods?.goldenTileIds ?? []);
  const deck: TileInstance[] = rawIds.map((tileId, idx) => ({
    uid: `t_${tileId}_${idx}_${Math.floor(rng() * 100000)}`,
    tileId,
    isGolden: goldenSet.has(tileId),
  }));

  return shuffleArray(deck, rng);
}
