export type TileId = number; // 0..33

export type SuitType = 'ruby' | 'cobalt' | 'emerald' | 'wind' | 'relic';

export interface TileInstance {
  readonly uid: string;
  readonly tileId: TileId;
  readonly isGolden?: boolean;
}

export type MeldType = 'chi' | 'pon' | 'mingkan' | 'ankan' | 'kakan';

export interface Meld {
  readonly type: MeldType;
  readonly tiles: readonly TileInstance[];
  readonly open: boolean;
  readonly baseTileId: TileId;
}

export type CharacterId = 'luna' | 'kohaku' | 'miro' | 'noa';

export interface CharacterDef {
  readonly id: CharacterId;
  readonly name: string;
  readonly englishName: string;
  readonly title: string;
  readonly archetype: string;
  readonly icon: string;
  readonly themePrimary: string;
  readonly themeSecondary: string;
  readonly unlockCondition: {
    readonly type: string;
    readonly target: number;
    readonly altType?: string;
    readonly label: string;
  };
  readonly passive: {
    readonly name: string;
    readonly description: string;
  };
  readonly activeSkill: {
    readonly id: 'starlight_peek' | 'foxfire_snatch' | 'fate_transmute' | 'void_scribe';
    readonly name: string;
    readonly icon: string;
    readonly cost: number;
    readonly description: string;
  };
  readonly startingRelicId: string;
  readonly cutinAssets: {
    readonly sd: string;
    readonly think?: string;
    readonly excited?: string;
    readonly eye: string;
    readonly awaken: string;
    readonly victory: string;
  };
  readonly lines: {
    readonly idle: string;
    readonly thinking: string;
    readonly tenpai: string;
    readonly riichi: string;
    readonly call: string;
    readonly win: string;
    readonly yakuman: string;
    readonly victory: string;
  };
}

export interface YakuDef {
  readonly id: string;
  readonly name: string;
  readonly origin: string;
  readonly category: string;
  readonly menzenHan: number;
  readonly openHan: number;
  readonly menzenOnly: boolean;
  readonly isYakuman?: boolean;
  readonly priority: number;
  readonly vfxId: string;
  readonly description: string;
}

export interface RelicDef {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly rarity: 'starter' | 'common' | 'rare' | 'legendary';
  readonly metaTag: string;
  readonly description: string;
  readonly trigger: string;
  readonly effectType: string;
  readonly params: Readonly<Record<string, number | undefined>>;
}

export interface BossGimmickDef {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly intervalTurns?: number;
  readonly minHan?: number;
  readonly maxHan?: number;
  readonly penaltyMult?: number;
  readonly count?: number;
  readonly turnCost?: number;
  readonly extraDora?: number;
  readonly maxGauge?: number;
  readonly turnPenalty?: number;
  readonly minGauge?: number;
  readonly bonusMult?: number;
}

export interface BossOrbitRuleDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export interface BossDef {
  readonly id: string;
  readonly act: number;
  readonly name: string;
  readonly title: string;
  readonly icon: string;
  readonly themeColor: string;
  readonly targetScore: number;
  readonly turns: number;
  readonly rewardGold: number;
  readonly summary: string;
  readonly counterTip: string;
  readonly orbitRule?: BossOrbitRuleDef;
  readonly gimmicks: readonly BossGimmickDef[];
  readonly overkillVfxId: string;
  readonly overkillDesc: string;
  readonly portraitAsset?: string;
  readonly introQuote?: string;
}

export interface EventChoiceDef {
  readonly id: string;
  readonly label: string;
  readonly costGold: number;
  readonly effectType: string;
}

export interface EventDef {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly choices: readonly EventChoiceDef[];
}

export interface MetaBlessingDef {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly maxLevel: number;
  readonly costs: readonly number[];
  readonly effectPerLevel: number;
  readonly description: string;
}

export interface AscensionDef {
  readonly level: number;
  readonly name: string;
  readonly quotaMult: number;
  readonly turnDelta: number;
  readonly shardMult: number;
  readonly summary: string;
}

export type WinRank = 'normal' | 'mangan' | 'haneman' | 'baiman' | 'sanbaiman' | 'yakuman';

export interface MatchedYaku {
  readonly id: string;
  readonly name: string;
  readonly origin: string;
  readonly han: number;
  readonly isYakuman: boolean;
  readonly vfxId: string;
  readonly adapted?: boolean;
}

export interface ScoreMultiplierFactor {
  readonly label: string;
  readonly mult: number;
}

export interface ScoreBreakdown {
  readonly valid: boolean;
  readonly yaku: readonly MatchedYaku[];
  readonly doraCount: number;
  readonly uraDoraCount: number;
  readonly doraHan: number;
  readonly baseChips: number;
  readonly meldChips: number;
  readonly doraChips: number;
  readonly goldenChips: number;
  readonly relicChips: number;
  readonly totalChips: number;
  readonly totalHan: number;
  readonly hanMultiplier: number;
  readonly tierName: string;
  readonly rank: WinRank;
  readonly multFactors: readonly ScoreMultiplierFactor[];
  readonly totalMult: number;
  readonly finalScore: number;
  readonly isYakuman: boolean;
  readonly topNonYakumanYakuId: string | null;
}

export type HandGroupType = 'complete' | 'kan' | 'pair' | 'taatsu' | 'orphan';

export interface HandGroup {
  readonly type: HandGroupType;
  readonly label: string;
  readonly tiles: readonly TileInstance[];
}

export interface DiscardAdvice {
  readonly tileUid: string;
  readonly tileId: TileId;
  readonly status: 'tenpai' | 'breaks_set' | 'orphan' | 'neutral';
  readonly waits: readonly TileId[];
  readonly hasYakuWait: boolean;
  readonly message: string;
}

export interface CallOption {
  readonly id: string;
  readonly orbitIndex: number;
  readonly tile: TileInstance;
  readonly type: 'chi' | 'pon' | 'mingkan' | 'ron';
  readonly consumeUids: readonly string[];
  readonly label: string;
  readonly hasYaku: boolean;
  readonly previewYakuNames: readonly string[];
  readonly warningText: string;
}

export interface RailSynergy {
  readonly badge: 'win' | 'tenpai' | 'meld' | 'pair' | null;
  readonly label: string;
}

export interface YakuRadarItem {
  readonly id: string;
  readonly name: string;
  readonly current: number;
  readonly target: number;
  readonly han: number;
  readonly completed: boolean;
}

export type MapNodeType = 'normal' | 'elite' | 'shop' | 'sanctuary' | 'event' | 'boss';

export interface MapNode {
  readonly id: string;
  readonly floor: number; // 1..7
  readonly lane: number; // 0..2
  readonly type: MapNodeType;
  readonly label: string;
  readonly nextIds: readonly string[];
  readonly cleared: boolean;
}

export interface ActMap {
  readonly act: number;
  readonly bossId: string;
  readonly nodes: readonly MapNode[];
  readonly currentNodeId: string | null;
}

export type TurnPhase = 'draw' | 'discard' | 'win_anim' | 'round_clear' | 'game_over';

export type ScreenMode =
  | 'character_select'
  | 'tutorial'
  | 'map'
  | 'battle'
  | 'shop'
  | 'sanctuary'
  | 'event'
  | 'victory';

export type ActiveSkillMode =
  | null
  | 'shift_number'
  | 'starlight_peek'
  | 'foxfire_snatch'
  | 'fate_transmute'
  | 'void_scribe';

export interface CutscenePayload {
  readonly id: number;
  readonly kind: 'eye' | 'win' | 'boss_intro' | 'overkill';
  readonly characterId: CharacterId;
  readonly title: string;
  readonly subtitle: string;
  readonly winType?: 'tsumo' | 'ron';
  readonly winningTileId?: TileId;
  readonly scoreBreakdown?: ScoreBreakdown;
  readonly uraDoras?: readonly TileId[];
  readonly boss?: BossDef;
  readonly isOverkill?: boolean;
  readonly bossOverkillVfxId?: string;
  readonly quote: string;
}

export interface DeckModifiers {
  readonly removedTileIds: readonly TileId[];
  readonly addedTileIds: readonly TileId[];
  readonly goldenTileIds: readonly TileId[];
  readonly recolorFromTo: ReadonlyArray<{ readonly fromSuit: SuitType; readonly toSuit: SuitType; readonly count: number }>;
}

export interface ShopItem {
  readonly id: string;
  readonly kind: 'relic' | 'grimoire' | 'deck_trim';
  readonly label: string;
  readonly description: string;
  readonly icon: string;
  readonly price: number;
  readonly sold: boolean;
  readonly relicId?: string;
  readonly yakuId?: string;
  readonly rarity?: 'common' | 'rare' | 'legendary';
}

export interface BossGimmickTrigger {
  readonly id: number;
  readonly bossId: string;
  readonly kind: 'freeze' | 'time_shift' | 'boss_strike';
  readonly message: string;
}

export interface RoundState {
  readonly nodeId: string;
  readonly nodeType: MapNodeType;
  readonly roundNumber: number;
  readonly targetScore: number;
  readonly roundScore: number;
  readonly turnsLeft: number;
  readonly maxTurns: number;
  readonly turnsElapsedInHand: number;
  readonly totalTurnsUsedInRound: number;
  readonly roundWind: TileId; // 27..30
  readonly phase: TurnPhase;
  readonly wall: readonly TileInstance[];
  readonly rails: readonly (readonly (TileInstance | null)[])[]; // 4 cols x 3 rows (0=front, 1=back, 2=hidden peek)
  readonly frozenColumns: readonly boolean[];
  readonly orbit: readonly TileInstance[];
  readonly orbitLockedIndices: readonly boolean[];
  readonly orbitHiddenIndices: readonly boolean[];
  readonly hand: readonly TileInstance[];
  readonly melds: readonly Meld[];
  readonly discards: readonly TileInstance[];
  readonly doras: readonly TileId[];
  readonly uraDoras: readonly TileId[];
  readonly isMenzen: boolean;
  readonly isRiichi: boolean;
  readonly riichiTurnStamp: number | null;
  readonly mana: number;
  readonly maxMana: number;
  readonly activeSkillMode: ActiveSkillMode;
  readonly peekActive: boolean;
  readonly callCountInHand: number;
  readonly callCountInRound: number;
  readonly handsWonInRound: number;
  readonly bossId: string | null;
  readonly bossGauge: number;
  readonly bossAdaptedYakuId: string | null;
  readonly bossWarningBanner: string | null;
  readonly lastDrawnUid?: string | null;
  readonly lastBossTrigger?: BossGimmickTrigger | null;
  readonly lastWinBreakdown: ScoreBreakdown | null;
  readonly lastWinType: 'tsumo' | 'ron' | null;
  readonly rewardGold: number;
  readonly overkillBonus: number;
  readonly eliteRelicChoices: readonly string[];
  readonly statusMessage: string;
}

export interface CareerStats {
  readonly totalRuns: number;
  readonly totalVictories: number;
  readonly totalHandsWon: number;
  readonly highestHandScore: number;
  readonly highestHan: number;
  readonly totalOverkills: number;
  readonly totalYakumans: number;
}

export interface MetaProgress {
  readonly unlockedCharacters: readonly CharacterId[];
  readonly cumulativeCalls: number;
  readonly openRoundsCleared: number;
  readonly manganAchieved: boolean;
  readonly act1Cleared: boolean;
  readonly oracleShards: number;
  readonly tutorialCompleted: boolean;
  readonly highestActCleared: number;
  readonly blessings: Readonly<Record<string, number>>;
  readonly maxAscensionUnlocked: number;
  readonly discoveredRelicIds: readonly string[];
  readonly defeatedBossIds: readonly string[];
  readonly overkilledBossIds: readonly string[];
  readonly discoveredYakuIds: readonly string[];
  readonly stats: CareerStats;
}

export interface GameState {
  readonly screen: ScreenMode;
  readonly characterId: CharacterId;
  readonly ascensionLevel: number;
  readonly act: number;
  readonly gold: number;
  readonly relicIds: readonly string[];
  readonly yakuBonuses: Readonly<Record<string, number>>;
  readonly yakumanMultBonus: number;
  readonly extraOrbitSlots: number;
  readonly nextRoundManaBonus: number;
  readonly nextRoundDoraBonus: number;
  readonly nextRoundTurnBonus: number;
  readonly nextRoundTurnPenalty: number;
  readonly nextNormalEliteBoost: boolean;
  readonly deckMods: DeckModifiers;
  readonly actMap: ActMap | null;
  readonly round: RoundState | null;
  readonly shopItems: readonly ShopItem[];
  readonly shopRerollCount: number;
  readonly activeEventId: string | null;
  readonly eventResultMessage: string | null;
  readonly tutorialStep: 0 | 1 | 2;
  readonly cutscene: CutscenePayload | null;
  readonly meta: MetaProgress;
  readonly newlyUnlockedIds: readonly CharacterId[];
  readonly speed2x: boolean;
}
