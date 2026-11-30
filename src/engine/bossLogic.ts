import { HONOR_TILE_IDS, isNumberTile, wrapNextTileId } from './tileUtils';
import type { RoundState, TileInstance } from './types';

export function buildOrbitForTurn(
  wall: readonly TileInstance[],
  slotCount: number,
  bossId: string | null,
  rng: () => number = Math.random,
): { orbit: TileInstance[]; remainingWall: TileInstance[] } {
  const nextWall = [...wall];
  const orbit: TileInstance[] = [];

  // Boss B2A Tempest: injects 2 honor tiles into orbit every turn
  if (bossId === 'B2A') {
    let forcedCount = 0;
    while (forcedCount < 2 && orbit.length < slotCount) {
      const honorIdx = nextWall.findIndex((t) => t.tileId >= 27);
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

  while (orbit.length < slotCount && nextWall.length > 0) {
    const popped = nextWall.shift();
    if (popped) orbit.push(popped);
  }

  return { orbit, remainingWall: nextWall };
}

export function applyBossTurnTrigger(
  round: RoundState,
  rng: () => number = Math.random,
): RoundState {
  if (!round.bossId) return round;

  let next = round;

  // B1A Glacius: every 3 turns freeze 1 unfrozen column
  if (round.bossId === 'B1A' && round.totalTurnsUsedInRound > 0 && round.totalTurnsUsedInRound % 3 === 0) {
    const unfrozenIndices = round.frozenColumns
      .map((f, idx) => (!f ? idx : -1))
      .filter((idx) => idx !== -1);
    if (unfrozenIndices.length > 0) {
      const targetCol = unfrozenIndices[Math.floor(rng() * unfrozenIndices.length)];
      const nextFrozen = [...round.frozenColumns];
      nextFrozen[targetCol] = true;
      next = {
        ...next,
        frozenColumns: nextFrozen,
        bossWarningBanner: `🧊 글라시우스 [패산 동결]! ${targetCol + 1}번 열이 얼어붙었습니다!`,
      };
    }
  }

  // B2B Chronos: every 3 turns increment rail numbers +1 (9 -> 1)
  if (round.bossId === 'B2B' && round.totalTurnsUsedInRound > 0 && round.totalTurnsUsedInRound % 3 === 0) {
    const shiftedRails = round.rails.map((col) =>
      col.map((tile) =>
        tile && isNumberTile(tile.tileId)
          ? { ...tile, tileId: wrapNextTileId(tile.tileId) }
          : tile,
      ),
    );
    next = {
      ...next,
      rails: shiftedRails,
      bossWarningBanner: '⚙️ 크로노스 [시간 순환]! 4열 패산의 숫자가 +1 순환했습니다!',
    };
  }

  // B3B Akashic: builds 6-turn Boss Tenpai gauge -> at 6 deals -3 Turns to player
  if (round.bossId === 'B3B') {
    const nextGauge = round.bossGauge + 1;
    if (nextGauge >= 6) {
      next = {
        ...next,
        bossGauge: 0,
        turnsLeft: Math.max(0, next.turnsLeft - 3),
        bossWarningBanner: '👁️ 아카식 [대항 화료] 발동! 플레이어 턴 -3 감소!!',
      };
    } else {
      next = {
        ...next,
        bossGauge: nextGauge,
        bossWarningBanner:
          nextGauge >= 4
            ? `👁️ 아카식 텐파이 게이지 ${nextGauge}/6! 지금 리치·론 성공 시 카운터 ×1.5!`
            : null,
      };
    }
  }

  return next;
}

export function getBossCallTurnCost(bossId: string | null): number {
  return bossId === 'B2B' ? 1 : 0;
}
