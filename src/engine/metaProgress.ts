import type { CharacterId, MetaProgress } from './types';

export const DEFAULT_META_PROGRESS: MetaProgress = {
  unlockedCharacters: ['luna'],
  cumulativeCalls: 0,
  openRoundsCleared: 0,
  manganAchieved: false,
  act1Cleared: false,
  oracleShards: 0,
  tutorialCompleted: false,
  highestActCleared: 0,
};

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
  return {
    unlocked: false,
    current: 0,
    target: 1,
    text: '만관(4판+) 1회 달성 또는 Act 1 보스 격파 시 해금!',
  };
}
