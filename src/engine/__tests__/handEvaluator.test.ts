import { describe, expect, it } from 'vitest';
import {
  canCompleteHand,
  evaluateWinningHand,
  findTenpaiWaits,
  getChiCombinations,
} from '../handEvaluator';
import { createFullDeck, idsToCounts } from '../tileUtils';
import type { Meld, TileInstance } from '../types';

function mkTiles(ids: number[]): TileInstance[] {
  return ids.map((tileId, idx) => ({ uid: `t_${idx}_${tileId}`, tileId }));
}

describe('handEvaluator (Compact 1~7 + 3 Sacred Relics, 96-tile pool)', () => {
  it('builds a clean 96-tile deck with only 1~7 numbers and 3 Sacred Relics (no 8/9/winds)', () => {
    const deck = createFullDeck();
    expect(deck.length).toBe(96);
    expect(deck.some((t) => [7, 8, 16, 17, 25, 26, 27, 28, 29, 30].includes(t.tileId))).toBe(false);
  });

  it('recognizes a standard 4-set + 1-pair hand', () => {
    // Ruby 1-2-3, 4-5-6, Cobalt 2-3-4, Emerald 7-7-7, White pair (31,31)
    const counts = idsToCounts([0, 1, 2, 3, 4, 5, 10, 11, 12, 24, 24, 24, 31, 31]);
    expect(canCompleteHand(counts, [])).toBe(true);
    const decomps = evaluateWinningHand(counts, []);
    expect(decomps.some((d) => d.kind === 'standard' && d.pair === 31)).toBe(true);
  });

  it('recognizes Seven Pairs (Chiitoitsu) only when Menzen', () => {
    const counts = idsToCounts([0, 0, 2, 2, 9, 9, 13, 13, 19, 19, 31, 31, 33, 33]);
    expect(canCompleteHand(counts, [])).toBe(true);
    const decomps = evaluateWinningHand(counts, []);
    expect(decomps.some((d) => d.kind === 'chiitoitsu')).toBe(true);

    // 4 copies of same tile should NOT count as 2 pairs in Chiitoitsu
    const fourSame = idsToCounts([0, 0, 0, 0, 9, 9, 13, 13, 19, 19, 31, 31, 33, 33]);
    expect(evaluateWinningHand(fourSame, []).some((d) => d.kind === 'chiitoitsu')).toBe(false);
  });

  it('recognizes Compact Arcana Zero (Kokushi: all 9 ends & sacred relics)', () => {
    // 1,7 of each suit (0,6,9,15,18,24) + 3 Sacred Relics (31,32,33) + 5 duplicates among them
    const counts = idsToCounts([0, 6, 9, 15, 18, 24, 31, 32, 33, 31, 32, 0, 6, 9]);
    expect(canCompleteHand(counts, [])).toBe(true);
    const decomps = evaluateWinningHand(counts, []);
    expect(decomps.some((d) => d.kind === 'kokushi')).toBe(true);
  });

  it('supports hands with open melds (1-4 melds)', () => {
    const meld: Meld = {
      type: 'pon',
      tiles: mkTiles([31, 31, 31]),
      open: true,
      baseTileId: 31,
    };
    const counts = idsToCounts([1, 2, 3, 10, 11, 12, 20, 21, 22, 5, 5]);
    expect(canCompleteHand(counts, [meld])).toBe(true);
  });

  it('finds accurate Tenpai waits (never proposing 8, 9, or winds) and 9-wait Arcana Zero', () => {
    // Waiting on Ruby 3 (2) and Ruby 6 (5): Ruby 4-5, plus 3 completed sets + pair
    const counts = idsToCounts([3, 4, 9, 10, 11, 18, 19, 20, 32, 32, 32, 31, 31]);
    expect(findTenpaiWaits(counts, [])).toEqual([2, 5]);

    // Edge wait Ruby 6-7 (5, 6) should ONLY wait on Ruby 5 (4), NEVER Ruby 8 (7)!
    const edgeCounts = idsToCounts([5, 6, 9, 10, 11, 18, 19, 20, 32, 32, 32, 31, 31]);
    expect(findTenpaiWaits(edgeCounts, [])).toEqual([4]);

    // 9-wait Compact Kokushi (all 9 arcana types + 4 duplicates = 13 tiles)
    const kokushi9 = idsToCounts([0, 6, 9, 15, 18, 24, 31, 32, 33, 0, 6, 9, 31]);
    expect(findTenpaiWaits(kokushi9, []).length).toBe(9);
  });

  it('finds Chi combinations across left, middle, and right shapes within 1~7', () => {
    const hand = mkTiles([2, 3, 5, 6]); // Ruby 3, 4, 6, 7
    const combos = getChiCombinations(hand, 4); // target Ruby 5
    expect(combos.length).toBe(3); // (3,4), (4,6), (6,7)
  });
});
