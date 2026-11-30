import { GAME_CONFIG, getYakuDef } from './dataLoader';
import { evaluateWinningHand, type HandDecomposition } from './handEvaluator';
import {
  MAX_NUMBER_RANK,
  getSuit,
  isDragon,
  isHonor,
  isNumberTile,
  isSimple,
  isTerminalOrHonor,
  tilesToCounts,
} from './tileUtils';
import type {
  CharacterId,
  MatchedYaku,
  Meld,
  ScoreBreakdown,
  ScoreMultiplierFactor,
  TileId,
  TileInstance,
  WinRank,
} from './types';

export interface ScoreContext {
  readonly concealedTiles: readonly TileInstance[];
  readonly melds: readonly Meld[];
  readonly winType: 'tsumo' | 'ron';
  readonly isMenzen: boolean;
  readonly isRiichi: boolean;
  readonly isIppatsu: boolean;
  readonly roundWind: TileId;
  readonly doras: readonly TileId[];
  readonly uraDoras: readonly TileId[];
  readonly turnsElapsedInHand: number;
  readonly turnsLeft: number;
  readonly characterId: CharacterId;
  readonly relicIds: readonly string[];
  readonly yakuBonuses: Readonly<Record<string, number>>;
  readonly yakumanMultBonus?: number;
  readonly callCountInHand: number;
  readonly callCountInRound: number;
  readonly handsWonInRound?: number;
  readonly bossId: string | null;
  readonly bossGauge?: number;
  readonly bossAdaptedYakuId?: string | null;
}

interface UnifiedSet {
  readonly type: 'seq' | 'tri' | 'kan';
  readonly base: TileId;
}

function getHanTier(totalHan: number): { mult: number; tier: string; rank: WinRank } {
  if (totalHan <= 0) return { mult: 0, tier: '역 없음', rank: 'normal' };
  for (const row of GAME_CONFIG.hanMultipliers) {
    if (totalHan >= row.minHan && totalHan <= row.maxHan) {
      const extra =
        'perExtraHan' in row && typeof row.perExtraHan === 'number' && totalHan > row.minHan
          ? (totalHan - row.minHan) * row.perExtraHan
          : 0;
      return {
        mult: row.mult + extra,
        tier: row.tier,
        rank: row.rank as WinRank,
      };
    }
  }
  return { mult: 32 + Math.max(0, totalHan - 13) * 4, tier: '역만', rank: 'yakuman' };
}

function addYakuEntry(
  list: MatchedYaku[],
  yakuId: string,
  ctx: ScoreContext,
  overrideName?: string,
): void {
  const def = getYakuDef(yakuId);
  if (!def) return;
  if (def.menzenOnly && !ctx.isMenzen) return;

  let han = ctx.isMenzen ? def.menzenHan : def.openHan;
  if (han <= 0) return;

  // Kohaku passive: negate 1 Han Kuishagari when open
  if (!ctx.isMenzen && ctx.characterId === 'kohaku' && def.openHan < def.menzenHan) {
    han += Math.min(1, def.menzenHan - def.openHan);
  }

  // Grimoire / Sanctuary permanent Yaku bonus
  const permBonus = ctx.yakuBonuses[yakuId] ?? 0;
  han += permBonus;

  // RL06: Seven Pairs & Tanyao +2 Han
  if (ctx.relicIds.includes('RL06') && (yakuId === 'chiitoitsu' || yakuId === 'tanyao')) {
    han += 2;
  }

  // RL09: Sacred Relic & Shousangen +1 Han
  if (ctx.relicIds.includes('RL09') && (yakuId === 'yakuhai_relic' || yakuId === 'shousangen')) {
    han += 1;
  }

  // Boss B3A Aureus: Dragon Adaptation halves previous top non-yakuman yaku
  let adapted = false;
  if (ctx.bossId === 'B3A' && ctx.bossAdaptedYakuId === yakuId && !def.isYakuman) {
    han = Math.max(1, Math.floor(han / 2));
    adapted = true;
  }

  list.push({
    id: def.id,
    name: overrideName ?? def.name,
    origin: def.origin,
    han,
    isYakuman: Boolean(def.isYakuman),
    vfxId: def.vfxId,
    adapted,
  });
}

function collectAllTiles(ctx: ScoreContext): TileInstance[] {
  const all: TileInstance[] = [...ctx.concealedTiles];
  for (const m of ctx.melds) {
    all.push(...m.tiles);
  }
  return all;
}

function scoreDecomposition(
  decomp: HandDecomposition,
  ctx: ScoreContext,
  allTiles: readonly TileInstance[],
): ScoreBreakdown {
  const allIds = allTiles.map((t) => t.tileId);
  const yaku: MatchedYaku[] = [];
  const sets: UnifiedSet[] = [];

  for (const m of ctx.melds) {
    if (m.type === 'chi') sets.push({ type: 'seq', base: m.baseTileId });
    else if (m.type === 'pon') sets.push({ type: 'tri', base: m.baseTileId });
    else sets.push({ type: 'kan', base: m.baseTileId });
  }
  if (decomp.kind === 'standard') {
    for (const s of decomp.sets) {
      sets.push({ type: s.type, base: s.base });
    }
  }

  // Yakuman checks
  if (decomp.kind === 'kokushi' && ctx.isMenzen) {
    addYakuEntry(yaku, 'kokushi', ctx);
  }

  if (decomp.kind === 'standard') {
    const dragonSets = sets.filter((s) => s.type !== 'seq' && isDragon(s.base));
    if (dragonSets.length === 3) {
      addYakuEntry(yaku, 'daisangen', ctx);
    }

    // Suuankou (4 concealed triplets/ankans while Menzen)
    if (ctx.isMenzen && sets.length === 4 && sets.every((s) => s.type !== 'seq')) {
      addYakuEntry(yaku, 'suuankou', ctx);
    }
  }

  // Menzen-only yaku
  if (ctx.isMenzen && ctx.winType === 'tsumo') {
    addYakuEntry(yaku, 'menzen_tsumo', ctx);
  }
  if (ctx.isMenzen && ctx.isRiichi) {
    addYakuEntry(yaku, 'riichi', ctx);
    if (ctx.isIppatsu) {
      addYakuEntry(yaku, 'ippatsu', ctx);
    }
  }

  if (decomp.kind === 'chiitoitsu') {
    addYakuEntry(yaku, 'chiitoitsu', ctx);
  }

  if (decomp.kind === 'standard') {
    // Casual Pinfu (4 sequences — valid both Menzen & Open!)
    const allSeq = sets.length === 4 && sets.every((s) => s.type === 'seq');
    if (allSeq) {
      addYakuEntry(yaku, 'pinfu', ctx);
    }

    // Casual Iipeikou (2 identical sequences — valid both Menzen & Open!)
    const seqCounts = new Map<TileId, number>();
    for (const s of sets) {
      if (s.type === 'seq') seqCounts.set(s.base, (seqCounts.get(s.base) ?? 0) + 1);
    }
    if ([...seqCounts.values()].some((c) => c >= 2)) {
      addYakuEntry(yaku, 'iipeikou', ctx);
    }

    // Dragon sets & Shousangen (unless Daisangen already granted)
    const hasDaisangen = yaku.some((y) => y.id === 'daisangen');
    if (!hasDaisangen) {
      const dragonNames = ['◇백', '✦발', '❖중'];
      const dragonSets = sets.filter((s) => s.type !== 'seq' && isDragon(s.base));
      for (const s of dragonSets) {
        addYakuEntry(yaku, 'yakuhai_relic', ctx, `성물 공명 (${dragonNames[s.base - 31]})`);
      }
      if (dragonSets.length === 2 && isDragon(decomp.pair)) {
        addYakuEntry(yaku, 'shousangen', ctx);
      }
    }

    // Toitoi (4 triplets/kans, skip duplicate if Suuankou already granted)
    const hasSuuankou = yaku.some((y) => y.id === 'suuankou');
    if (!hasSuuankou && sets.length === 4 && sets.every((s) => s.type !== 'seq')) {
      addYakuEntry(yaku, 'toitoi', ctx);
    }

    // Sanshoku Doujun (ranks 1..5 start -> r = 0..4)
    const seqSet = new Set(sets.filter((s) => s.type === 'seq').map((s) => s.base));
    for (let r = 0; r <= MAX_NUMBER_RANK - 3; r += 1) {
      if (seqSet.has(r) && seqSet.has(9 + r) && seqSet.has(18 + r)) {
        addYakuEntry(yaku, 'sanshoku_doujun', ctx);
        break;
      }
    }

    // Sanshoku Doukou (ranks 1..7 -> r = 0..6)
    const triSet = new Set(sets.filter((s) => s.type !== 'seq').map((s) => s.base));
    for (let r = 0; r < MAX_NUMBER_RANK; r += 1) {
      if (triSet.has(r) && triSet.has(9 + r) && triSet.has(18 + r)) {
        addYakuEntry(yaku, 'sanshoku_doukou', ctx);
        break;
      }
    }

    // 1~7 Full Straight (Ittsuu): All 7 ranks (1..7) of 1 suit present + at least 2 sequences in that suit!
    const allIdSet = new Set(allIds);
    for (const suitStart of [0, 9, 18]) {
      let hasAll7 = true;
      for (let r = 0; r < MAX_NUMBER_RANK; r += 1) {
        if (!allIdSet.has(suitStart + r)) {
          hasAll7 = false;
          break;
        }
      }
      const suitSeqCount = sets.filter(
        (s) => s.type === 'seq' && s.base >= suitStart && s.base < suitStart + MAX_NUMBER_RANK,
      ).length;
      if (hasAll7 && suitSeqCount >= 2) {
        addYakuEntry(yaku, 'ittsuu', ctx);
        break;
      }
    }
  }

  // Whole-hand yaku (apply to standard & chiitoitsu)
  if (decomp.kind !== 'kokushi') {
    if (ctx.bossId !== 'B2A' && allIds.every((id) => isSimple(id))) {
      addYakuEntry(yaku, 'tanyao', ctx);
    }

    if (allIds.every((id) => isTerminalOrHonor(id))) {
      addYakuEntry(yaku, 'honroutou', ctx);
    }

    const numberSuits = new Set(allIds.filter(isNumberTile).map(getSuit));
    const hasHonors = allIds.some(isHonor);
    if (numberSuits.size === 1) {
      if (hasHonors) {
        addYakuEntry(yaku, 'honitsu', ctx);
      } else {
        addYakuEntry(yaku, 'chinitsu', ctx);
      }
    }
  }

  // 1-player puzzle evolution yaku (RL10 expands speed window to 5t, RL14 expands last_spark to 3t)
  const speedLimit = ctx.relicIds.includes('RL10') ? 5 : 3;
  if (ctx.turnsElapsedInHand <= speedLimit) {
    addYakuEntry(yaku, 'speed_resonance', ctx);
  }
  const lastSparkLimit = ctx.relicIds.includes('RL14') ? 3 : 1;
  if (ctx.turnsLeft <= lastSparkLimit) {
    addYakuEntry(yaku, 'last_spark', ctx);
  }

  // Must have at least 1 real Yaku (Dora is NOT standalone Yaku)
  if (yaku.length === 0) {
    return emptyInvalidBreakdown();
  }

  // Dora & Ura-Dora calculation
  let doraCount = 0;
  let uraDoraCount = 0;
  const heldUniqueDoraTypes = new Set<TileId>();

  for (const d of ctx.doras) {
    for (const id of allIds) {
      if (id === d) {
        doraCount += 1;
        heldUniqueDoraTypes.add(d);
      }
    }
  }
  if (ctx.isRiichi) {
    for (const u of ctx.uraDoras) {
      for (const id of allIds) {
        if (id === u) {
          uraDoraCount += 1;
          heldUniqueDoraTypes.add(u);
        }
      }
    }
  }

  const hanPerDora = ctx.relicIds.includes('RL02') ? 2 : 1;
  const doraHan = (doraCount + uraDoraCount) * hanPerDora;
  const yakuHan = yaku.reduce((sum, y) => sum + y.han, 0);
  const totalHan = yakuHan + doraHan;
  const isYakuman = yaku.some((y) => y.isYakuman) || totalHan >= 13;

  // Chips calculation
  const baseChips = GAME_CONFIG.chipValues.base;
  let meldChips = 0;
  for (const s of sets) {
    if (s.type === 'seq') meldChips += GAME_CONFIG.chipValues.sequence;
    else if (s.type === 'tri') meldChips += GAME_CONFIG.chipValues.triplet;
    else meldChips += GAME_CONFIG.chipValues.kan;
  }
  const doraChips = (doraCount + uraDoraCount) * GAME_CONFIG.chipValues.dora;
  const goldenCount = allTiles.filter((t) => t.isGolden).length;
  const goldenChips = goldenCount * GAME_CONFIG.chipValues.goldenTile;

  let relicChips = 0;
  if (ctx.relicIds.includes('RL_LUNA') && ctx.isMenzen && ctx.winType === 'tsumo') {
    relicChips += 300;
  }
  if (ctx.characterId === 'kohaku' && ctx.callCountInHand > 0) {
    relicChips += ctx.callCountInHand * 350;
  }
  const honorSetCount = sets.filter((s) => s.type !== 'seq' && isHonor(s.base)).length;
  if (ctx.characterId === 'noa' && honorSetCount > 0) {
    relicChips += honorSetCount * 450;
  }
  if (
    ctx.relicIds.includes('RL_NOA') &&
    (honorSetCount > 0 || (decomp.kind !== 'standard' && allIds.some(isHonor)))
  ) {
    relicChips += 600;
  }
  if (ctx.relicIds.includes('RL03') && ctx.callCountInRound > 0) {
    relicChips += ctx.callCountInRound * 400;
  }
  if (ctx.relicIds.includes('RL16')) {
    relicChips += ctx.relicIds.length * 250;
  }

  const totalChips = baseChips + meldChips + doraChips + goldenChips + relicChips;
  const tierInfo = getHanTier(totalHan);

  // Multiplicative bonuses & boss modifiers
  const multFactors: ScoreMultiplierFactor[] = [];

  if (ctx.characterId === 'miro' && heldUniqueDoraTypes.size > 0) {
    const miroMult = Number(Math.pow(1.15, heldUniqueDoraTypes.size).toFixed(3));
    multFactors.push({
      label: `미로 프리즘 연성 (도라 ${heldUniqueDoraTypes.size}종)`,
      mult: miroMult,
    });
  }
  if (ctx.characterId === 'noa' && isYakuman) {
    multFactors.push({ label: '노아 공허의 서사 (역만 증폭)', mult: 1.25 });
  }
  if ((ctx.handsWonInRound ?? 0) >= 1) {
    const chainCount = (ctx.handsWonInRound ?? 0) + 1;
    const chainMult = Number((1 + Math.min(4, ctx.handsWonInRound ?? 0) * 0.2).toFixed(2));
    multFactors.push({ label: `🔥 ${chainCount}연속 공명 콤보`, mult: chainMult });
  }
  if (ctx.relicIds.includes('RL01') && ctx.isRiichi) {
    multFactors.push({ label: '붉은 리치봉', mult: 1.5 });
  }
  if (
    ctx.relicIds.includes('RL04') &&
    yaku.some((y) => y.id === 'honitsu' || y.id === 'chinitsu')
  ) {
    multFactors.push({ label: '단색의 프리즘', mult: 1.8 });
  }
  const kanCount = ctx.melds.filter(
    (m) => m.type === 'mingkan' || m.type === 'ankan' || m.type === 'kakan',
  ).length;
  if (ctx.relicIds.includes('RL07') && kanCount > 0) {
    multFactors.push({
      label: `과부하 깡 코어 (×${kanCount})`,
      mult: Number(Math.pow(1.5, kanCount).toFixed(3)),
    });
  }
  if (ctx.relicIds.includes('RL08')) {
    multFactors.push({ label: '아르카나 크라운', mult: 1.4 });
  }
  if (
    ctx.relicIds.includes('RL12') &&
    yaku.some((y) => y.id === 'toitoi' || y.id === 'sanshoku_doukou')
  ) {
    multFactors.push({ label: '트리플 오버드라이브', mult: 1.7 });
  }
  if (ctx.relicIds.includes('RL14') && ctx.turnsLeft <= 3) {
    multFactors.push({ label: '라스트 미라클', mult: 1.6 });
  }
  if (ctx.relicIds.includes('RL16')) {
    multFactors.push({
      label: `프리즘 인피니티 (유물 ${ctx.relicIds.length}개)`,
      mult: Number(Math.pow(1.08, ctx.relicIds.length).toFixed(3)),
    });
  }
  if (isYakuman && ctx.yakumanMultBonus && ctx.yakumanMultBonus > 1) {
    multFactors.push({ label: '금지된 역만의 서고', mult: ctx.yakumanMultBonus });
  }

  // Boss modifiers
  if (ctx.bossId === 'B1A' && totalHan === 1) {
    multFactors.push({ label: '글라시우스 서리 장벽 (1판 -30%)', mult: 0.7 });
  }
  if (ctx.bossId === 'B1B' && ctx.isMenzen && !ctx.isRiichi && totalHan <= 2) {
    multFactors.push({ label: '미라주 허상 회피 (-40%)', mult: 0.6 });
  }
  if (
    ctx.bossId === 'B3B' &&
    (ctx.bossGauge ?? 0) >= 4 &&
    (ctx.isRiichi || ctx.winType === 'ron')
  ) {
    multFactors.push({ label: '아카식 카운터 론!!', mult: 1.5 });
  }

  const totalMult = multFactors.reduce((acc, f) => acc * f.mult, 1);
  const finalScore = Math.round(totalChips * tierInfo.mult * totalMult);

  const nonYakuman = yaku.filter((y) => !y.isYakuman).sort((a, b) => b.han - a.han);
  const topNonYakumanYakuId = nonYakuman[0]?.id ?? null;

  return {
    valid: true,
    yaku,
    doraCount,
    uraDoraCount,
    doraHan,
    baseChips,
    meldChips,
    doraChips,
    goldenChips,
    relicChips,
    totalChips,
    totalHan,
    hanMultiplier: tierInfo.mult,
    tierName: tierInfo.tier,
    rank: tierInfo.rank,
    multFactors,
    totalMult: Number(totalMult.toFixed(3)),
    finalScore,
    isYakuman,
    topNonYakumanYakuId,
  };
}

export function emptyInvalidBreakdown(): ScoreBreakdown {
  return {
    valid: false,
    yaku: [],
    doraCount: 0,
    uraDoraCount: 0,
    doraHan: 0,
    baseChips: 0,
    meldChips: 0,
    doraChips: 0,
    goldenChips: 0,
    relicChips: 0,
    totalChips: 0,
    totalHan: 0,
    hanMultiplier: 0,
    tierName: '역 없음',
    rank: 'normal',
    multFactors: [],
    totalMult: 1,
    finalScore: 0,
    isYakuman: false,
    topNonYakumanYakuId: null,
  };
}

export function scoreHand(ctx: ScoreContext): ScoreBreakdown {
  const counts = tilesToCounts(ctx.concealedTiles);
  const decomps = evaluateWinningHand(counts, ctx.melds);
  if (decomps.length === 0) return emptyInvalidBreakdown();

  const allTiles = collectAllTiles(ctx);
  let best = emptyInvalidBreakdown();

  for (const d of decomps) {
    const scored = scoreDecomposition(d, ctx, allTiles);
    if (scored.valid && scored.finalScore >= best.finalScore) {
      best = scored;
    }
  }
  return best;
}
