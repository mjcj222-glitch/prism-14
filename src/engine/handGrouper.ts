import { MAX_NUMBER_RANK, sortTiles, tilesToCounts } from './tileUtils';
import type { HandGroup, TileId, TileInstance } from './types';

interface ExtractedMeld {
  readonly type: 'tri' | 'seq';
  readonly ids: readonly TileId[];
}

function findBestMeldExtraction(counts: number[], startIdx: number): ExtractedMeld[] {
  let i = startIdx;
  while (i < 34 && counts[i] === 0) i += 1;
  if (i >= 34) return [];

  let best: ExtractedMeld[] = [];

  // Option 1: Triplet
  if (counts[i] >= 3) {
    counts[i] -= 3;
    const sub = findBestMeldExtraction(counts, i);
    const candidate: ExtractedMeld[] = [{ type: 'tri', ids: [i, i, i] }, ...sub];
    if (candidate.length > best.length) best = candidate;
    counts[i] += 3;
  }

  // Option 2: Sequence (within active 1..7 ranks)
  if (i < 27 && i % 9 <= MAX_NUMBER_RANK - 3 && counts[i + 1] > 0 && counts[i + 2] > 0) {
    counts[i] -= 1;
    counts[i + 1] -= 1;
    counts[i + 2] -= 1;
    const sub = findBestMeldExtraction(counts, i);
    const candidate: ExtractedMeld[] = [{ type: 'seq', ids: [i, i + 1, i + 2] }, ...sub];
    if (candidate.length > best.length) best = candidate;
    counts[i] += 1;
    counts[i + 1] += 1;
    counts[i + 2] += 1;
  }

  // Option 3: Skip this tile type
  const saved = counts[i];
  counts[i] = 0;
  const skip = findBestMeldExtraction(counts, i + 1);
  if (skip.length > best.length) best = skip;
  counts[i] = saved;

  return best;
}

function popTileById(pool: TileInstance[], tileId: TileId): TileInstance | null {
  const idx = pool.findIndex((t) => t.tileId === tileId);
  if (idx === -1) return null;
  const [removed] = pool.splice(idx, 1);
  return removed;
}

export function groupHandTiles(concealed: readonly TileInstance[]): HandGroup[] {
  const sorted = sortTiles(concealed);
  const pool = [...sorted];
  const groups: HandGroup[] = [];

  // 1. Check 4-of-a-kind (ready for Ankan) first when 4 identical exist
  const initialCounts = tilesToCounts(pool);
  for (let id = 0; id < 34; id += 1) {
    if (initialCounts[id] === 4) {
      const tiles: TileInstance[] = [];
      for (let k = 0; k < 4; k += 1) {
        const popped = popTileById(pool, id);
        if (popped) tiles.push(popped);
      }
      groups.push({ type: 'kan', label: '💥 깡 가능', tiles });
    }
  }

  // 2. Extract maximal complete sets (triplets & sequences)
  const countsAfterKan = tilesToCounts(pool);
  const bestMelds = findBestMeldExtraction(countsAfterKan, 0);
  for (const m of bestMelds) {
    const tiles: TileInstance[] = [];
    for (const id of m.ids) {
      const popped = popTileById(pool, id);
      if (popped) tiles.push(popped);
    }
    if (tiles.length === 3) {
      groups.push({ type: 'complete', label: '✅ 완성 묶음', tiles });
    }
  }

  // 3. Extract pairs
  const remCounts = tilesToCounts(pool);
  for (let id = 0; id < 34; id += 1) {
    while (remCounts[id] >= 2) {
      const t1 = popTileById(pool, id);
      const t2 = popTileById(pool, id);
      if (t1 && t2) {
        groups.push({ type: 'pair', label: '👤 짝', tiles: [t1, t2] });
      }
      remCounts[id] -= 2;
    }
  }

  // 4. Extract 2-tile proto-sequences (ryanmen/penchan: diff 1, kanchan: diff 2 within same suit)
  for (const diff of [1, 2]) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < pool.length; i += 1) {
        const a = pool[i];
        if (a.tileId >= 27) continue;
        const suitA = Math.floor(a.tileId / 9);
        const matchIdx = pool.findIndex(
          (b, idx) =>
            idx > i &&
            b.tileId < 27 &&
            Math.floor(b.tileId / 9) === suitA &&
            b.tileId - a.tileId === diff,
        );
        if (matchIdx !== -1) {
          const b = pool[matchIdx];
          pool.splice(matchIdx, 1);
          pool.splice(i, 1);
          groups.push({ type: 'taatsu', label: '🔗 1장 남음', tiles: [a, b] });
          changed = true;
          break;
        }
      }
    }
  }

  // 5. Remaining tiles are orphans
  if (pool.length > 0) {
    groups.push({ type: 'orphan', label: '🌫️ 외톨이', tiles: pool });
  }

  return groups;
}

export function countCompleteSetsInHand(concealed: readonly TileInstance[]): number {
  const counts = tilesToCounts(concealed);
  return findBestMeldExtraction(counts, 0).length;
}
