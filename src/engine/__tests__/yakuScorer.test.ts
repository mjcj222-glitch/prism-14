import { describe, expect, it } from 'vitest';
import type { Meld, TileInstance } from '../types';
import { scoreHand, type ScoreContext } from '../yakuScorer';

function mkTiles(ids: number[], goldenIds: number[] = []): TileInstance[] {
  return ids.map((tileId, idx) => ({
    uid: `t_${idx}_${tileId}`,
    tileId,
    isGolden: goldenIds.includes(tileId),
  }));
}

function baseCtx(overrides: Partial<ScoreContext>): ScoreContext {
  return {
    concealedTiles: [],
    melds: [],
    winType: 'tsumo',
    isMenzen: true,
    isRiichi: false,
    isIppatsu: false,
    roundWind: 27,
    doras: [],
    uraDoras: [],
    turnsElapsedInHand: 5,
    turnsLeft: 10,
    characterId: 'luna',
    relicIds: [],
    yakuBonuses: {},
    callCountInHand: 0,
    callCountInRound: 0,
    bossId: null,
    ...overrides,
  };
}

describe('yakuScorer (20 Yaku + Chips × Han × Relics + Bosses)', () => {
  it('scores Menzen Tsumo + Pinfu + Tanyao + Iipeikou correctly', () => {
    // Ruby 2-3-4 x2, Cobalt 3-4-5, Emerald 5-6-7, Cobalt 6-6 (simples, all seq, menzen)
    const hand = mkTiles([1, 2, 3, 1, 2, 3, 11, 12, 13, 22, 23, 24, 14, 14]);
    const res = scoreHand(baseCtx({ concealedTiles: hand }));
    expect(res.valid).toBe(true);
    const ids = res.yaku.map((y) => y.id);
    expect(ids).toContain('menzen_tsumo');
    expect(ids).toContain('pinfu');
    expect(ids).toContain('tanyao');
    expect(ids).toContain('iipeikou');
    expect(res.totalHan).toBe(4); // Mangan x8
    expect(res.tierName).toBe('만관');
    expect(res.hanMultiplier).toBe(8);
    expect(res.totalChips).toBe(1000 + 400); // base 1000 + 4 seq * 100
    expect(res.finalScore).toBe(1400 * 8);
  });

  it('rejects open No-Yaku hand even when holding Doras', () => {
    const openMeld: Meld = {
      type: 'chi',
      tiles: mkTiles([0, 1, 2]), // terminal 1 breaks Tanyao
      open: true,
      baseTileId: 0,
    };
    const concealed = mkTiles([11, 12, 13, 20, 21, 22, 24, 25, 26, 28, 28]);
    const res = scoreHand(
      baseCtx({
        concealedTiles: concealed,
        melds: [openMeld],
        isMenzen: false,
        doras: [28, 11],
      }),
    );
    expect(res.valid).toBe(false);
    expect(res.finalScore).toBe(0);
  });

  it('applies Kuishagari (-1 Han) on Open Honitsu, negated by Kohaku passive', () => {
    const openMeld: Meld = {
      type: 'chi',
      tiles: mkTiles([0, 1, 2]),
      open: true,
      baseTileId: 0,
    };
    const concealed = mkTiles([3, 4, 5, 6, 7, 8, 27, 27, 27, 28, 28]);
    const lunaOpen = scoreHand(
      baseCtx({
        concealedTiles: concealed,
        melds: [openMeld],
        isMenzen: false,
        characterId: 'luna',
        roundWind: 29, // West so East isn't round wind
      }),
    );
    const kohakuOpen = scoreHand(
      baseCtx({
        concealedTiles: concealed,
        melds: [openMeld],
        isMenzen: false,
        characterId: 'kohaku',
        callCountInHand: 1,
        roundWind: 29,
      }),
    );

    const lunaHonitsu = lunaOpen.yaku.find((y) => y.id === 'honitsu');
    const kohakuHonitsu = kohakuOpen.yaku.find((y) => y.id === 'honitsu');
    expect(lunaHonitsu?.han).toBe(2); // Kuishagari 3 -> 2
    expect(kohakuHonitsu?.han).toBe(3); // Kohaku negates 1 Han Kuishagari!
    expect(kohakuOpen.relicChips).toBe(350);
  });

  it('scores Riichi + Ippatsu + Ura-Dora + RL01 + RL02 + Miro passive', () => {
    const hand = mkTiles([1, 2, 3, 4, 5, 6, 10, 11, 12, 19, 20, 21, 15, 15]);
    const res = scoreHand(
      baseCtx({
        concealedTiles: hand,
        isRiichi: true,
        isIppatsu: true,
        doras: [1],
        uraDoras: [15],
        characterId: 'miro',
        relicIds: ['RL01', 'RL02'],
      }),
    );
    expect(res.valid).toBe(true);
    expect(res.doraCount).toBe(1);
    expect(res.uraDoraCount).toBe(2);
    expect(res.doraHan).toBe(6); // 3 tiles * 2 han (RL02)
    expect(res.multFactors.some((f) => f.label.includes('미로'))).toBe(true);
    expect(res.multFactors.some((f) => f.label === '붉은 리치봉')).toBe(true);
  });

  it('scores Yakuman (Daisangen, Suushiihou, Kokushi) at 13+ Han (x32+)', () => {
    // Daisangen
    const daisangenHand = mkTiles([31, 31, 31, 32, 32, 32, 33, 33, 33, 1, 2, 3, 5, 5]);
    const dRes = scoreHand(baseCtx({ concealedTiles: daisangenHand }));
    expect(dRes.isYakuman).toBe(true);
    expect(dRes.yaku.some((y) => y.id === 'daisangen')).toBe(true);
    expect(dRes.hanMultiplier).toBeGreaterThanOrEqual(32);

    // Kokushi
    const kokushiHand = mkTiles([0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33, 0]);
    const kRes = scoreHand(baseCtx({ concealedTiles: kokushiHand }));
    expect(kRes.isYakuman).toBe(true);
    expect(kRes.yaku.some((y) => y.id === 'kokushi')).toBe(true);
  });

  it('scores Kan chips (+800) and RL07 Overdrive Kan Core (x1.5 per Kan)', () => {
    const kanMeld: Meld = {
      type: 'ankan',
      tiles: mkTiles([31, 31, 31, 31]),
      open: false,
      baseTileId: 31,
    };
    const concealed = mkTiles([1, 2, 3, 10, 11, 12, 19, 20, 21, 5, 5]);
    const res = scoreHand(
      baseCtx({
        concealedTiles: concealed,
        melds: [kanMeld],
        relicIds: ['RL07'],
      }),
    );
    expect(res.meldChips).toBe(800 + 300);
    expect(res.multFactors.some((f) => f.mult === 1.5)).toBe(true);
  });

  it('enforces Boss gimmicks (B2A disables Tanyao, B3B Counter Ron x1.5)', () => {
    const openMeld: Meld = {
      type: 'chi',
      tiles: mkTiles([1, 2, 3]),
      open: true,
      baseTileId: 1,
    };
    const tanyaoOnly = mkTiles([4, 5, 6, 11, 12, 13, 21, 22, 23, 14, 14]);
    const tempestRes = scoreHand(
      baseCtx({
        concealedTiles: tanyaoOnly,
        melds: [openMeld],
        isMenzen: false,
        bossId: 'B2A',
      }),
    );
    expect(tempestRes.valid).toBe(false);

    // Akashic Counter Ron
    const akashicRes = scoreHand(
      baseCtx({
        concealedTiles: mkTiles([1, 2, 3, 4, 5, 6, 11, 12, 13, 21, 22, 23, 14, 14]),
        winType: 'ron',
        isRiichi: true,
        bossId: 'B3B',
        bossGauge: 5,
      }),
    );
    expect(akashicRes.multFactors.some((f) => f.label.includes('카운터 론') && f.mult === 1.5)).toBe(
      true,
    );
  });
});
