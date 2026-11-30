import { HONOR_TILE_IDS, isNumberTile, wrapNextTileId } from './tileUtils';
import type { RoundState, TileId, TileInstance } from './types';

export interface BossTelegraph {
  readonly imminent: boolean;
  readonly message: string | null;
  readonly affectsRails: boolean;
}

export interface OrbitBuildOptions {
  readonly bossId: string | null;
  readonly turnNumber?: number;
  readonly doras?: readonly TileId[];
  readonly bossGauge?: number;
  readonly playerWaits?: readonly TileId[];
}

export interface OrbitBuildResult {
  readonly orbit: TileInstance[];
  readonly remainingWall: TileInstance[];
  readonly orbitLockedIndices: boolean[];
  readonly orbitHiddenIndices: boolean[];
}

export function getBossUpcomingTelegraph(round: RoundState): BossTelegraph {
  if (!round.bossId) {
    return { imminent: false, message: null, affectsRails: false };
  }
  const nextTurnNum = round.totalTurnsUsedInRound + 1;

  if (round.bossId === 'B1A' && nextTurnNum > 0 && nextTurnNum % 3 === 0) {
    return {
      imminent: true,
      message: '⚠️ 사전 예고: 다음 드로우 후 글라시우스 [패산 동결]이 1열을 얼립니다!',
      affectsRails: true,
    };
  }
  if (round.bossId === 'B2B' && nextTurnNum > 0 && nextTurnNum % 3 === 0) {
    return {
      imminent: true,
      message: '⚠️ 사전 예고: 다음 턴 종료 시 크로노스 [시간 순환]으로 패산 숫자가 +1 변화합니다!',
      affectsRails: true,
    };
  }
  if (round.bossId === 'B3B' && round.bossGauge >= 5) {
    return {
      imminent: true,
      message: '🚨 아카식 대항 화료 직전 (5/6)! 지금 리치·론으로 카운터 ×1.5를 꽂으세요!',
      affectsRails: false,
    };
  }
  return { imminent: false, message: null, affectsRails: false };
}

export function buildOrbitForTurn(
  wall: readonly TileInstance[],
  slotCount: number,
  bossIdOrOpts: string | null | OrbitBuildOptions,
  rng: () => number = Math.random,
): OrbitBuildResult {
  const opts: OrbitBuildOptions =
    typeof bossIdOrOpts === 'object' && bossIdOrOpts !== null
      ? bossIdOrOpts
      : { bossId: bossIdOrOpts };

  const bossId = opts.bossId;
  const turnNum = opts.turnNumber ?? 0;
  const nextWall = [...wall];
  const orbit: TileInstance[] = [];

  // B2A Tempest: forces 2 Sacred Relic (31..33) tiles into Orbit every turn
  if (bossId === 'B2A') {
    let forcedCount = 0;
    while (forcedCount < 2 && orbit.length < slotCount) {
      const honorIdx = nextWall.findIndex((t) => t.tileId >= 31);
      if (honorIdx !== -1) {
        const [found] = nextWall.splice(honorIdx, 1);
        orbit.push(found);
      } else {
        const randomHonor = HONOR_TILE_IDS[Math.floor(rng() * HONOR_TILE_IDS.length)];
        orbit.push({
          uid: `storm_${randomHonor}_${Math.floor(rng() * 1000000)}`,
          tileId: randomHonor,
        });
      }
      forcedCount += 1;
    }
  }

  // B3A Aureus: Golden Vein injects 1 active Dora tile as a Golden Tile into Orbit slot 0!
  if (bossId === 'B3A' && opts.doras && opts.doras.length > 0 && orbit.length < slotCount) {
    const targetDora = opts.doras[Math.floor(rng() * opts.doras.length)];
    const doraIdx = nextWall.findIndex((t) => t.tileId === targetDora);
    if (doraIdx !== -1) {
      const [found] = nextWall.splice(doraIdx, 1);
      orbit.push({ ...found, isGolden: true });
    } else {
      orbit.push({
        uid: `vein_${targetDora}_${Math.floor(rng() * 1000000)}`,
        tileId: targetDora,
        isGolden: true,
      });
    }
  }

  // B3B Akashic: Void Interference — when gauge >= 4 & player is Tenpai, slip 1 wait tile into Orbit!
  if (
    bossId === 'B3B' &&
    (opts.bossGauge ?? 0) >= 4 &&
    opts.playerWaits &&
    opts.playerWaits.length > 0 &&
    orbit.length < slotCount
  ) {
    const waitTileId = opts.playerWaits[Math.floor(rng() * opts.playerWaits.length)];
    const waitIdx = nextWall.findIndex((t) => t.tileId === waitTileId);
    if (waitIdx !== -1) {
      const [found] = nextWall.splice(waitIdx, 1);
      orbit.push(found);
    } else {
      orbit.push({
        uid: `void_${waitTileId}_${Math.floor(rng() * 1000000)}`,
        tileId: waitTileId,
      });
    }
  }

  while (orbit.length < slotCount && nextWall.length > 0) {
    const popped = nextWall.shift();
    if (popped) orbit.push(popped);
  }

  // B2B Chronos: Golden Clockwork Orbit — on even turns (>0), number tiles in Orbit become Golden (+300 Chips)!
  const finalOrbit =
    bossId === 'B2B' && turnNum > 0 && turnNum % 2 === 0
      ? orbit.map((t) => (isNumberTile(t.tileId) ? { ...t, isGolden: true } : t))
      : orbit;

  // B1A Glacius: Frost Orbit — on even turns (>0), slot 0 is frost-sealed (blocks Chi/Pon, Ron pierces!)
  const orbitLockedIndices = finalOrbit.map(
    (_, idx) => bossId === 'B1A' && turnNum > 0 && turnNum % 2 === 0 && idx === 0,
  );

  // B1B Mirage: Mirage Veil — last orbit slot is veiled unless peek/Riichi sees through!
  const orbitHiddenIndices = finalOrbit.map(
    (_, idx) => bossId === 'B1B' && idx === finalOrbit.length - 1,
  );

  return {
    orbit: finalOrbit,
    remainingWall: nextWall,
    orbitLockedIndices,
    orbitHiddenIndices,
  };
}

let bossTriggerSeq = 1;

export function applyBossTurnTrigger(
  round: RoundState,
  rng: () => number = Math.random,
): RoundState {
  if (!round.bossId) return round;

  let next = round;

  if (
    round.bossId === 'B1A' &&
    round.totalTurnsUsedInRound > 0 &&
    round.totalTurnsUsedInRound % 3 === 0
  ) {
    const unfrozenIndices = round.frozenColumns
      .map((f, idx) => (!f ? idx : -1))
      .filter((idx) => idx !== -1);
    if (unfrozenIndices.length > 0) {
      const targetCol = unfrozenIndices[Math.floor(rng() * unfrozenIndices.length)];
      const nextFrozen = [...round.frozenColumns];
      nextFrozen[targetCol] = true;
      const msg = `🧊 글라시우스 [패산 동결]! ${targetCol + 1}번 열이 얼어붙었습니다!`;
      bossTriggerSeq += 1;
      next = {
        ...next,
        frozenColumns: nextFrozen,
        bossWarningBanner: msg,
        lastBossTrigger: { id: bossTriggerSeq, bossId: 'B1A', kind: 'freeze', message: msg },
      };
    }
  }

  if (
    round.bossId === 'B2B' &&
    round.totalTurnsUsedInRound > 0 &&
    round.totalTurnsUsedInRound % 3 === 0
  ) {
    const shiftedRails = round.rails.map((col) =>
      col.map((tile) =>
        tile && isNumberTile(tile.tileId)
          ? { ...tile, tileId: wrapNextTileId(tile.tileId) }
          : tile,
      ),
    );
    const msg = '⚙️ 크로노스 [시간 순환]! 4열 패산의 숫자가 +1 순환했습니다!';
    bossTriggerSeq += 1;
    next = {
      ...next,
      rails: shiftedRails,
      bossWarningBanner: msg,
      lastBossTrigger: { id: bossTriggerSeq, bossId: 'B2B', kind: 'time_shift', message: msg },
    };
  }

  if (round.bossId === 'B3B') {
    const nextGauge = round.bossGauge + 1;
    if (nextGauge >= 6) {
      const msg = '👁️ 아카식 [대항 화료] 발동! 플레이어 턴 -3 감소!!';
      bossTriggerSeq += 1;
      next = {
        ...next,
        bossGauge: 0,
        turnsLeft: Math.max(0, next.turnsLeft - 3),
        bossWarningBanner: msg,
        lastBossTrigger: { id: bossTriggerSeq, bossId: 'B3B', kind: 'boss_strike', message: msg },
      };
    } else {
      next = {
        ...next,
        bossGauge: nextGauge,
        bossWarningBanner:
          nextGauge >= 4
            ? `👁️ 아카식 텐파이 게이지 ${nextGauge}/6! 공허 간섭 발동 — 리치·론 카운터 ×1.5!`
            : null,
      };
    }
  }

  return next;
}

export function getBossCallTurnCost(bossId: string | null): number {
  return bossId === 'B2B' ? 1 : 0;
}
