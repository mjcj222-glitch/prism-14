import { applyBossTurnTrigger, buildOrbitForTurn, getBossCallTurnCost } from './bossLogic';
import { GAME_CONFIG, getCharacterDef } from './dataLoader';
import { evaluateOrbitCalls } from './discardCoach';
import { findTenpaiWaits } from './handEvaluator';
import { evaluateUnlocks } from './metaProgress';
import {
  drawRandomDoraId,
  getOrbitSlotCount,
  getRiichiWager,
  pickEliteRelicChoices,
} from './roundHelpers';
import { shiftTileId, sortTiles, tilesToCounts } from './tileUtils';
import type {
  ActiveSkillMode,
  CutscenePayload,
  GameState,
  Meld,
  MetaProgress,
  RoundState,
  TileId,
  TileInstance,
} from './types';
import { scoreHand } from './yakuScorer';

let cutsceneCounter = 100;
export function nextCutsceneId(): number {
  cutsceneCounter += 1;
  return cutsceneCounter;
}

export function advanceOrbitAndTurn(
  round: RoundState,
  state: GameState,
  rng: () => number,
): RoundState {
  const orbitSlots = getOrbitSlotCount(state.relicIds, state.extraOrbitSlots);
  const { orbit, remainingWall } = buildOrbitForTurn(round.wall, orbitSlots, round.bossId, rng);
  const stepped: RoundState = {
    ...round,
    wall: remainingWall,
    orbit,
    phase: round.turnsLeft <= 0 ? 'game_over' : 'draw',
    statusMessage:
      round.turnsLeft <= 0
        ? '턴이 모두 소진되었습니다…'
        : '4열 패산에서 1장을 뽑거나 유실 궤도에서 울기를 시도하세요!',
  };
  return stepped.phase === 'draw' ? applyBossTurnTrigger(stepped, rng) : stepped;
}

export function triggerWinResolution(
  state: GameState,
  round: RoundState,
  winType: 'tsumo' | 'ron',
  concealedTiles: readonly TileInstance[],
  rng: () => number,
): GameState {
  const isIppatsu =
    round.isRiichi &&
    round.riichiTurnStamp !== null &&
    round.totalTurnsUsedInRound - round.riichiTurnStamp <= 1;

  const breakdown = scoreHand({
    concealedTiles,
    melds: round.melds,
    winType,
    isMenzen: round.isMenzen,
    isRiichi: round.isRiichi,
    isIppatsu,
    roundWind: round.roundWind,
    doras: round.doras,
    uraDoras: round.uraDoras,
    turnsElapsedInHand: round.turnsElapsedInHand,
    turnsLeft: round.turnsLeft,
    characterId: state.characterId,
    relicIds: state.relicIds,
    yakuBonuses: state.yakuBonuses,
    yakumanMultBonus: state.yakumanMultBonus,
    callCountInHand: round.callCountInHand,
    callCountInRound: round.callCountInRound,
    bossId: round.bossId,
    bossGauge: round.bossGauge,
    bossAdaptedYakuId: round.bossAdaptedYakuId,
  });

  if (!breakdown.valid) return state;

  const charDef = getCharacterDef(state.characterId);
  const newRoundScore = round.roundScore + breakdown.finalScore;
  const isOverkill =
    newRoundScore >= Math.round(round.targetScore * GAME_CONFIG.roundScaling.overkillThreshold);
  const overkillBonus =
    newRoundScore >= round.targetScore && isOverkill
      ? GAME_CONFIG.roundScaling.overkillBonusGold
      : 0;

  const resetBossGauge =
    round.bossId === 'B3B' && round.bossGauge >= 4 && (round.isRiichi || winType === 'ron');

  const isRealBattle = state.screen === 'battle';
  const nextMetaBase: MetaProgress = {
    ...state.meta,
    manganAchieved: state.meta.manganAchieved || (isRealBattle && breakdown.totalHan >= 4),
    openRoundsCleared:
      isRealBattle && newRoundScore >= round.targetScore && !round.isMenzen
        ? state.meta.openRoundsCleared + 1
        : state.meta.openRoundsCleared,
    act1Cleared:
      isRealBattle && newRoundScore >= round.targetScore && state.act === 1 && round.nodeType === 'boss'
        ? true
        : state.meta.act1Cleared,
    highestActCleared:
      isRealBattle && newRoundScore >= round.targetScore && round.nodeType === 'boss'
        ? Math.max(state.meta.highestActCleared, state.act)
        : state.meta.highestActCleared,
  };
  const { nextMeta, newlyUnlocked } = evaluateUnlocks(nextMetaBase);

  const eliteRelicChoices =
    newRoundScore >= round.targetScore && round.nodeType === 'elite'
      ? pickEliteRelicChoices(state.relicIds, rng)
      : [];

  const cutscene: CutscenePayload = {
    id: nextCutsceneId(),
    kind: 'win',
    characterId: state.characterId,
    title: winType === 'ron' ? '🎯 RON!! 인터셉트 화료!' : '✨ TSUMO!! 운명의 공명!',
    subtitle: `${breakdown.tierName} · ${breakdown.totalHan}판 · ${breakdown.finalScore.toLocaleString()}점`,
    winType,
    scoreBreakdown: breakdown,
    uraDoras: round.isRiichi ? round.uraDoras : undefined,
    isOverkill: newRoundScore >= round.targetScore && isOverkill,
    quote: breakdown.isYakuman ? charDef.lines.yakuman : charDef.lines.win,
  };

  return {
    ...state,
    meta: nextMeta,
    newlyUnlockedIds: [...new Set([...state.newlyUnlockedIds, ...newlyUnlocked])],
    cutscene,
    round: {
      ...round,
      hand: sortTiles(concealedTiles),
      roundScore: newRoundScore,
      phase: 'win_anim',
      lastWinBreakdown: breakdown,
      lastWinType: winType,
      overkillBonus,
      eliteRelicChoices,
      bossGauge: resetBossGauge ? 0 : round.bossGauge,
      bossAdaptedYakuId:
        round.bossId === 'B3A' && !breakdown.isYakuman
          ? breakdown.topNonYakumanYakuId
          : round.bossAdaptedYakuId,
      statusMessage: `${breakdown.tierName} ${breakdown.finalScore.toLocaleString()}점 달성!`,
    },
  };
}

export function resolveDrawRail(state: GameState, colIndex: number, rng: () => number): GameState {
  const round = state.round;
  if (!round || round.phase !== 'draw') return state;
  const col = round.rails[colIndex];
  if (!col || !col[0]) return state;

  if (round.frozenColumns[colIndex]) {
    const nextFrozen = [...round.frozenColumns];
    nextFrozen[colIndex] = false;
    const nextTurns = Math.max(0, round.turnsLeft - 1);
    const thawed: RoundState = {
      ...round,
      frozenColumns: nextFrozen,
      turnsLeft: nextTurns,
      totalTurnsUsedInRound: round.totalTurnsUsedInRound + 1,
      statusMessage: `🔥 ${colIndex + 1}번 열의 빙결을 해동했습니다! (1턴 소모)`,
    };
    return {
      ...state,
      round:
        nextTurns <= 0 ? { ...thawed, phase: 'game_over' } : advanceOrbitAndTurn(thawed, state, rng),
    };
  }

  const drawn = col[0];
  const nextWall = [...round.wall];
  const refillTile = nextWall.shift() ?? null;
  const nextRails = round.rails.map((c, idx) =>
    idx === colIndex ? [c[1], c[2], refillTile] : c,
  );
  const nextHand = sortTiles([...round.hand, drawn]);
  const nextTurnsLeft = Math.max(0, round.turnsLeft - 1);

  const updatedRound: RoundState = {
    ...round,
    wall: nextWall,
    rails: nextRails,
    hand: nextHand,
    turnsLeft: nextTurnsLeft,
    turnsElapsedInHand: round.turnsElapsedInHand + 1,
    totalTurnsUsedInRound: round.totalTurnsUsedInRound + 1,
    activeSkillMode: null,
    phase: 'discard',
  };

  if (state.screen === 'tutorial' && state.tutorialStep === 1 && drawn.tileId === 8) {
    return triggerWinResolution(state, updatedRound, 'tsumo', nextHand, rng);
  }

  const tsumoCheck = scoreHand({
    concealedTiles: nextHand,
    melds: updatedRound.melds,
    winType: 'tsumo',
    isMenzen: updatedRound.isMenzen,
    isRiichi: updatedRound.isRiichi,
    isIppatsu:
      updatedRound.isRiichi &&
      updatedRound.riichiTurnStamp !== null &&
      updatedRound.totalTurnsUsedInRound - updatedRound.riichiTurnStamp <= 1,
    roundWind: updatedRound.roundWind,
    doras: updatedRound.doras,
    uraDoras: updatedRound.uraDoras,
    turnsElapsedInHand: updatedRound.turnsElapsedInHand,
    turnsLeft: updatedRound.turnsLeft,
    characterId: state.characterId,
    relicIds: state.relicIds,
    yakuBonuses: state.yakuBonuses,
    yakumanMultBonus: state.yakumanMultBonus,
    callCountInHand: updatedRound.callCountInHand,
    callCountInRound: updatedRound.callCountInRound,
    bossId: updatedRound.bossId,
    bossGauge: updatedRound.bossGauge,
    bossAdaptedYakuId: updatedRound.bossAdaptedYakuId,
  });

  if (updatedRound.isRiichi) {
    if (tsumoCheck.valid) {
      return triggerWinResolution(state, updatedRound, 'tsumo', nextHand, rng);
    }
    const autoDiscarded: RoundState = {
      ...updatedRound,
      hand: round.hand,
      discards: [...round.discards, drawn],
      statusMessage: '⚡ 리치 중 자동 버림! 다음 패를 노립니다…',
    };
    return { ...state, round: advanceOrbitAndTurn(autoDiscarded, state, rng) };
  }

  return {
    ...state,
    round: {
      ...updatedRound,
      statusMessage: tsumoCheck.valid
        ? `✨ 공명 완성 가능! (${tsumoCheck.tierName} ${tsumoCheck.totalHan}판) [✨ 공명 완성!] 버튼을 누르세요!`
        : '손패에서 필요 없는 패 1장을 선택해 버리세요.',
    },
  };
}

export function resolveCallOrbit(state: GameState, callId: string, rng: () => number): GameState {
  const round = state.round;
  if (!round || round.phase !== 'draw') return state;
  const calls = evaluateOrbitCalls({
    round,
    characterId: state.characterId,
    relicIds: state.relicIds,
    yakuBonuses: state.yakuBonuses,
  });
  const chosen = calls.find((c) => c.id === callId);
  if (!chosen) return state;

  if (chosen.type === 'ron') {
    const nextOrbit = round.orbit.filter((_, idx) => idx !== chosen.orbitIndex);
    return triggerWinResolution(
      state,
      { ...round, orbit: nextOrbit },
      'ron',
      [...round.hand, chosen.tile],
      rng,
    );
  }

  const consumedTiles = round.hand.filter((t) => chosen.consumeUids.includes(t.uid));
  const remainingHand = round.hand.filter((t) => !chosen.consumeUids.includes(t.uid));
  const nextOrbit = round.orbit.filter((_, idx) => idx !== chosen.orbitIndex);
  const meldTiles = sortTiles([...consumedTiles, chosen.tile]);
  const newMeld: Meld = {
    type: chosen.type,
    tiles: meldTiles,
    open: true,
    baseTileId: meldTiles[0].tileId,
  };

  const callTurnCost = getBossCallTurnCost(round.bossId);
  const nextWall = [...round.wall];
  const nextDoras = [...round.doras];
  let finalHand = remainingHand;

  if (chosen.type === 'mingkan') {
    const replacement = nextWall.shift();
    if (replacement) finalHand = sortTiles([...finalHand, replacement]);
    const extraDoras = state.relicIds.includes('RL07') ? 2 : 1;
    for (let i = 0; i < extraDoras; i += 1) {
      nextDoras.push(drawRandomDoraId(nextWall, rng));
    }
  }

  const { nextMeta, newlyUnlocked } = evaluateUnlocks({
    ...state.meta,
    cumulativeCalls: state.meta.cumulativeCalls + 1,
  });
  const charDef = getCharacterDef(state.characterId);

  return {
    ...state,
    meta: nextMeta,
    newlyUnlockedIds: [...new Set([...state.newlyUnlockedIds, ...newlyUnlocked])],
    cutscene: {
      id: nextCutsceneId(),
      kind: 'eye',
      characterId: state.characterId,
      title: chosen.label,
      subtitle: chosen.type === 'mingkan' ? '+800칩 & 추가 도라 개방!' : '0턴 프리 액션 울기!',
      quote: charDef.lines.call,
    },
    round: {
      ...round,
      wall: nextWall,
      orbit: nextOrbit,
      hand: finalHand,
      melds: [...round.melds, newMeld],
      doras: nextDoras,
      isMenzen: false,
      turnsLeft: Math.max(0, round.turnsLeft - callTurnCost),
      callCountInHand: round.callCountInHand + 1,
      callCountInRound: round.callCountInRound + 1,
      phase: 'discard',
      activeSkillMode: null,
      statusMessage: `${chosen.label} 성공! 손패에서 1장을 버리거나 공명을 완성하세요!`,
    },
  };
}

export function resolveDeclareRiichi(state: GameState): GameState {
  const round = state.round;
  if (!round || round.phase !== 'draw' || !round.isMenzen || round.isRiichi) return state;
  const waits = findTenpaiWaits(tilesToCounts(round.hand), round.melds);
  if (waits.length === 0) return state;
  const wager = getRiichiWager(state.characterId, state.relicIds);
  if (round.turnsLeft < wager) return state;
  const charDef = getCharacterDef(state.characterId);

  return {
    ...state,
    cutscene: {
      id: nextCutsceneId(),
      kind: 'eye',
      characterId: state.characterId,
      title: '⚡ RIICHI OVERDRIVE!!',
      subtitle: `턴 ${wager} 공탁 · +1판 · 일발 찬스 · 뒷도라 ${round.uraDoras.length}장`,
      quote: charDef.lines.riichi,
    },
    round: {
      ...round,
      isRiichi: true,
      turnsLeft: round.turnsLeft - wager,
      riichiTurnStamp: round.totalTurnsUsedInRound,
      activeSkillMode: null,
      statusMessage:
        '⚡ 리치 오버드라이브 발동! 패산(쯔모) 또는 유실 궤도(론)에서 대기패를 노리세요!',
    },
  };
}

export function resolveKanFromHand(
  state: GameState,
  kind: 'ankan' | 'kakan',
  tileIdOrUid: TileId | string,
  rng: () => number,
): GameState {
  const round = state.round;
  if (!round || round.phase !== 'discard' || round.isRiichi) return state;

  const nextWall = [...round.wall];
  const nextDoras = [...round.doras];
  const extraDoras = state.relicIds.includes('RL07') ? 2 : 1;

  if (kind === 'ankan' && typeof tileIdOrUid === 'number') {
    const copies = round.hand.filter((t) => t.tileId === tileIdOrUid);
    if (copies.length < 4) return state;
    const four = copies.slice(0, 4);
    const rem = round.hand.filter((t) => !four.some((f) => f.uid === t.uid));
    const replacement = nextWall.shift();
    for (let i = 0; i < extraDoras; i += 1) nextDoras.push(drawRandomDoraId(nextWall, rng));
    return {
      ...state,
      round: {
        ...round,
        wall: nextWall,
        hand: replacement ? sortTiles([...rem, replacement]) : rem,
        melds: [...round.melds, { type: 'ankan', tiles: four, open: false, baseTileId: tileIdOrUid }],
        doras: nextDoras,
        statusMessage: '💥 암깡 완성! (멘젠 유지 +800칩 & 추가 도라 개방!)',
      },
    };
  }

  if (kind === 'kakan' && typeof tileIdOrUid === 'string') {
    const tile = round.hand.find((t) => t.uid === tileIdOrUid);
    if (!tile) return state;
    const ponIdx = round.melds.findIndex((m) => m.type === 'pon' && m.baseTileId === tile.tileId);
    if (ponIdx === -1) return state;
    const rem = round.hand.filter((t) => t.uid !== tile.uid);
    const replacement = nextWall.shift();
    for (let i = 0; i < extraDoras; i += 1) nextDoras.push(drawRandomDoraId(nextWall, rng));
    const nextMelds = round.melds.map((m, idx) =>
      idx === ponIdx ? { ...m, type: 'kakan' as const, tiles: [...m.tiles, tile] } : m,
    );
    return {
      ...state,
      round: {
        ...round,
        wall: nextWall,
        hand: replacement ? sortTiles([...rem, replacement]) : rem,
        melds: nextMelds,
        doras: nextDoras,
        statusMessage: '💥 가깡 성공! (+800칩 & 추가 도라 개방!)',
      },
    };
  }
  return state;
}

export function resolveSetSkillMode(state: GameState, mode: ActiveSkillMode): GameState {
  const round = state.round;
  if (!round || round.isRiichi) return state;
  if (mode === null) return { ...state, round: { ...round, activeSkillMode: null } };
  const cost = mode === 'fate_transmute' ? 2 : 1;
  if (round.mana < cost) return state;
  return {
    ...state,
    round: {
      ...round,
      peekActive: mode === 'starlight_peek' ? true : round.peekActive,
      activeSkillMode: mode,
      statusMessage:
        mode === 'starlight_peek'
          ? '🌠 성좌 투시! 숨겨진 2~3번째 줄에서 앞줄로 끌어올 패를 클릭하세요!'
          : mode === 'shift_number'
            ? '✨ 변형할 숫자 패를 선택해 +1 / -1 조절하세요!'
            : mode === 'foxfire_snatch'
              ? '🦊 유실 궤도에서 0턴 강제 획득할 패를 클릭하세요!'
              : '⚙️ 도라와 똑같은 패로 변성할 손패 1장을 클릭하세요!',
    },
  };
}

export function resolveShiftTile(
  state: GameState,
  tileUid: string,
  delta: number,
  rng: () => number,
): GameState {
  const round = state.round;
  if (!round || round.isRiichi || round.mana < 1) return state;
  const maxDelta = state.relicIds.includes('RL05') ? 2 : 1;
  if (Math.abs(delta) > maxDelta || delta === 0) return state;
  const target = round.hand.find((t) => t.uid === tileUid);
  if (!target) return state;
  const shifted = shiftTileId(target.tileId, delta);
  if (shifted === null) return state;

  const refunded = state.relicIds.includes('RL_MIRO') && rng() < 0.5;
  return {
    ...state,
    round: {
      ...round,
      hand: sortTiles(round.hand.map((t) => (t.uid === target.uid ? { ...t, tileId: shifted } : t))),
      mana: round.mana - (refunded ? 0 : 1),
      activeSkillMode: null,
      statusMessage: refunded
        ? '🔮 태엽 프리즘 발동! 숫자를 변형하고 마력 1을 환급받았습니다!'
        : '✨ 숫자 패 변형 완료!',
    },
  };
}
