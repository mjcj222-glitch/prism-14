import gameConfigJson from '../data/game_config.json';
import charactersJson from '../data/characters.json';
import yakuJson from '../data/yaku.json';
import relicsEventsJson from '../data/relics_events.json';
import bossesJson from '../data/bosses.json';
import metaUpgradesJson from '../data/meta_upgrades.json';
import type {
  AscensionDef,
  BossDef,
  CharacterDef,
  CharacterId,
  EventDef,
  MetaBlessingDef,
  RelicDef,
  YakuDef,
} from './types';

export const GAME_CONFIG = gameConfigJson;

export const CHARACTERS: readonly CharacterDef[] =
  charactersJson.characters as readonly CharacterDef[];

export const HIDDEN_CHARACTER_TEASER = charactersJson.hiddenTeaser;

export const YAKU_LIST: readonly YakuDef[] = yakuJson.yaku as readonly YakuDef[];

export const STARTING_RELICS: readonly RelicDef[] =
  relicsEventsJson.startingRelics as readonly RelicDef[];

export const SHOP_RELICS: readonly RelicDef[] =
  relicsEventsJson.relics as readonly RelicDef[];

export const ALL_RELICS: readonly RelicDef[] = [...STARTING_RELICS, ...SHOP_RELICS];

export const SANCTUARY_OPTIONS = relicsEventsJson.sanctuaryOptions;

export const EVENTS: readonly EventDef[] = relicsEventsJson.events as readonly EventDef[];

export const BOSSES: readonly BossDef[] = bossesJson.bosses as readonly BossDef[];

export const META_BLESSINGS: readonly MetaBlessingDef[] =
  metaUpgradesJson.blessings as readonly MetaBlessingDef[];

export const ASCENSION_LEVELS: readonly AscensionDef[] =
  metaUpgradesJson.ascensionLevels as readonly AscensionDef[];

export function getCharacterDef(id: CharacterId): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export function getYakuDef(id: string): YakuDef | undefined {
  return YAKU_LIST.find((y) => y.id === id);
}

export function getRelicDef(id: string): RelicDef | undefined {
  return ALL_RELICS.find((r) => r.id === id);
}

export function getBossDef(id: string | null): BossDef | undefined {
  if (!id) return undefined;
  return BOSSES.find((b) => b.id === id);
}

export function getBossesForAct(act: number): readonly BossDef[] {
  return BOSSES.filter((b) => b.act === act);
}

export function getEventDef(id: string): EventDef | undefined {
  return EVENTS.find((e) => e.id === id);
}

export function getBlessingDef(id: string): MetaBlessingDef | undefined {
  return META_BLESSINGS.find((b) => b.id === id);
}

export function getAscensionDef(level: number): AscensionDef {
  return ASCENSION_LEVELS.find((a) => a.level === level) ?? ASCENSION_LEVELS[0];
}
