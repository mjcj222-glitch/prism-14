import { DEFAULT_CAREER_STATS, DEFAULT_META_PROGRESS } from '../engine/metaProgress';
import type { GameState, MetaProgress } from '../engine/types';

const STORAGE_KEY = 'prism14_neon_oracle_meta_v21';
const ACTIVE_RUN_KEY = 'prism14_neon_oracle_active_run_v2';
const TEXT_SCALE_KEY = 'prism14_text_scale_v1';

export type TextScaleMode = 'normal' | 'large';

export function loadTextScale(): TextScaleMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    return window.localStorage.getItem(TEXT_SCALE_KEY) === 'large' ? 'large' : 'normal';
  } catch {
    return 'normal';
  }
}

export function saveTextScale(scale: TextScaleMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TEXT_SCALE_KEY, scale);
  } catch {
    // Ignore storage errors
  }
}

const RESUMABLE_SCREENS = new Set<GameState['screen']>([
  'map',
  'battle',
  'shop',
  'sanctuary',
  'event',
]);

export function saveActiveRun(state: GameState): void {
  if (typeof window === 'undefined') return;
  if (!RESUMABLE_SCREENS.has(state.screen)) return;
  if (state.round && state.round.phase === 'game_over') {
    clearActiveRun();
    return;
  }
  try {
    const payload: GameState = {
      ...state,
      cutscene: null,
      newlyUnlockedIds: [],
    };
    window.localStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveRun(): GameState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.screen ||
      !RESUMABLE_SCREENS.has(parsed.screen) ||
      !parsed.characterId ||
      !parsed.actMap
    ) {
      return null;
    }
    if (parsed.round && typeof parsed.round.handsWonInRound !== 'number') {
      return {
        ...(parsed as GameState),
        round: { ...parsed.round, handsWonInRound: 0 },
      };
    }
    return parsed as GameState;
  } catch {
    return null;
  }
}

export function clearActiveRun(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_RUN_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadMetaProgress(): MetaProgress {
  if (typeof window === 'undefined') return DEFAULT_META_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_META_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      ...DEFAULT_META_PROGRESS,
      ...parsed,
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters)
        ? parsed.unlockedCharacters
        : DEFAULT_META_PROGRESS.unlockedCharacters,
      blessings:
        parsed.blessings && typeof parsed.blessings === 'object'
          ? parsed.blessings
          : DEFAULT_META_PROGRESS.blessings,
      discoveredRelicIds: Array.isArray(parsed.discoveredRelicIds)
        ? parsed.discoveredRelicIds
        : DEFAULT_META_PROGRESS.discoveredRelicIds,
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds)
        ? parsed.defeatedBossIds
        : DEFAULT_META_PROGRESS.defeatedBossIds,
      overkilledBossIds: Array.isArray(parsed.overkilledBossIds)
        ? parsed.overkilledBossIds
        : DEFAULT_META_PROGRESS.overkilledBossIds,
      discoveredYakuIds: Array.isArray(parsed.discoveredYakuIds)
        ? parsed.discoveredYakuIds
        : DEFAULT_META_PROGRESS.discoveredYakuIds,
      stats: {
        ...DEFAULT_CAREER_STATS,
        ...(parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {}),
      },
    };
  } catch {
    return DEFAULT_META_PROGRESS;
  }
}

export function saveMetaProgress(meta: MetaProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}
