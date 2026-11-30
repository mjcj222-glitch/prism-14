import { describe, expect, it } from 'vitest';
import { applyBossTurnTrigger, buildOrbitForTurn, getBossUpcomingTelegraph } from '../bossLogic';
import { evaluateOrbitCalls } from '../discardCoach';
import { createInitialGameState, gameReducer } from '../gameReducer';
import {
  DEFAULT_META_PROGRESS,
  buyMetaBlessing,
  evaluateUnlocks,
  getCharacterUnlockProgress,
} from '../metaProgress';
import {
  countRemainingWaitCopies,
  createTutorialRound,
  getMaxMana,
  pickOptimalHonorTile,
} from '../roundHelpers';
import { createFullDeck } from '../tileUtils';
import type { TileInstance } from '../types';
import { scoreHand } from '../yakuScorer';

function mkTiles(ids: number[]): TileInstance[] {
  return ids.map((tileId, idx) => ({ uid: `ex_${idx}_${tileId}`, tileId }));
}

describe('v1.0 Expansion: Relics RL09-RL16, Multi-Chi, Boss Telegraph & Meta/Ascension', () => {
  it('supports all valid Chi shape combinations on Orbit Stream', () => {
    const base = createTutorialRound(1);
    const round = {
      ...base,
      phase: 'draw' as const,
      // Ruby 3,4,6,7 in hand -> target Ruby 5 (tileId 4) forms 3-4-5, 4-5-6, 5-6-7!
      hand: mkTiles([2, 3, 5, 6, 10, 11, 12, 19, 20, 21, 14, 14, 24]),
      orbit: mkTiles([4]),
    };
    const calls = evaluateOrbitCalls({
      round,
      characterId: 'luna',
      relicIds: [],
      yakuBonuses: {},
    });
    const chiCalls = calls.filter((c) => c.type === 'chi');
    expect(chiCalls.length).toBe(3);
    expect(chiCalls.map((c) => c.label)).toEqual(['🔗치(3-4-5)', '🔗치(4-5-6)', '🔗치(5-6-7)']);
  });

  it('scores new relics RL09 (Sacred +1), RL10 (Speed 5t), RL12 (Toitoi x1.7), RL14 (Last x1.6), RL16 (Relic scaling)', () => {
    // Open Toitoi + Shousangen: White x3 (open pon), Green x3, Ruby 5 x3, Cobalt 5 x3, Red x2
    const hand = mkTiles([32, 32, 32, 4, 4, 4, 13, 13, 13, 33, 33]);
    const res = scoreHand({
      concealedTiles: hand,
      melds: [
        { type: 'pon', tiles: mkTiles([31, 31, 31]), open: true, baseTileId: 31 },
      ],
      winType: 'tsumo',
      isMenzen: false,
      isRiichi: false,
      isIppatsu: false,
      roundWind: 31,
      doras: [],
      uraDoras: [],
      turnsElapsedInHand: 5, // triggers speed_resonance thanks to RL10!
      turnsLeft: 3, // triggers last_spark & x1.6 thanks to RL14!
      characterId: 'luna',
      relicIds: ['RL09', 'RL10', 'RL12', 'RL14', 'RL16'],
      yakuBonuses: {},
      callCountInHand: 1,
      callCountInRound: 1,
      bossId: null,
    });

    expect(res.valid).toBe(true);
    const ids = res.yaku.map((y) => y.id);
    expect(ids).toContain('speed_resonance');
    expect(ids).toContain('last_spark');
    expect(ids).toContain('toitoi');
    expect(res.yaku.find((y) => y.id === 'shousangen')?.han).toBe(3); // base 2 + RL09 (+1)
    expect(res.multFactors.some((f) => f.label === '트리플 오버드라이브' && f.mult === 1.7)).toBe(true);
    expect(res.multFactors.some((f) => f.label === '라스트 미라클' && f.mult === 1.6)).toBe(true);
    expect(res.multFactors.some((f) => f.label.includes('프리즘 인피니티'))).toBe(true);
    expect(res.relicChips).toBe(5 * 250);
  });

  it('telegraphs Glacius & Chronos boss gimmicks 1 turn before they trigger', () => {
    const base = createTutorialRound(1);
    const glaciusBefore = { ...base, bossId: 'B1A', totalTurnsUsedInRound: 2 };
    const tel = getBossUpcomingTelegraph(glaciusBefore);
    expect(tel.imminent).toBe(true);
    expect(tel.affectsRails).toBe(true);
    expect(tel.message).toContain('패산 동결');

    const safeTurn = { ...base, bossId: 'B1A', totalTurnsUsedInRound: 1 };
    expect(getBossUpcomingTelegraph(safeTurn).imminent).toBe(false);
  });

  it('buys Oracle Blessings with shards and applies Ascension quota scaling', () => {
    const richMeta = {
      ...DEFAULT_META_PROGRESS,
      oracleShards: 120,
      maxAscensionUnlocked: 3,
    };
    const upgraded = buyMetaBlessing(richMeta, 'BL_GOLD');
    expect(upgraded.blessings.BL_GOLD).toBe(1);
    expect(upgraded.oracleShards).toBe(95);

    let state = createInitialGameState(upgraded);
    expect(state.gold).toBe(65); // 40 base + 25 BL_GOLD
    state = gameReducer(state, { type: 'SET_ASCENSION', level: 3 });
    expect(state.ascensionLevel).toBe(3);

    state = gameReducer(state, { type: 'START_RUN', characterId: 'luna', runTutorial: false });
    const f1 = state.actMap!.nodes.find((n) => n.floor === 1)!;
    state = gameReducer(state, { type: 'SELECT_MAP_NODE', nodeId: f1.id });
    // Act 1 Floor 1 base quota 4000 * 1.35 (Ascension 3) = 5400
    expect(state.round?.targetScore).toBe(5400);
  });

  it('applies all 6 Boss Special Orbit Patterns accurately', () => {
    const deck = createFullDeck();

    // B1A Glacius Frost Orbit: even turns lock slot 0
    const b1a = buildOrbitForTurn(deck, 3, { bossId: 'B1A', turnNumber: 2 });
    expect(b1a.orbitLockedIndices[0]).toBe(true);
    expect(b1a.orbitLockedIndices[1]).toBe(false);

    // B1B Mirage Veil: last slot is hidden
    const b1b = buildOrbitForTurn(deck, 3, { bossId: 'B1B', turnNumber: 1 });
    expect(b1b.orbitHiddenIndices[2]).toBe(true);

    // B2A Tempest Honor Storm: forces 2 Honor tiles (>=27)
    const b2a = buildOrbitForTurn(deck, 3, { bossId: 'B2A', turnNumber: 1 });
    expect(b2a.orbit.filter((t) => t.tileId >= 27).length).toBeGreaterThanOrEqual(2);

    // B2B Chronos Golden Clockwork Orbit: even turns turn number tiles golden
    const b2b = buildOrbitForTurn(deck, 3, { bossId: 'B2B', turnNumber: 2 });
    expect(b2b.orbit.filter((t) => t.tileId < 27).every((t) => t.isGolden)).toBe(true);

    // B3A Aureus Golden Vein: slot 0 is active Dora & golden
    const b3a = buildOrbitForTurn(deck, 3, { bossId: 'B3A', turnNumber: 1, doras: [31] });
    expect(b3a.orbit[0].tileId).toBe(31);
    expect(b3a.orbit[0].isGolden).toBe(true);

    // B3B Akashic Void Interference: gauge >= 4 + Tenpai injects wait tile into Orbit
    const b3b = buildOrbitForTurn(deck, 3, {
      bossId: 'B3B',
      turnNumber: 4,
      bossGauge: 4,
      playerWaits: [14],
    });
    expect(b3b.orbit[0].tileId).toBe(14);
  });

  it('blocks Chi/Pon on Frost-locked Orbit slot while allowing Ron to pierce', () => {
    const base = createTutorialRound(1);
    // Hand waiting on Ruby 7 (6) AND has two Cobalt 2 (10)
    const round = {
      ...base,
      phase: 'draw' as const,
      isRiichi: false,
      bossId: 'B1A',
      hand: mkTiles([0, 1, 2, 3, 4, 5, 4, 5, 10, 10, 31, 31, 31]),
      orbit: mkTiles([10, 6]),
      orbitLockedIndices: [true, true],
      orbitHiddenIndices: [false, false],
    };
    const calls = evaluateOrbitCalls({
      round,
      characterId: 'luna',
      relicIds: [],
      yakuBonuses: {},
    });
    // Pon on slot 0 (Cobalt 2) MUST be blocked by Frost Seal
    expect(calls.some((c) => c.type === 'pon')).toBe(false);
    // Ron on slot 1 (Ruby 7) MUST pierce Frost Seal!
    expect(calls.some((c) => c.type === 'ron' && c.orbitIndex === 1)).toBe(true);
  });

  it('tracks Codex discovered relics, defeated/overkilled bosses, yaku, and career stats', () => {
    let state = createInitialGameState(DEFAULT_META_PROGRESS);
    state = gameReducer(state, { type: 'START_RUN', characterId: 'luna', runTutorial: false });
    expect(state.meta.stats.totalRuns).toBe(1);
    expect(state.meta.discoveredRelicIds).toContain('RL_LUNA');

    // Simulate winning against Act 1 Boss B1A with Overkill
    const f1 = state.actMap!.nodes.find((n) => n.floor === 1)!;
    state = gameReducer(state, { type: 'SELECT_MAP_NODE', nodeId: f1.id });
    state = {
      ...state,
      round: {
        ...state.round!,
        bossId: 'B1A',
        nodeType: 'boss',
        targetScore: 10000,
        phase: 'discard',
        hand: mkTiles([31, 31, 31, 32, 32, 32, 33, 33, 33, 1, 2, 3, 5, 5]), // Daisangen Yakuman!
      },
    };
    state = gameReducer(state, { type: 'DECLARE_TSUMO' });
    expect(state.meta.defeatedBossIds).toContain('B1A');
    expect(state.meta.overkilledBossIds).toContain('B1A');
    expect(state.meta.discoveredYakuIds).toContain('daisangen');
    expect(state.meta.stats.totalHandsWon).toBe(1);
    expect(state.meta.stats.totalYakumans).toBe(1);
    expect(state.meta.stats.totalOverkills).toBe(1);
    expect(state.meta.stats.highestHan).toBeGreaterThanOrEqual(13);
    // Achieving a Yakuman also unlocks 4th hidden heroine Noa!
    expect(state.meta.unlockedCharacters).toContain('noa');
  });

  it('unlocks Noa via Act 3 clear, activates void_scribe skill, and applies honor & yakuman bonuses', () => {
    const lockedProg = getCharacterUnlockProgress('noa', DEFAULT_META_PROGRESS);
    expect(lockedProg.unlocked).toBe(false);
    expect(lockedProg.target).toBe(3);

    const { nextMeta, newlyUnlocked } = evaluateUnlocks({
      ...DEFAULT_META_PROGRESS,
      highestActCleared: 3,
    });
    expect(newlyUnlocked).toContain('noa');
    expect(nextMeta.unlockedCharacters).toContain('noa');
    expect(getMaxMana('noa', ['RL_NOA'], 0)).toBe(4);

    // pickOptimalHonorTile completes an existing dragon pair (32, 32) first
    const sampleHand = mkTiles([0, 1, 2, 10, 11, 12, 32, 32, 27, 5, 6, 7, 18]);
    expect(pickOptimalHonorTile(sampleHand, 27, sampleHand[12].uid)).toBe(32);

    // Start run as Noa and execute void_scribe in battle
    let state = createInitialGameState(nextMeta);
    state = gameReducer(state, { type: 'START_RUN', characterId: 'noa', runTutorial: false });
    const f1 = state.actMap!.nodes.find((n) => n.floor === 1)!;
    state = gameReducer(state, { type: 'SELECT_MAP_NODE', nodeId: f1.id });
    expect(state.round?.maxMana).toBe(4);

    state = {
      ...state,
      round: {
        ...state.round!,
        roundWind: 27,
        hand: sampleHand,
      },
    };
    state = gameReducer(state, { type: 'SET_SKILL_MODE', mode: 'void_scribe' });
    expect(state.round?.activeSkillMode).toBe('void_scribe');
    state = gameReducer(state, { type: 'APPLY_VOID_SCRIBE', tileUid: sampleHand[12].uid });
    expect(state.round?.activeSkillMode).toBeNull();
    expect(state.round?.mana).toBe(3);
    expect(state.round?.hand.filter((t) => t.tileId === 32).length).toBe(3);

    // Score Daisangen Yakuman as Noa with RL_NOA: +1350 honor chips + 600 relic chips + ×1.25 Yakuman mult
    const yakumanScore = scoreHand({
      concealedTiles: mkTiles([31, 31, 31, 32, 32, 32, 33, 33, 33, 1, 2, 3, 5, 5]),
      melds: [],
      winType: 'tsumo',
      isMenzen: true,
      isRiichi: false,
      isIppatsu: false,
      roundWind: 27,
      doras: [],
      uraDoras: [],
      turnsElapsedInHand: 4,
      turnsLeft: 10,
      characterId: 'noa',
      relicIds: ['RL_NOA'],
      yakuBonuses: {},
      callCountInHand: 0,
      callCountInRound: 0,
      handsWonInRound: 0,
      bossId: null,
    });
    expect(yakumanScore.valid).toBe(true);
    expect(yakumanScore.relicChips).toBe(3 * 450 + 600);
    expect(yakumanScore.multFactors.some((f) => f.mult === 1.25)).toBe(true);
  });

  it('applies consecutive hand chain combo multiplier and restores saved runs via RESUME_RUN', () => {
    const base = scoreHand({
      concealedTiles: mkTiles([1, 2, 3, 4, 5, 6, 11, 12, 13, 19, 20, 21, 22, 22]),
      melds: [],
      winType: 'tsumo',
      isMenzen: true,
      isRiichi: false,
      isIppatsu: false,
      roundWind: 27,
      doras: [],
      uraDoras: [],
      turnsElapsedInHand: 5,
      turnsLeft: 10,
      characterId: 'luna',
      relicIds: [],
      yakuBonuses: {},
      callCountInHand: 0,
      callCountInRound: 0,
      handsWonInRound: 0,
      bossId: null,
    });
    const chain2 = scoreHand({
      concealedTiles: mkTiles([1, 2, 3, 4, 5, 6, 11, 12, 13, 19, 20, 21, 22, 22]),
      melds: [],
      winType: 'tsumo',
      isMenzen: true,
      isRiichi: false,
      isIppatsu: false,
      roundWind: 27,
      doras: [],
      uraDoras: [],
      turnsElapsedInHand: 5,
      turnsLeft: 10,
      characterId: 'luna',
      relicIds: [],
      yakuBonuses: {},
      callCountInHand: 0,
      callCountInRound: 0,
      handsWonInRound: 1,
      bossId: null,
    });
    expect(chain2.multFactors.some((f) => f.label.includes('2연속') && f.mult === 1.2)).toBe(true);
    expect(chain2.finalScore).toBe(Math.round(base.finalScore * 1.2));

    // RESUME_RUN preserves latest meta while restoring act, gold, and map
    let saved = createInitialGameState(DEFAULT_META_PROGRESS);
    saved = gameReducer(saved, { type: 'START_RUN', characterId: 'luna', runTutorial: false });
    saved = { ...saved, act: 2, gold: 240 };

    const freshTitle = createInitialGameState({ ...DEFAULT_META_PROGRESS, oracleShards: 777 });
    const resumed = gameReducer(freshTitle, { type: 'RESUME_RUN', savedState: saved });
    expect(resumed.screen).toBe('map');
    expect(resumed.act).toBe(2);
    expect(resumed.gold).toBe(240);
    expect(resumed.meta.oracleShards).toBe(777);
  });

  it('tracks lastDrawnUid, remaining wait copies, and Boss gimmick trigger events', () => {
    let state = createInitialGameState(DEFAULT_META_PROGRESS);
    state = gameReducer(state, { type: 'START_RUN', characterId: 'luna', runTutorial: false });
    const f1 = state.actMap!.nodes.find((n) => n.floor === 1)!;
    state = gameReducer(state, { type: 'SELECT_MAP_NODE', nodeId: f1.id });
    const frontUid = state.round!.rails[0][0]!.uid;

    state = gameReducer(state, { type: 'DRAW_RAIL', colIndex: 0 });
    expect(state.round?.lastDrawnUid).toBe(frontUid);

    state = gameReducer(state, { type: 'DISCARD_TILE', tileUid: frontUid });
    expect(state.round?.lastDrawnUid).toBeNull();

    // Remaining wait copies across wall + rails + orbit
    const tut = createTutorialRound(1);
    const copiesOfRuby7 = countRemainingWaitCopies(tut, 6);
    expect(copiesOfRuby7).toBeGreaterThanOrEqual(4);

    // Boss trigger events (Glacius freeze + Chronos shift + Akashic strike)
    const glaciusTriggered = applyBossTurnTrigger(
      { ...tut, bossId: 'B1A', totalTurnsUsedInRound: 3 },
      () => 0,
    );
    expect(glaciusTriggered.lastBossTrigger?.kind).toBe('freeze');
    expect(glaciusTriggered.lastBossTrigger?.bossId).toBe('B1A');

    const chronosTriggered = applyBossTurnTrigger(
      { ...tut, bossId: 'B2B', totalTurnsUsedInRound: 3 },
      () => 0,
    );
    expect(chronosTriggered.lastBossTrigger?.kind).toBe('time_shift');

    const akashicTriggered = applyBossTurnTrigger(
      { ...tut, bossId: 'B3B', bossGauge: 5, turnsLeft: 10 },
      () => 0,
    );
    expect(akashicTriggered.lastBossTrigger?.kind).toBe('boss_strike');
    expect(akashicTriggered.turnsLeft).toBe(7);
  });
});
