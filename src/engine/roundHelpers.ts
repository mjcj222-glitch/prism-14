import { buildOrbitForTurn } from './bossLogic';
import {
  EVENTS,
  GAME_CONFIG,
  SHOP_RELICS,
  YAKU_LIST,
  getAscensionDef,
  getBossDef,
} from './dataLoader';
import { getBlessingBonus } from './metaProgress';
import { ACTIVE_TILE_IDS, createFullDeck, shuffleArray, sortTiles } from './tileUtils';
import type {
  CharacterId,
  DeckModifiers,
  GameState,
  MapNode,
  MetaProgress,
  RoundState,
  ShopItem,
  TileId,
  TileInstance,
} from './types';

export function getOrbitSlotCount(
  relicIds: readonly string[],
  extraOrbitSlots: number,
): number {
  let count = GAME_CONFIG.boardConfig.defaultOrbitSlots + extraOrbitSlots;
  if (relicIds.includes('RL_KOHAKU')) count += 1;
  if (relicIds.includes('RL13')) count += 1;
  return Math.min(5, count);
}

export function getMaxMana(
  characterId: CharacterId,
  relicIds: readonly string[],
  bonusMana: number,
  meta?: MetaProgress,
): number {
  let mana = GAME_CONFIG.boardConfig.defaultMana + bonusMana;
  if (characterId === 'miro') mana += 2;
  if (relicIds.includes('RL_NOA')) mana += 1;
  if (relicIds.includes('RL05')) mana += 2;
  if (meta) mana += getBlessingBonus(meta, 'BL_MANA');
  return mana;
}

/**
 * Picks the highest-synergy Sacred Relic tile (31..33: 백·발·중)
 * for Noa's `void_scribe` skill:
 *  1) Completes an existing pair into a triplet (count === 2)
 *  2) Upgrades a single relic into a pair (count === 1)
 *  3) Defaults to the first Sacred Relic with < 3 copies
 */
export function pickOptimalHonorTile(
  hand: readonly TileInstance[],
  _roundWind: TileId,
  excludeUid?: string,
): TileId {
  const counts = new Map<TileId, number>();
  for (const t of hand) {
    if (excludeUid && t.uid === excludeUid) continue;
    if (t.tileId >= 31 && t.tileId <= 33) {
      counts.set(t.tileId, (counts.get(t.tileId) ?? 0) + 1);
    }
  }
  const priorityOrder: TileId[] = [31, 32, 33];

  for (const id of priorityOrder) {
    if ((counts.get(id) ?? 0) === 2) return id;
  }
  for (const id of priorityOrder) {
    if ((counts.get(id) ?? 0) === 1) return id;
  }
  for (const id of priorityOrder) {
    if ((counts.get(id) ?? 0) < 3) return id;
  }
  return 31;
}

export function getRiichiWager(
  characterId: CharacterId,
  relicIds: readonly string[],
): number {
  let wager = GAME_CONFIG.riichiConfig.defaultWagerTurns;
  if (characterId === 'luna') wager -= 1;
  if (relicIds.includes('RL01')) wager -= 1;
  return Math.max(0, wager);
}

export function getUraDoraCount(
  characterId: CharacterId,
  relicIds: readonly string[] = [],
): number {
  let count = characterId === 'luna' ? 3 : GAME_CONFIG.riichiConfig.defaultUraDoraCount;
  if (relicIds.includes('RL15')) count += 2;
  return count;
}

export function drawRandomDoraId(wall: readonly TileInstance[], rng: () => number): TileId {
  if (wall.length > 0) {
    return wall[Math.floor(rng() * wall.length)].tileId;
  }
  return ACTIVE_TILE_IDS[Math.floor(rng() * ACTIVE_TILE_IDS.length)];
}

export function countRemainingWaitCopies(round: RoundState, tileId: TileId): number {
  let count = 0;
  for (const t of round.wall) {
    if (t.tileId === tileId) count += 1;
  }
  for (const col of round.rails) {
    for (const t of col) {
      if (t && t.tileId === tileId) count += 1;
    }
  }
  for (const t of round.orbit) {
    if (t.tileId === tileId) count += 1;
  }
  return count;
}

export function refillRailsFromWall(
  wall: readonly TileInstance[],
): { rails: (TileInstance | null)[][]; remainingWall: TileInstance[] } {
  const nextWall = [...wall];
  const rails: (TileInstance | null)[][] = [];
  for (let col = 0; col < 4; col += 1) {
    const colTiles: (TileInstance | null)[] = [];
    for (let row = 0; row < 3; row += 1) {
      colTiles.push(nextWall.shift() ?? null);
    }
    rails.push(colTiles);
  }
  return { rails, remainingWall: nextWall };
}

export function createBattleRound(
  state: GameState,
  node: MapNode,
  rng: () => number = Math.random,
): RoundState {
  const actCfg =
    GAME_CONFIG.roundScaling.acts.find((a) => a.act === state.act) ??
    GAME_CONFIG.roundScaling.acts[0];

  const bossId = node.type === 'boss' ? state.actMap?.bossId ?? null : null;
  const boss = getBossDef(bossId);

  let targetScore: number;
  let baseTurns: number;
  let rewardGold: number;

  if (node.type === 'boss' && boss) {
    targetScore = boss.targetScore;
    baseTurns = boss.turns;
    rewardGold = boss.rewardGold;
  } else if (node.type === 'elite') {
    targetScore = actCfg.eliteQuota;
    baseTurns = actCfg.eliteTurns;
    rewardGold = actCfg.eliteGold;
  } else {
    const idx = Math.min(actCfg.normalQuotas.length - 1, Math.max(0, node.floor - 1));
    targetScore = actCfg.normalQuotas[idx];
    if (state.nextNormalEliteBoost) {
      targetScore = Math.round(targetScore * 1.25);
    }
    baseTurns = actCfg.normalTurns;
    rewardGold = actCfg.normalGold;
  }

  const asc = getAscensionDef(state.ascensionLevel);
  targetScore = Math.round(targetScore * asc.quotaMult);

  if (state.relicIds.includes('RL08')) baseTurns += 3;
  baseTurns += getBlessingBonus(state.meta, 'BL_TURNS');
  baseTurns += state.nextRoundTurnBonus + asc.turnDelta;
  baseTurns = Math.max(10, baseTurns - state.nextRoundTurnPenalty);

  const deck = createFullDeck(state.deckMods, rng);
  const hand = sortTiles(deck.slice(0, 13));
  let wall = deck.slice(13);

  const { rails, remainingWall: wallAfterRails } = refillRailsFromWall(wall);
  wall = wallAfterRails;

  // Doras: base 1 + Aureus boss (+1) + blessing + event bonus
  const doraTotal =
    1 +
    (bossId === 'B3A' ? 1 : 0) +
    getBlessingBonus(state.meta, 'BL_DORA') +
    state.nextRoundDoraBonus;
  const doras: TileId[] = [];
  for (let i = 0; i < doraTotal; i += 1) {
    doras.push(drawRandomDoraId(wall, rng));
  }

  const orbitSlots = getOrbitSlotCount(state.relicIds, state.extraOrbitSlots);
  const {
    orbit,
    remainingWall: wallAfterOrbit,
    orbitLockedIndices,
    orbitHiddenIndices,
  } = buildOrbitForTurn(
    wall,
    orbitSlots,
    { bossId, turnNumber: 0, doras, bossGauge: 0 },
    rng,
  );
  wall = wallAfterOrbit;

  const uraCount = getUraDoraCount(state.characterId, state.relicIds);
  const uraDoras: TileId[] = [];
  for (let i = 0; i < uraCount; i += 1) {
    uraDoras.push(drawRandomDoraId(wall, rng));
  }

  const maxMana = getMaxMana(
    state.characterId,
    state.relicIds,
    state.nextRoundManaBonus,
    state.meta,
  );
  const roundWind = (27 + ((node.floor + state.act - 2) % 4)) as TileId;

  return {
    nodeId: node.id,
    nodeType: node.type,
    roundNumber: (state.act - 1) * 7 + node.floor,
    targetScore,
    roundScore: 0,
    turnsLeft: baseTurns,
    maxTurns: baseTurns,
    turnsElapsedInHand: 0,
    totalTurnsUsedInRound: 0,
    roundWind,
    phase: 'draw',
    wall,
    rails,
    frozenColumns: [false, false, false, false],
    orbit,
    orbitLockedIndices,
    orbitHiddenIndices,
    hand,
    melds: [],
    discards: [],
    doras,
    uraDoras,
    isMenzen: true,
    isRiichi: false,
    riichiTurnStamp: null,
    mana: maxMana,
    maxMana,
    activeSkillMode: null,
    peekActive: false,
    callCountInHand: 0,
    callCountInRound: 0,
    handsWonInRound: 0,
    bossId,
    bossGauge: 0,
    bossAdaptedYakuId: null,
    bossWarningBanner: boss ? `${boss.icon} ${boss.name}: ${boss.summary}` : null,
    lastWinBreakdown: null,
    lastWinType: null,
    rewardGold,
    overkillBonus: 0,
    eliteRelicChoices: [],
    statusMessage: '4열 패산에서 1장을 뽑거나 유실 궤도에서 0턴 울기를 시도하세요!',
  };
}

export function dealFreshHandInSameRound(
  round: RoundState,
  deckMods: DeckModifiers,
  characterId: CharacterId,
  relicIds: readonly string[],
  extraOrbitSlots: number,
  rng: () => number = Math.random,
): RoundState {
  const deck = createFullDeck(deckMods, rng);
  const hand = sortTiles(deck.slice(0, 13));
  let wall = deck.slice(13);
  const { rails, remainingWall: w1 } = refillRailsFromWall(wall);
  wall = w1;
  const orbitSlots = getOrbitSlotCount(relicIds, extraOrbitSlots);
  const {
    orbit,
    remainingWall: w2,
    orbitLockedIndices,
    orbitHiddenIndices,
  } = buildOrbitForTurn(
    wall,
    orbitSlots,
    {
      bossId: round.bossId,
      turnNumber: round.totalTurnsUsedInRound,
      doras: round.doras,
      bossGauge: round.bossGauge,
    },
    rng,
  );
  wall = w2;

  const uraCount = getUraDoraCount(characterId, relicIds);
  const uraDoras: TileId[] = [];
  for (let i = 0; i < uraCount; i += 1) {
    uraDoras.push(drawRandomDoraId(wall, rng));
  }

  return {
    ...round,
    phase: 'draw',
    wall,
    rails,
    frozenColumns: [false, false, false, false],
    orbit,
    orbitLockedIndices,
    orbitHiddenIndices,
    hand,
    melds: [],
    discards: [],
    uraDoras,
    isMenzen: true,
    isRiichi: false,
    riichiTurnStamp: null,
    turnsElapsedInHand: 0,
    callCountInHand: 0,
    activeSkillMode: null,
    peekActive: false,
    lastDrawnUid: null,
    statusMessage: `목표까지 ${(round.targetScore - round.roundScore).toLocaleString()}점 남음! 새 손패로 공명을 이어가세요!`,
  };
}

function makeFixedTile(tileId: TileId, tag: string): TileInstance {
  return { uid: `tut_${tag}_${tileId}`, tileId };
}

export function createTutorialRound(step: 1 | 2): RoundState {
  if (step === 1) {
    // 13 tiles (1~7 pool): Ruby 1,2,3 | Ruby 4,5,6 | Ruby 5,6 | White x3 | Cobalt 4,4
    // Winning tile on rail col 2 front row: Ruby 7 (tileId 6) -> 1~7 Straight + White + Dora x3 + Speed = Baiman!
    const hand = sortTiles([
      makeFixedTile(0, 'a1'),
      makeFixedTile(1, 'a2'),
      makeFixedTile(2, 'a3'),
      makeFixedTile(3, 'a4'),
      makeFixedTile(4, 'a5'),
      makeFixedTile(5, 'a6'),
      makeFixedTile(4, 'a7'),
      makeFixedTile(5, 'a8'),
      makeFixedTile(31, 'w1'),
      makeFixedTile(31, 'w2'),
      makeFixedTile(31, 'w3'),
      makeFixedTile(12, 'p1'),
      makeFixedTile(12, 'p2'),
    ]);
    const rails: (TileInstance | null)[][] = [
      [makeFixedTile(10, 'r00'), makeFixedTile(20, 'r01'), makeFixedTile(21, 'r02')],
      [makeFixedTile(19, 'r10'), makeFixedTile(22, 'r11'), makeFixedTile(23, 'r12')],
      [makeFixedTile(6, 'win_r7'), makeFixedTile(14, 'r21'), makeFixedTile(15, 'r22')],
      [makeFixedTile(32, 'r30'), makeFixedTile(33, 'r31'), makeFixedTile(18, 'r32')],
    ];
    return {
      nodeId: 'tutorial_1',
      nodeType: 'normal',
      roundNumber: 0,
      targetScore: 4000,
      roundScore: 0,
      turnsLeft: 10,
      maxTurns: 10,
      turnsElapsedInHand: 0,
      totalTurnsUsedInRound: 0,
      roundWind: 31,
      phase: 'draw',
      wall: createFullDeck(),
      rails,
      frozenColumns: [false, false, false, false],
      orbit: [makeFixedTile(11, 'o1'), makeFixedTile(24, 'o2'), makeFixedTile(32, 'o3')],
      orbitLockedIndices: [false, false, false],
      orbitHiddenIndices: [false, false, false],
      hand,
      melds: [],
      discards: [],
      doras: [31],
      uraDoras: [6, 12, 0],
      isMenzen: true,
      isRiichi: false,
      riichiTurnStamp: null,
      mana: 3,
      maxMana: 3,
      activeSkillMode: null,
      peekActive: false,
      callCountInHand: 0,
      callCountInRound: 0,
      handsWonInRound: 0,
      bossId: null,
      bossGauge: 0,
      bossAdaptedYakuId: null,
      bossWarningBanner: null,
      lastWinBreakdown: null,
      lastWinType: null,
      rewardGold: 0,
      overkillBonus: 0,
      eliteRelicChoices: [],
      statusMessage: '🌠 루나: 반짝이는 [◆7 ★완성!] 패를 클릭해서 첫 화료 컷씬을 체험해보세요!',
    };
  }

  // Step 2: 14 tiles (1~7 pool) in discard phase with 1 orphan (Emerald 7 = 24).
  // Discard Emerald 7 -> Tenpai waiting on Cobalt 3 (11) & Cobalt 6 (14)!
  // Then declare Riichi & pick Cobalt 6 on rail col 1!
  const hand = sortTiles([
    makeFixedTile(1, 'b1'),
    makeFixedTile(2, 'b2'),
    makeFixedTile(3, 'b3'),
    makeFixedTile(3, 'b4'),
    makeFixedTile(4, 'b5'),
    makeFixedTile(5, 'b6'),
    makeFixedTile(10, 'c1'),
    makeFixedTile(11, 'c2'),
    makeFixedTile(12, 'c3'),
    makeFixedTile(12, 'c4'),
    makeFixedTile(13, 'c5'),
    makeFixedTile(22, 'e1'),
    makeFixedTile(22, 'e2'),
    makeFixedTile(24, 'orphan_e7'),
  ]);
  const rails: (TileInstance | null)[][] = [
    [makeFixedTile(0, 's00'), makeFixedTile(9, 's01'), makeFixedTile(18, 's02')],
    [makeFixedTile(14, 'win_c6'), makeFixedTile(15, 's11'), makeFixedTile(20, 's12')],
    [makeFixedTile(31, 's20'), makeFixedTile(32, 's21'), makeFixedTile(33, 's22')],
    [makeFixedTile(32, 's30'), makeFixedTile(33, 's31'), makeFixedTile(19, 's32')],
  ];
  return {
    nodeId: 'tutorial_2',
    nodeType: 'normal',
    roundNumber: 0,
    targetScore: 4000,
    roundScore: 0,
    turnsLeft: 10,
    maxTurns: 10,
    turnsElapsedInHand: 1,
    totalTurnsUsedInRound: 1,
    roundWind: 31,
    phase: 'discard',
    wall: createFullDeck(),
    rails,
    frozenColumns: [false, false, false, false],
    orbit: [makeFixedTile(14, 'orb_c6'), makeFixedTile(1, 'orb_r2'), makeFixedTile(31, 'orb_w')],
    orbitLockedIndices: [false, false, false],
    orbitHiddenIndices: [false, false, false],
    hand,
    melds: [],
    discards: [],
    doras: [22],
    uraDoras: [14, 2, 10],
    isMenzen: true,
    isRiichi: false,
    riichiTurnStamp: null,
    mana: 3,
    maxMana: 3,
    activeSkillMode: null,
    peekActive: false,
    callCountInHand: 0,
    callCountInRound: 0,
    handsWonInRound: 0,
    bossId: null,
    bossGauge: 0,
    bossAdaptedYakuId: null,
    bossWarningBanner: null,
    lastWinBreakdown: null,
    lastWinType: null,
    rewardGold: 0,
    overkillBonus: 0,
    eliteRelicChoices: [],
    statusMessage: '🌠 루나: 우측의 외톨이 [❖9]를 클릭해 버린 뒤, ⚡리치를 선언해보세요!',
  };
}

export function generateShopItems(
  ownedRelics: readonly string[],
  rng: () => number = Math.random,
  discountPct = 0,
  ascensionLevel = 0,
): ShopItem[] {
  const unowned = shuffleArray(
    SHOP_RELICS.filter((r) => !ownedRelics.includes(r.id)),
    rng,
  );
  const items: ShopItem[] = [];
  const priceMult = Math.max(0.5, 1 - discountPct / 100 + (ascensionLevel >= 4 ? 0.1 : 0));
  const scalePrice = (p: number) => Math.max(15, Math.round(p * priceMult));

  for (const r of unowned.slice(0, 3)) {
    const basePrice =
      r.rarity === 'legendary'
        ? GAME_CONFIG.shopPrices.relicLegendary
        : r.rarity === 'rare'
          ? GAME_CONFIG.shopPrices.relicRare
          : GAME_CONFIG.shopPrices.relicCommon;
    items.push({
      id: `shop_relic_${r.id}`,
      kind: 'relic',
      label: r.name,
      description: r.description,
      icon: r.icon,
      price: scalePrice(basePrice),
      sold: false,
      relicId: r.id,
      rarity: r.rarity === 'starter' ? 'common' : r.rarity,
    });
  }

  const upgradableYaku = shuffleArray(
    YAKU_LIST.filter((y) => !y.isYakuman && y.id !== 'menzen_tsumo' && y.id !== 'ippatsu'),
    rng,
  );
  const pickedYaku = upgradableYaku[0];
  if (pickedYaku) {
    items.push({
      id: `shop_grim_${pickedYaku.id}`,
      kind: 'grimoire',
      label: `비전서: ${pickedYaku.name}`,
      description: `${pickedYaku.name}의 판수를 영구적으로 +1판 강화합니다.`,
      icon: '📖',
      price: scalePrice(GAME_CONFIG.shopPrices.grimoire),
      sold: false,
      yakuId: pickedYaku.id,
    });
  }

  items.push({
    id: 'shop_trim',
    kind: 'deck_trim',
    label: '패 정제 (덱 압축)',
    description: '패 풀에서 무작위 비핵심 특수/끝수 패 4장을 영구 제거합니다.',
    icon: '✂️',
    price: scalePrice(GAME_CONFIG.shopPrices.deckTrim),
    sold: false,
  });

  return items;
}

export function pickRandomEventId(act: number, rng: () => number = Math.random): string {
  const pool = act >= 2 ? EVENTS : EVENTS.filter((e) => e.id !== 'EV06');
  return (pool[Math.floor(rng() * pool.length)] ?? EVENTS[0]).id;
}

export function pickEliteRelicChoices(
  ownedRelics: readonly string[],
  rng: () => number = Math.random,
): string[] {
  const available = shuffleArray(
    SHOP_RELICS.filter((r) => !ownedRelics.includes(r.id)),
    rng,
  );
  return available.slice(0, 3).map((r) => r.id);
}
