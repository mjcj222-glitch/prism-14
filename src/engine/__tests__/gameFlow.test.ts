import { describe, expect, it } from 'vitest';
import { evaluateDiscardCoach, evaluateOrbitCalls } from '../discardCoach';
import { createInitialGameState, gameReducer } from '../gameReducer';
import { groupHandTiles } from '../handGrouper';
import { DEFAULT_META_PROGRESS } from '../metaProgress';
import { createTutorialRound } from '../roundHelpers';
import type { TileInstance } from '../types';

function mkTiles(ids: number[]): TileInstance[] {
  return ids.map((tileId, idx) => ({ uid: `u_${idx}_${tileId}`, tileId }));
}

describe('Hand Grouper, Discard Coach & Reducer Game Flow', () => {
  it('groups concealed tiles into Complete Sets, Pairs, Taatsu, and Orphans', () => {
    const hand = mkTiles([0, 1, 2, 10, 10, 10, 20, 20, 22, 23, 33]);
    const groups = groupHandTiles(hand);
    expect(groups.filter((g) => g.type === 'complete').length).toBe(2);
    expect(groups.filter((g) => g.type === 'pair').length).toBe(1);
    expect(groups.filter((g) => g.type === 'taatsu').length).toBe(1);
    expect(groups.filter((g) => g.type === 'orphan').length).toBe(1);
  });

  it('provides live Discard Coach Tenpai detection and No-Yaku Orbit pre-call warnings', () => {
    const round = createTutorialRound(2);
    const orphan = round.hand.find((t) => t.tileId === 24)!;
    const advice = evaluateDiscardCoach(orphan.uid, {
      round,
      characterId: 'luna',
      relicIds: ['RL_LUNA'],
      yakuBonuses: {},
    });
    expect(advice.status).toBe('tenpai');
    expect(advice.waits).toContain(14);
    expect(advice.hasYakuWait).toBe(true);

    // Pre-call warning on Orbit Pon of terminal tile with mixed suits
    const drawRound = {
      ...round,
      phase: 'draw' as const,
      hand: mkTiles([0, 0, 10, 11, 12, 20, 21, 22, 14, 15, 18, 24, 31]),
      orbit: mkTiles([0]),
    };
    const calls = evaluateOrbitCalls({
      round: drawRound,
      characterId: 'luna',
      relicIds: [],
      yakuBonuses: {},
    });
    const pon = calls.find((c) => c.type === 'pon');
    expect(pon).toBeDefined();
    expect(pon?.hasYaku).toBe(false);
    expect(pon?.warningText).toContain('역 없음');
  });

  it('runs 10-second tutorial Step 1 -> Step 2 -> Riichi -> Map smoothly', () => {
    let state = createInitialGameState();
    state = gameReducer(state, { type: 'START_TUTORIAL' });
    expect(state.screen).toBe('tutorial');
    expect(state.tutorialStep).toBe(1);

    // Step 1: Click col 2 (Ruby 7 winning tile) -> instant 1~7 Straight Baiman win cutscene!
    state = gameReducer(state, { type: 'DRAW_RAIL', colIndex: 2 });
    expect(state.round?.phase).toBe('win_anim');
    expect(state.cutscene?.kind).toBe('win');
    expect(state.round?.lastWinBreakdown?.totalHan).toBeGreaterThanOrEqual(8);
    expect(state.round?.lastWinBreakdown?.yaku.some((y) => y.id === 'ittsuu')).toBe(true);

    // Advance to Step 2
    state = gameReducer(state, { type: 'CONTINUE_AFTER_WIN' });
    expect(state.tutorialStep).toBe(2);
    expect(state.round?.phase).toBe('discard');

    // Discard orphan Emerald 7 (tileId 24)
    const orphan = state.round!.hand.find((t) => t.tileId === 24)!;
    state = gameReducer(state, { type: 'DISCARD_TILE', tileUid: orphan.uid });
    expect(state.round?.phase).toBe('draw');

    // Declare Riichi (Luna wager = 1 turn)
    const turnsBefore = state.round!.turnsLeft;
    state = gameReducer(state, { type: 'DECLARE_RIICHI' });
    expect(state.round?.isRiichi).toBe(true);
    expect(state.round?.turnsLeft).toBe(turnsBefore - 1);

    // Pick Cobalt 6 on col 1 -> Riichi + Ippatsu auto-win!
    state = gameReducer(state, { type: 'DRAW_RAIL', colIndex: 1 });
    expect(state.round?.phase).toBe('win_anim');
    expect(state.round?.lastWinBreakdown?.yaku.some((y) => y.id === 'riichi')).toBe(true);
    expect(state.round?.lastWinBreakdown?.yaku.some((y) => y.id === 'ippatsu')).toBe(true);
  });

  it('unlocks Kohaku after 10 cumulative calls and supports 0-turn Orbit Pon', () => {
    let state = createInitialGameState({
      ...DEFAULT_META_PROGRESS,
      cumulativeCalls: 9,
      tutorialCompleted: true,
    });
    state = gameReducer(state, { type: 'START_RUN', characterId: 'luna' });
    const firstNode = state.actMap!.nodes.find((n) => n.floor === 1)!;
    state = gameReducer(state, { type: 'SELECT_MAP_NODE', nodeId: firstNode.id });

    // Force a Pon opportunity on Orbit slot 0
    state = {
      ...state,
      round: {
        ...state.round!,
        hand: mkTiles([31, 31, 1, 2, 3, 4, 5, 6, 10, 11, 12, 19, 20]),
        orbit: mkTiles([31, 9, 18]),
      },
    };
    const turnsBefore = state.round!.turnsLeft;
    state = gameReducer(state, { type: 'CALL_ORBIT', callId: 'pon_0' });
    expect(state.round?.turnsLeft).toBe(turnsBefore); // 0-turn free action!
    expect(state.round?.isMenzen).toBe(false);
    expect(state.round?.melds.length).toBe(1);
    expect(state.meta.unlockedCharacters).toContain('kohaku');
    expect(state.newlyUnlockedIds).toContain('kohaku');
  });
});
