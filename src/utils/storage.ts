import { DEFAULT_META_PROGRESS } from '../engine/metaProgress';
import type { MetaProgress } from '../engine/types';

const STORAGE_KEY = 'prism14_neon_oracle_meta_v21';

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
