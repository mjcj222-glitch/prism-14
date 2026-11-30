import { findTenpaiWaits, getChiCombinations } from './handEvaluator';
import { countCompleteSetsInHand, groupHandTiles } from './handGrouper';
import {
  getSuit,
  getTileDisplay,
  isDragon,
  isHonor,
  isNumberTile,
  isSimple,
  isTerminalOrHonor,
  tilesToCounts,
} from './tileUtils';
import { scoreHand, type ScoreContext } from './yakuScorer';
import type {
  CallOption,
  DiscardAdvice,
  Meld,
  RailSynergy,
  RoundState,
  TileId,
  TileInstance,
  YakuRadarItem,
} from './types';

export interface CoachEnv {
  readonly round: RoundState;
  readonly characterId: ScoreContext['characterId'];
  readonly relicIds: readonly string[];
  readonly yakuBonuses: Readonly<Record<string, number>>;
}

function makeFakeTile(tileId: TileId): TileInstance {
  return { uid: `sim_${tileId}`, tileId };
}

export function evaluateDiscardCoach(
  tileUid: string,
  env: CoachEnv,
): DiscardAdvice {
  const { round } = env;
  const target = round.hand.find((t) => t.uid === tileUid);
  if (!target) {
    return {
      tileUid,
      tileId: 0,
      status: 'neutral',
      waits: [],
      hasYakuWait: false,
      message: '',
    };
  }

  const remaining = round.hand.filter((t) => t.uid !== tileUid);
  const remCounts = tilesToCounts(remaining);
  const waits = findTenpaiWaits(remCounts, round.melds);

  if (waits.length > 0) {
    const hasYakuWait = waits.some((w) => {
      const res = scoreHand({
        concealedTiles: [...remaining, makeFakeTile(w)],
        melds: round.melds,
        winType: 'tsumo',
        isMenzen: round.isMenzen,
        isRiichi: round.isRiichi,
        isIppatsu: false,
        roundWind: round.roundWind,
        doras: round.doras,
        uraDoras: [],
        turnsElapsedInHand: round.turnsElapsedInHand,
        turnsLeft: round.turnsLeft,
        characterId: env.characterId,
        relicIds: env.relicIds,
        yakuBonuses: env.yakuBonuses,
        callCountInHand: round.callCountInHand,
        callCountInRound: round.callCountInRound,
        bossId: round.bossId,
      });
      return res.valid;
    });

    const waitLabels = waits
      .slice(0, 5)
      .map((w) => getTileDisplay(w).shortLabel)
      .join(', ');
    const suffix = waits.length > 5 ? ` 외 ${waits.length - 5}종` : '';
    return {
      tileUid,
      tileId: target.tileId,
      status: 'tenpai',
      waits,
      hasYakuWait,
      message: hasYakuWait
        ? `🔥 이 패를 버리면 텐파이! 대기패: ${waitLabels}${suffix}`
        : `⚠️ 텐파이(${waitLabels})지만 현재 역이 없습니다!`,
    };
  }

  const beforeSets = countCompleteSetsInHand(round.hand);
  const afterSets = countCompleteSetsInHand(remaining);
  if (afterSets < beforeSets) {
    return {
      tileUid,
      tileId: target.tileId,
      status: 'breaks_set',
      waits: [],
      hasYakuWait: false,
      message: '⚠️ 주의: 이 패를 버리면 완성된 묶음이 깨집니다!',
    };
  }

  const groups = groupHandTiles(round.hand);
  const isOrphan = groups.some(
    (g) => g.type === 'orphan' && g.tiles.some((t) => t.uid === tileUid),
  );
  if (isOrphan) {
    return {
      tileUid,
      tileId: target.tileId,
      status: 'orphan',
      waits: [],
      hasYakuWait: false,
      message: '💡 외톨이 패입니다. 안전하게 버리기 추천!',
    };
  }

  return {
    tileUid,
    tileId: target.tileId,
    status: 'neutral',
    waits: [],
    hasYakuWait: false,
    message: '무난한 버림패입니다.',
  };
}

function estimateOpenYakuPotential(
  concealedAfterCall: readonly TileInstance[],
  meldsAfterCall: readonly Meld[],
  env: CoachEnv,
): { hasYaku: boolean; names: string[] } {
  const names: string[] = [];
  const allTiles: TileInstance[] = [...concealedAfterCall];
  for (const m of meldsAfterCall) allTiles.push(...m.tiles);
  const allIds = allTiles.map((t) => t.tileId);

  // Guaranteed / high-probability open Yaku checks (casual 1~7 rules!)
  if (meldsAfterCall.some((m) => m.type !== 'chi' && isDragon(m.baseTileId))) {
    names.push('성물 공명');
  }
  if (meldsAfterCall.length > 0 && meldsAfterCall.every((m) => m.type === 'chi')) {
    names.push('연속 스트림');
  }
  if (env.round.bossId !== 'B2A' && allIds.every((id) => isSimple(id))) {
    names.push('중앙 돌파(2~6)');
  }
  if (allIds.every((id) => isTerminalOrHonor(id))) {
    names.push('극단의 정점');
  }

  const suits = new Set(allIds.filter(isNumberTile).map(getSuit));
  if (suits.size === 1) {
    names.push(allIds.some(isHonor) ? '단색 공명(혼일색)' : '순수 단색(청일색)');
  }
  if (meldsAfterCall.length >= 2 && meldsAfterCall.every((m) => m.type !== 'chi')) {
    names.push('트리플 폭주 유력');
  }

  return { hasYaku: names.length > 0, names };
}

export function evaluateOrbitCalls(env: CoachEnv): CallOption[] {
  const { round } = env;
  if (round.phase !== 'draw') return [];

  const options: CallOption[] = [];

  round.orbit.forEach((orbitTile, orbitIndex) => {
    // 1. RON (Intercept) — works whenever winning with a valid Yaku!
    const ronScore = scoreHand({
      concealedTiles: [...round.hand, orbitTile],
      melds: round.melds,
      winType: 'ron',
      isMenzen: round.isMenzen,
      isRiichi: round.isRiichi,
      isIppatsu:
        round.isRiichi &&
        round.riichiTurnStamp !== null &&
        round.totalTurnsUsedInRound - round.riichiTurnStamp <= 1,
      roundWind: round.roundWind,
      doras: round.doras,
      uraDoras: round.uraDoras,
      turnsElapsedInHand: round.turnsElapsedInHand,
      turnsLeft: round.turnsLeft,
      characterId: env.characterId,
      relicIds: env.relicIds,
      yakuBonuses: env.yakuBonuses,
      callCountInHand: round.callCountInHand,
      callCountInRound: round.callCountInRound,
      bossId: round.bossId,
      bossGauge: round.bossGauge,
      bossAdaptedYakuId: round.bossAdaptedYakuId,
    });

    if (ronScore.valid) {
      options.push({
        id: `ron_${orbitIndex}`,
        orbitIndex,
        tile: orbitTile,
        type: 'ron',
        consumeUids: [],
        label: `🎯 론!! (${ronScore.totalHan}판)`,
        hasYaku: true,
        previewYakuNames: ronScore.yaku.map((y) => y.name),
        warningText: `✅ 인터셉트 화료! 예상 ${ronScore.finalScore.toLocaleString()}점`,
      });
    }

    // Cannot Chi/Pon/Mingkan while in Riichi, or if Glacius Frost Orbit sealed this slot!
    if (round.isRiichi || round.orbitLockedIndices?.[orbitIndex]) return;

    const matching = round.hand.filter((t) => t.tileId === orbitTile.tileId);

    // 2. Ming-Kan (3 identical in hand)
    if (matching.length >= 3) {
      const consume = matching.slice(0, 3);
      const rem = round.hand.filter((t) => !consume.some((c) => c.uid === t.uid));
      const nextMeld: Meld = {
        type: 'mingkan',
        tiles: [...consume, orbitTile],
        open: true,
        baseTileId: orbitTile.tileId,
      };
      const est = estimateOpenYakuPotential(rem, [...round.melds, nextMeld], env);
      options.push({
        id: `mingkan_${orbitIndex}`,
        orbitIndex,
        tile: orbitTile,
        type: 'mingkan',
        consumeUids: consume.map((t) => t.uid),
        label: '💥 명깡!',
        hasYaku: est.hasYaku,
        previewYakuNames: est.names,
        warningText: est.hasYaku
          ? `✅ ${est.names[0]} 확보 (+800칩 & 도라+1)`
          : '🚨 주의: 울면 역 없음 상태가 될 수 있습니다!',
      });
    }

    // 3. Pon (2 identical in hand)
    if (matching.length >= 2) {
      const consume = matching.slice(0, 2);
      const rem = round.hand.filter((t) => !consume.some((c) => c.uid === t.uid));
      const nextMeld: Meld = {
        type: 'pon',
        tiles: [...consume, orbitTile],
        open: true,
        baseTileId: orbitTile.tileId,
      };
      const est = estimateOpenYakuPotential(rem, [...round.melds, nextMeld], env);
      options.push({
        id: `pon_${orbitIndex}`,
        orbitIndex,
        tile: orbitTile,
        type: 'pon',
        consumeUids: consume.map((t) => t.uid),
        label: '⚡ 트리플(펑)',
        hasYaku: est.hasYaku,
        previewYakuNames: est.names,
        warningText: est.hasYaku
          ? `✅ ${est.names[0]} 확보됨`
          : '🚨 주의: 울면 역 없음 상태가 됩니다!',
      });
    }

    // 4. Chi (all valid sequence combinations!)
    const chiCombos = getChiCombinations(round.hand, orbitTile.tileId);
    chiCombos.forEach(([c1, c2], comboIdx) => {
      const rem = round.hand.filter((t) => t.uid !== c1.uid && t.uid !== c2.uid);
      const sortedMeldTiles = [c1, c2, orbitTile].sort((a, b) => a.tileId - b.tileId);
      const nextMeld: Meld = {
        type: 'chi',
        tiles: sortedMeldTiles,
        open: true,
        baseTileId: sortedMeldTiles[0].tileId,
      };
      const est = estimateOpenYakuPotential(rem, [...round.melds, nextMeld], env);
      const shapeStr = sortedMeldTiles.map((t) => getTileDisplay(t.tileId).label).join('-');
      options.push({
        id: `chi_${orbitIndex}_${comboIdx}`,
        orbitIndex,
        tile: orbitTile,
        type: 'chi',
        consumeUids: [c1.uid, c2.uid],
        label: chiCombos.length > 1 ? `🔗치(${shapeStr})` : '🔗 링크(치)',
        hasYaku: est.hasYaku,
        previewYakuNames: est.names,
        warningText: est.hasYaku
          ? `✅ ${est.names[0]} 확보됨`
          : '🚨 주의: 울면 역 없음 상태가 됩니다!',
      });
    });
  });

  return options;
}

export function evaluateRailSynergy(tile: TileInstance | null, env: CoachEnv): RailSynergy {
  if (!tile || env.round.phase !== 'draw') return { badge: null, label: '' };
  const { round } = env;

  const testHand = [...round.hand, tile];
  const winTest = scoreHand({
    concealedTiles: testHand,
    melds: round.melds,
    winType: 'tsumo',
    isMenzen: round.isMenzen,
    isRiichi: round.isRiichi,
    isIppatsu: false,
    roundWind: round.roundWind,
    doras: round.doras,
    uraDoras: [],
    turnsElapsedInHand: round.turnsElapsedInHand + 1,
    turnsLeft: Math.max(0, round.turnsLeft - 1),
    characterId: env.characterId,
    relicIds: env.relicIds,
    yakuBonuses: env.yakuBonuses,
    callCountInHand: round.callCountInHand,
    callCountInRound: round.callCountInRound,
    bossId: round.bossId,
  });

  if (winTest.valid) {
    return { badge: 'win', label: '★완성!' };
  }

  // Check if picking this tile allows a Tenpai discard
  for (let i = 0; i < testHand.length; i += 1) {
    const sub = testHand.filter((_, idx) => idx !== i);
    const waits = findTenpaiWaits(tilesToCounts(sub), round.melds);
    if (waits.length > 0) {
      return { badge: 'tenpai', label: '⚡텐파이' };
    }
  }

  // Check if it increases completed sets
  if (countCompleteSetsInHand(testHand) > countCompleteSetsInHand(round.hand)) {
    return { badge: 'meld', label: '+묶음' };
  }

  // Check if it forms a pair
  if (round.hand.some((t) => t.tileId === tile.tileId)) {
    return { badge: 'pair', label: '+짝' };
  }

  return { badge: null, label: '' };
}

export function computeYakuRadar(round: RoundState): YakuRadarItem[] {
  const allTiles: TileInstance[] = [...round.hand];
  for (const m of round.melds) allTiles.push(...m.tiles);
  const allIds = allTiles.map((t) => t.tileId);
  const counts = tilesToCounts(allTiles);

  const suitCounts = { ruby: 0, cobalt: 0, emerald: 0, honor: 0 };
  for (const id of allIds) {
    if (isHonor(id)) suitCounts.honor += 1;
    else {
      const s = getSuit(id);
      if (s === 'ruby' || s === 'cobalt' || s === 'emerald') suitCounts[s] += 1;
    }
  }

  const maxSuit = Math.max(suitCounts.ruby, suitCounts.cobalt, suitCounts.emerald);
  const simplesCount = allIds.filter(isSimple).length;
  const pairsCount = counts.filter((c) => c >= 2).length;
  const tripletsCount =
    counts.filter((c) => c >= 3).length +
    round.melds.filter((m) => m.type !== 'chi').length;
  const dragonTiles = counts[31] + counts[32] + counts[33];

  const items: YakuRadarItem[] = [
    {
      id: 'chinitsu',
      name: '순수 단색 (청일색)',
      current: Math.min(14, maxSuit),
      target: 14,
      han: round.isMenzen ? 6 : 5,
      completed: maxSuit >= 14,
    },
    {
      id: 'honitsu',
      name: '단색 공명 (혼일색)',
      current: Math.min(14, maxSuit + suitCounts.honor),
      target: 14,
      han: round.isMenzen ? 3 : 2,
      completed: maxSuit + suitCounts.honor >= 14 && suitCounts.honor > 0,
    },
    {
      id: 'tanyao',
      name: '중앙 돌파 (탕야오)',
      current: Math.min(14, simplesCount),
      target: 14,
      han: 1,
      completed: simplesCount >= 14,
    },
    {
      id: 'toitoi',
      name: '트리플 폭주 (또이또이)',
      current: Math.min(4, tripletsCount),
      target: 4,
      han: 3,
      completed: tripletsCount >= 4,
    },
    {
      id: 'chiitoitsu',
      name: '세븐 페어 (치또이츠)',
      current: Math.min(7, pairsCount),
      target: 7,
      han: 2,
      completed: round.isMenzen && pairsCount >= 7,
    },
    {
      id: 'daisangen',
      name: '🌟 삼원 각성 (대삼원)',
      current: Math.min(9, dragonTiles),
      target: 9,
      han: 13,
      completed: counts[31] >= 3 && counts[32] >= 3 && counts[33] >= 3,
    },
  ];

  return items
    .filter((item) => item.id !== 'chiitoitsu' || round.isMenzen)
    .sort((a, b) => b.current / b.target - a.current / a.target)
    .slice(0, 4);
}
