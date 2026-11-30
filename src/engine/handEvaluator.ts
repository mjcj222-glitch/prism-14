import { ACTIVE_TILE_IDS, KOKUSHI_TILE_IDS, MAX_NUMBER_RANK, isNumberTile } from './tileUtils';
import type { Meld, TileId, TileInstance } from './types';

export interface ConcealedSet {
  readonly type: 'seq' | 'tri';
  readonly base: TileId;
}

export type HandDecomposition =
  | {
      readonly kind: 'standard';
      readonly pair: TileId;
      readonly sets: readonly ConcealedSet[];
    }
  | {
      readonly kind: 'chiitoitsu';
      readonly pairs: readonly TileId[];
    }
  | {
      readonly kind: 'kokushi';
      readonly duplicate: TileId;
    };

export function isChiitoitsu(
  counts: readonly number[],
  meldCount: number,
): readonly TileId[] | null {
  if (meldCount > 0) return null;
  const pairs: TileId[] = [];
  let total = 0;
  for (let i = 0; i < 34; i += 1) {
    const c = counts[i];
    total += c;
    if (c === 0) continue;
    if (c === 2) {
      pairs.push(i);
    } else {
      return null;
    }
  }
  return total === 14 && pairs.length === 7 ? pairs : null;
}

export function isKokushi(counts: readonly number[], meldCount: number): TileId | null {
  if (meldCount > 0) return null;
  const allowed = new Set<TileId>(KOKUSHI_TILE_IDS);
  let total = 0;
  for (let i = 0; i < 34; i += 1) {
    if (counts[i] > 0 && !allowed.has(i)) return null;
    total += counts[i];
  }
  if (total !== 14) return null;

  let duplicate: TileId | null = null;
  for (const id of KOKUSHI_TILE_IDS) {
    const c = counts[id];
    if (c < 1) return null;
    if (c >= 2 && duplicate === null) {
      duplicate = id;
    }
  }
  return duplicate;
}

function extractSets(
  counts: number[],
  neededSets: number,
  startIdx: number,
  current: ConcealedSet[],
  results: ConcealedSet[][],
): void {
  if (neededSets === 0) {
    results.push([...current]);
    return;
  }

  let i = startIdx;
  while (i < 34 && counts[i] === 0) i += 1;
  if (i >= 34) return;

  // Try Triplet
  if (counts[i] >= 3) {
    counts[i] -= 3;
    current.push({ type: 'tri', base: i });
    extractSets(counts, neededSets - 1, i, current, results);
    current.pop();
    counts[i] += 3;
  }

  // Try Sequence (only within active 1..7 number suits and rank <= 5)
  if (i < 27 && i % 9 <= MAX_NUMBER_RANK - 3 && counts[i + 1] > 0 && counts[i + 2] > 0) {
    counts[i] -= 1;
    counts[i + 1] -= 1;
    counts[i + 2] -= 1;
    current.push({ type: 'seq', base: i });
    extractSets(counts, neededSets - 1, i, current, results);
    current.pop();
    counts[i] += 1;
    counts[i + 1] += 1;
    counts[i + 2] += 1;
  }
}

export function decomposeStandard(
  counts: readonly number[],
  neededSets: number,
): Array<{ readonly pair: TileId; readonly sets: readonly ConcealedSet[] }> {
  let total = 0;
  for (let i = 0; i < 34; i += 1) total += counts[i];
  if (total !== neededSets * 3 + 2) return [];

  const work = [...counts];
  const output: Array<{ readonly pair: TileId; readonly sets: readonly ConcealedSet[] }> = [];

  for (let pairId = 0; pairId < 34; pairId += 1) {
    if (work[pairId] < 2) continue;
    work[pairId] -= 2;
    const setLists: ConcealedSet[][] = [];
    extractSets(work, neededSets, 0, [], setLists);
    for (const sets of setLists) {
      output.push({ pair: pairId, sets });
    }
    work[pairId] += 2;
  }
  return output;
}

export function evaluateWinningHand(
  concealedCounts: readonly number[],
  melds: readonly Meld[],
): HandDecomposition[] {
  const results: HandDecomposition[] = [];
  const neededSets = 4 - melds.length;
  if (neededSets < 0) return results;

  const kokushiDup = isKokushi(concealedCounts, melds.length);
  if (kokushiDup !== null) {
    results.push({ kind: 'kokushi', duplicate: kokushiDup });
  }

  const chiitoiPairs = isChiitoitsu(concealedCounts, melds.length);
  if (chiitoiPairs !== null) {
    results.push({ kind: 'chiitoitsu', pairs: chiitoiPairs });
  }

  const standards = decomposeStandard(concealedCounts, neededSets);
  for (const s of standards) {
    results.push({ kind: 'standard', pair: s.pair, sets: s.sets });
  }

  return results;
}

export function canCompleteHand(
  concealedCounts: readonly number[],
  melds: readonly Meld[],
): boolean {
  const neededSets = 4 - melds.length;
  if (neededSets < 0) return false;
  if (isKokushi(concealedCounts, melds.length) !== null) return true;
  if (isChiitoitsu(concealedCounts, melds.length) !== null) return true;

  let total = 0;
  for (let i = 0; i < 34; i += 1) total += concealedCounts[i];
  if (total !== neededSets * 3 + 2) return false;

  const work = [...concealedCounts];
  for (let pairId = 0; pairId < 34; pairId += 1) {
    if (work[pairId] < 2) continue;
    work[pairId] -= 2;
    if (canExtractSetsFast(work, neededSets, 0)) {
      return true;
    }
    work[pairId] += 2;
  }
  return false;
}

function canExtractSetsFast(counts: number[], neededSets: number, startIdx: number): boolean {
  if (neededSets === 0) return true;
  let i = startIdx;
  while (i < 34 && counts[i] === 0) i += 1;
  if (i >= 34) return false;

  if (counts[i] >= 3) {
    counts[i] -= 3;
    const ok = canExtractSetsFast(counts, neededSets - 1, i);
    counts[i] += 3;
    if (ok) return true;
  }
  if (i < 27 && i % 9 <= MAX_NUMBER_RANK - 3 && counts[i + 1] > 0 && counts[i + 2] > 0) {
    counts[i] -= 1;
    counts[i + 1] -= 1;
    counts[i + 2] -= 1;
    const ok = canExtractSetsFast(counts, neededSets - 1, i);
    counts[i] += 1;
    counts[i + 1] += 1;
    counts[i + 2] += 1;
    if (ok) return true;
  }
  return false;
}

export function findTenpaiWaits(
  concealedCounts13: readonly number[],
  melds: readonly Meld[],
): TileId[] {
  const neededSets = 4 - melds.length;
  let total = 0;
  for (let i = 0; i < 34; i += 1) total += concealedCounts13[i];
  if (total !== neededSets * 3 + 1) return [];

  const work = [...concealedCounts13];
  const waits: TileId[] = [];
  for (const candidate of ACTIVE_TILE_IDS) {
    if (work[candidate] >= 4) continue;
    work[candidate] += 1;
    if (canCompleteHand(work, melds)) {
      waits.push(candidate);
    }
    work[candidate] -= 1;
  }
  return waits;
}

export function getChiCombinations(
  concealed: readonly TileInstance[],
  targetTileId: TileId,
): Array<readonly [TileInstance, TileInstance]> {
  if (!isNumberTile(targetTileId)) return [];
  const suitStart = Math.floor(targetTileId / 9) * 9;
  const r = targetTileId % 9;
  const combos: Array<readonly [TileInstance, TileInstance]> = [];

  const findOne = (id: TileId): TileInstance | undefined =>
    concealed.find((t) => t.tileId === id);

  const offsets: Array<readonly [number, number]> = [
    [-2, -1],
    [-1, 1],
    [1, 2],
  ];

  for (const [d1, d2] of offsets) {
    const r1 = r + d1;
    const r2 = r + d2;
    if (r1 < 0 || r1 >= MAX_NUMBER_RANK || r2 < 0 || r2 >= MAX_NUMBER_RANK) continue;
    const t1 = findOne(suitStart + r1);
    const t2 = findOne(suitStart + r2);
    if (t1 && t2) {
      combos.push([t1, t2]);
    }
  }
  return combos;
}
