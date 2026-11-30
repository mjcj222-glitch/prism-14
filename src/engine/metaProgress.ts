import { getBlessingDef } from './dataLoader';
import type { CareerStats, CharacterId, MetaProgress } from './types';

export const DEFAULT_CAREER_STATS: CareerStats = {
  totalRuns: 0,
  totalVictories: 0,
  totalHandsWon: 0,
  highestHandScore: 0,
  highestHan: 0,
  totalOverkills: 0,
  totalYakumans: 0,
};

export const DEFAULT_META_PROGRESS: MetaProgress = {
  unlockedCharacters: ['luna'],
  cumulativeCalls: 0,
  openRoundsCleared: 0,
  manganAchieved: false,
  act1Cleared: false,
  oracleShards: 0,
  tutorialCompleted: false,
  highestActCleared: 0,
  blessings: {},
  maxAscensionUnlocked: 0,
  discoveredRelicIds: ['RL_LUNA'],
  defeatedBossIds: [],
  overkilledBossIds: [],
  discoveredYakuIds: [],
  stats: DEFAULT_CAREER_STATS,
};

export function recordRelicsDiscovered(
  meta: MetaProgress,
  relicIds: readonly string[],
): MetaProgress {
  const merged = [...new Set([...meta.discoveredRelicIds, ...relicIds])];
  if (merged.length === meta.discoveredRelicIds.length) return meta;
  return { ...meta, discoveredRelicIds: merged };
}

export function getBlessingLevel(meta: MetaProgress, blessingId: string): number {
  return meta.blessings?.[blessingId] ?? 0;
}

export function getBlessingBonus(meta: MetaProgress, blessingId: string): number {
  const def = getBlessingDef(blessingId);
  if (!def) return 0;
  return getBlessingLevel(meta, blessingId) * def.effectPerLevel;
}

export function buyMetaBlessing(meta: MetaProgress, blessingId: string): MetaProgress {
  const def = getBlessingDef(blessingId);
  if (!def) return meta;
  const curLevel = getBlessingLevel(meta, blessingId);
  if (curLevel >= def.maxLevel) return meta;
  const cost = def.costs[curLevel];
  if (cost === undefined || meta.oracleShards < cost) return meta;

  return {
    ...meta,
    oracleShards: meta.oracleShards - cost,
    blessings: {
      ...meta.blessings,
      [blessingId]: curLevel + 1,
    },
  };
}

export function evaluateUnlocks(meta: MetaProgress): {
  nextMeta: MetaProgress;
  newlyUnlocked: CharacterId[];
} {
  const unlocked = new Set<CharacterId>(meta.unlockedCharacters);
  const newlyUnlocked: CharacterId[] = [];

  if (
    !unlocked.has('kohaku') &&
    (meta.cumulativeCalls >= 10 || meta.openRoundsCleared >= 1)
  ) {
    unlocked.add('kohaku');
    newlyUnlocked.push('kohaku');
  }

  if (!unlocked.has('miro') && (meta.manganAchieved || meta.act1Cleared)) {
    unlocked.add('miro');
    newlyUnlocked.push('miro');
  }

  if (
    !unlocked.has('noa') &&
    (meta.highestActCleared >= 3 || meta.stats.totalYakumans >= 1)
  ) {
    unlocked.add('noa');
    newlyUnlocked.push('noa');
  }

  return {
    nextMeta: {
      ...meta,
      unlockedCharacters: [...unlocked],
    },
    newlyUnlocked,
  };
}

export function getCharacterUnlockProgress(
  charId: CharacterId,
  meta: MetaProgress,
): { unlocked: boolean; current: number; target: number; text: string } {
  const unlocked = meta.unlockedCharacters.includes(charId);
  if (charId === 'luna' || unlocked) {
    return { unlocked: true, current: 1, target: 1, text: '해금 완료' };
  }
  if (charId === 'kohaku') {
    const cur = Math.min(10, meta.cumulativeCalls);
    const left = Math.max(0, 10 - cur);
    return {
      unlocked: false,
      current: cur,
      target: 10,
      text: `울기 ${cur}/10회 — ${left}번만 더 울거나 울기 클리어 시 해금!`,
    };
  }
  if (charId === 'miro') {
    return {
      unlocked: false,
      current: 0,
      target: 1,
      text: '만관(4판+) 1회 달성 또는 Act 1 보스 격파 시 해금!',
    };
  }
  const curAct = Math.min(3, meta.highestActCleared);
  return {
    unlocked: false,
    current: curAct,
    target: 3,
    text: `Act ${curAct}/3 격파 또는 역만 1회 달성 시 해금!`,
  };
}
