import {
  advanceOrbitAndTurn,
  nextCutsceneId,
  resolveCallOrbit,
  resolveDeclareRiichi,
  resolveDrawRail,
  resolveKanFromHand,
  resolveSetSkillMode,
  resolveShiftTile,
  triggerWinResolution,
} from './battleActions';
import { GAME_CONFIG, getBossDef, getCharacterDef } from './dataLoader';
import {
  resolveBuyShopItem,
  resolveEventChoice,
  resolveRerollShop,
  resolveSanctuary,
} from './eventResolver';
import { generateActMap, getAvailableNodeIds, markNodeCleared } from './mapGenerator';
import { DEFAULT_META_PROGRESS, evaluateUnlocks } from './metaProgress';
import {
  createBattleRound,
  createTutorialRound,
  dealFreshHandInSameRound,
  drawRandomDoraId,
  generateShopItems,
  pickRandomEventId,
} from './roundHelpers';
import { sortTiles } from './tileUtils';
import type {
  ActiveSkillMode,
  CharacterId,
  CutscenePayload,
  GameState,
  MetaProgress,
  SuitType,
  TileId,
} from './types';

export type GameAction =
  | { readonly type: 'LOAD_META'; readonly meta: MetaProgress }
  | { readonly type: 'START_RUN'; readonly characterId: CharacterId; readonly runTutorial?: boolean }
  | { readonly type: 'START_TUTORIAL' }
  | { readonly type: 'SKIP_TUTORIAL' }
  | { readonly type: 'SELECT_MAP_NODE'; readonly nodeId: string }
  | { readonly type: 'DRAW_RAIL'; readonly colIndex: number }
  | { readonly type: 'DISCARD_TILE'; readonly tileUid: string }
  | { readonly type: 'CALL_ORBIT'; readonly callId: string }
  | { readonly type: 'DECLARE_RIICHI' }
  | { readonly type: 'DECLARE_TSUMO' }
  | { readonly type: 'DECLARE_ANKAN'; readonly tileId: TileId }
  | { readonly type: 'DECLARE_KAKAN'; readonly tileUid: string }
  | { readonly type: 'USE_SKILL_REROLL' }
  | { readonly type: 'USE_SKILL_ADD_DORA' }
  | { readonly type: 'SET_SKILL_MODE'; readonly mode: ActiveSkillMode }
  | { readonly type: 'APPLY_SHIFT_TILE'; readonly tileUid: string; readonly delta: number }
  | { readonly type: 'APPLY_STARLIGHT_PEEK'; readonly colIndex: number; readonly rowIndex: number }
  | { readonly type: 'APPLY_FOXFIRE_SNATCH'; readonly orbitIndex: number }
  | { readonly type: 'APPLY_FATE_TRANSMUTE'; readonly tileUid: string }
  | { readonly type: 'DISMISS_CUTSCENE' }
  | { readonly type: 'CONTINUE_AFTER_WIN' }
  | { readonly type: 'PICK_ELITE_RELIC'; readonly relicId: string | null }
  | { readonly type: 'BUY_SHOP_ITEM'; readonly itemId: string }
  | { readonly type: 'REROLL_SHOP' }
  | { readonly type: 'LEAVE_SHOP' }
  | {
      readonly type: 'APPLY_SANCTUARY';
      readonly optionId: string;
      readonly targetSuit?: SuitType;
      readonly targetTileId?: TileId;
      readonly targetYakuId?: string;
    }
  | { readonly type: 'CHOOSE_EVENT_OPTION'; readonly choiceId: string }
  | { readonly type: 'LEAVE_EVENT' }
  | { readonly type: 'RETURN_TO_TITLE' }
  | { readonly type: 'TOGGLE_SPEED' }
  | { readonly type: 'DISMISS_UNLOCK_TOAST' };

export function createInitialGameState(meta: MetaProgress = DEFAULT_META_PROGRESS): GameState {
  return {
    screen: 'character_select',
    characterId: 'luna',
    act: 1,
    gold: GAME_CONFIG.boardConfig.startingGold,
    relicIds: ['RL_LUNA'],
    yakuBonuses: {},
    yakumanMultBonus: 1,
    extraOrbitSlots: 0,
    nextRoundManaBonus: 0,
    nextRoundDoraBonus: 0,
    nextRoundTurnPenalty: 0,
    nextNormalEliteBoost: false,
    deckMods: { removedTileIds: [], addedTileIds: [], goldenTileIds: [], recolorFromTo: [] },
    actMap: null,
    round: null,
    shopItems: [],
    shopRerollCount: 0,
    activeEventId: null,
    eventResultMessage: null,
    tutorialStep: 0,
    cutscene: null,
    meta,
    newlyUnlockedIds: [],
    speed2x: false,
  };
}

export function gameReducer(
  state: GameState,
  action: GameAction,
  rng: () => number = Math.random,
): GameState {
  switch (action.type) {
    case 'LOAD_META':
      return { ...state, meta: evaluateUnlocks(action.meta).nextMeta };

    case 'TOGGLE_SPEED':
      return { ...state, speed2x: !state.speed2x };

    case 'DISMISS_UNLOCK_TOAST':
      return { ...state, newlyUnlockedIds: [] };

    case 'RETURN_TO_TITLE':
      return { ...createInitialGameState(state.meta), speed2x: state.speed2x };

    case 'START_TUTORIAL':
      return {
        ...createInitialGameState(state.meta),
        screen: 'tutorial',
        characterId: 'luna',
        relicIds: ['RL_LUNA'],
        tutorialStep: 1,
        round: createTutorialRound(1),
        speed2x: state.speed2x,
      };

    case 'SKIP_TUTORIAL': {
      const charDef = getCharacterDef(state.characterId);
      return {
        ...createInitialGameState({ ...state.meta, tutorialCompleted: true }),
        characterId: state.characterId,
        relicIds: [charDef.startingRelicId],
        screen: 'map',
        act: 1,
        actMap: generateActMap(1, rng),
        speed2x: state.speed2x,
      };
    }

    case 'START_RUN': {
      const charDef = getCharacterDef(action.characterId);
      if (action.runTutorial) {
        return {
          ...createInitialGameState(state.meta),
          characterId: action.characterId,
          relicIds: [charDef.startingRelicId],
          screen: 'tutorial',
          tutorialStep: 1,
          round: createTutorialRound(1),
          speed2x: state.speed2x,
        };
      }
      return {
        ...createInitialGameState(state.meta),
        characterId: action.characterId,
        relicIds: [charDef.startingRelicId],
        screen: 'map',
        act: 1,
        actMap: generateActMap(1, rng),
        speed2x: state.speed2x,
      };
    }

    case 'SELECT_MAP_NODE': {
      if (!state.actMap) return state;
      if (!getAvailableNodeIds(state.actMap).includes(action.nodeId)) return state;
      const node = state.actMap.nodes.find((n) => n.id === action.nodeId);
      if (!node) return state;

      if (node.type === 'shop') {
        return {
          ...state,
          actMap: markNodeCleared(state.actMap, node.id),
          screen: 'shop',
          shopItems: generateShopItems(state.relicIds, rng),
          shopRerollCount: 0,
        };
      }
      if (node.type === 'sanctuary') {
        return { ...state, actMap: markNodeCleared(state.actMap, node.id), screen: 'sanctuary' };
      }
      if (node.type === 'event') {
        return {
          ...state,
          actMap: markNodeCleared(state.actMap, node.id),
          screen: 'event',
          activeEventId: pickRandomEventId(state.act, rng),
          eventResultMessage: null,
        };
      }

      const round = createBattleRound(state, node, rng);
      const boss = getBossDef(round.bossId);
      const cutscene: CutscenePayload | null = boss
        ? {
            id: nextCutsceneId(),
            kind: 'boss_intro',
            characterId: state.characterId,
            title: `${boss.icon} ${boss.name} — ${boss.title}`,
            subtitle: boss.summary,
            boss,
            quote: boss.counterTip,
          }
        : null;

      return {
        ...state,
        screen: 'battle',
        round,
        nextRoundManaBonus: 0,
        nextRoundDoraBonus: 0,
        nextRoundTurnPenalty: 0,
        nextNormalEliteBoost: false,
        cutscene,
      };
    }

    case 'DRAW_RAIL':
      return resolveDrawRail(state, action.colIndex, rng);

    case 'DISCARD_TILE': {
      const round = state.round;
      if (!round || round.phase !== 'discard' || round.isRiichi) return state;
      const target = round.hand.find((t) => t.uid === action.tileUid);
      if (!target) return state;
      const afterDiscard = {
        ...round,
        hand: round.hand.filter((t) => t.uid !== action.tileUid),
        discards: [...round.discards, target],
        activeSkillMode: null,
      };
      if (state.screen === 'tutorial' && state.tutorialStep === 2) {
        return {
          ...state,
          round: {
            ...afterDiscard,
            phase: 'draw',
            statusMessage:
              '🌠 루나: 완벽해요! 텐파이가 완성됐습니다. 이제 하단의 [⚡ 리치] 버튼을 눌러보세요!',
          },
        };
      }
      return { ...state, round: advanceOrbitAndTurn(afterDiscard, state, rng) };
    }

    case 'DECLARE_TSUMO':
      return state.round && state.round.phase === 'discard'
        ? triggerWinResolution(state, state.round, 'tsumo', state.round.hand, rng)
        : state;

    case 'CALL_ORBIT':
      return resolveCallOrbit(state, action.callId, rng);

    case 'DECLARE_RIICHI':
      return resolveDeclareRiichi(state);

    case 'DECLARE_ANKAN':
      return resolveKanFromHand(state, 'ankan', action.tileId, rng);

    case 'DECLARE_KAKAN':
      return resolveKanFromHand(state, 'kakan', action.tileUid, rng);

    case 'USE_SKILL_REROLL': {
      const round = state.round;
      if (!round || round.isRiichi || round.mana < 1 || round.phase !== 'draw') return state;
      const nextWall = [...round.wall];
      const nextRails = round.rails.map((col) => [nextWall.shift() ?? col[0], col[1], col[2]]);
      return {
        ...state,
        round: {
          ...round,
          wall: nextWall,
          rails: nextRails,
          frozenColumns: [false, false, false, false],
          mana: round.mana - 1,
          activeSkillMode: null,
          statusMessage: '🔄 패산 앞줄 4장을 새로고침했습니다! (동결 열도 모두 해동!)',
        },
      };
    }

    case 'USE_SKILL_ADD_DORA': {
      const round = state.round;
      if (!round || round.isRiichi || round.mana < 1) return state;
      return {
        ...state,
        round: {
          ...round,
          doras: [...round.doras, drawRandomDoraId(round.wall, rng)],
          mana: round.mana - 1,
          activeSkillMode: null,
          statusMessage: '🌟 새로운 행운 패(도라)를 1종 추가 소환했습니다!',
        },
      };
    }

    case 'SET_SKILL_MODE':
      return resolveSetSkillMode(state, action.mode);

    case 'APPLY_SHIFT_TILE':
      return resolveShiftTile(state, action.tileUid, action.delta, rng);

    case 'APPLY_STARLIGHT_PEEK': {
      const round = state.round;
      if (!round || round.isRiichi || round.mana < 1 || round.activeSkillMode !== 'starlight_peek') {
        return state;
      }
      const col = round.rails[action.colIndex];
      if (!col || action.rowIndex < 1 || action.rowIndex > 2 || !col[action.rowIndex]) return state;
      const nextRails = round.rails.map((c, idx) => {
        if (idx !== action.colIndex) return c;
        const copy = [...c];
        const tmp = copy[0];
        copy[0] = copy[action.rowIndex];
        copy[action.rowIndex] = tmp;
        return copy;
      });
      return {
        ...state,
        round: {
          ...round,
          rails: nextRails,
          mana: round.mana - 1,
          activeSkillMode: null,
          statusMessage: '🌠 성좌 투시로 원하는 패를 즉시 앞줄로 끌어왔습니다!',
        },
      };
    }

    case 'APPLY_FOXFIRE_SNATCH': {
      const round = state.round;
      if (
        !round ||
        round.isRiichi ||
        round.mana < 1 ||
        round.phase !== 'draw' ||
        round.activeSkillMode !== 'foxfire_snatch'
      ) {
        return state;
      }
      const tile = round.orbit[action.orbitIndex];
      if (!tile) return state;
      return {
        ...state,
        round: {
          ...round,
          orbit: round.orbit.filter((_, idx) => idx !== action.orbitIndex),
          hand: sortTiles([...round.hand, tile]),
          mana: round.mana - 1,
          phase: 'discard',
          activeSkillMode: null,
          statusMessage: '🦊 여우불 가로채기! 0턴으로 패를 훔쳐왔습니다!',
        },
      };
    }

    case 'APPLY_FATE_TRANSMUTE': {
      const round = state.round;
      if (!round || round.isRiichi || round.mana < 2 || round.activeSkillMode !== 'fate_transmute') {
        return state;
      }
      const targetDora = round.doras[0];
      if (targetDora === undefined) return state;
      return {
        ...state,
        round: {
          ...round,
          hand: sortTiles(
            round.hand.map((t) => (t.uid === action.tileUid ? { ...t, tileId: targetDora } : t)),
          ),
          mana: round.mana - 2,
          activeSkillMode: null,
          statusMessage: '⚙️ 운명 치환 완료! 손패가 행운 패(도라)로 완전 변성되었습니다!',
        },
      };
    }

    case 'DISMISS_CUTSCENE':
      return { ...state, cutscene: null };

    case 'CONTINUE_AFTER_WIN': {
      const round = state.round;
      if (!round) return state;
      if (state.screen === 'tutorial') {
        if (state.tutorialStep === 1) {
          return { ...state, cutscene: null, tutorialStep: 2, round: createTutorialRound(2) };
        }
        return {
          ...state,
          meta: { ...state.meta, tutorialCompleted: true },
          cutscene: null,
          tutorialStep: 0,
          round: null,
          screen: 'map',
          act: 1,
          actMap: generateActMap(1, rng),
        };
      }
      if (round.roundScore >= round.targetScore) {
        const earnedGold = round.rewardGold + round.overkillBonus;
        if (round.nodeType === 'elite' && round.eliteRelicChoices.length > 0) {
          return { ...state, cutscene: null, gold: state.gold + earnedGold, round: { ...round, phase: 'round_clear' } };
        }
        if (round.nodeType === 'boss' && state.act >= 3) {
          return {
            ...state,
            cutscene: null,
            gold: state.gold + earnedGold,
            meta: { ...state.meta, oracleShards: state.meta.oracleShards + 100, highestActCleared: 3 },
            round: null,
            screen: 'victory',
          };
        }
        if (round.nodeType === 'boss') {
          const nextAct = state.act + 1;
          return {
            ...state,
            cutscene: null,
            gold: state.gold + earnedGold,
            act: nextAct,
            actMap: generateActMap(nextAct, rng),
            round: null,
            screen: 'map',
          };
        }
        return {
          ...state,
          cutscene: null,
          gold: state.gold + earnedGold,
          actMap: state.actMap ? markNodeCleared(state.actMap, round.nodeId) : null,
          round: null,
          screen: 'map',
        };
      }
      if (round.turnsLeft <= 0) {
        return {
          ...state,
          cutscene: null,
          meta: { ...state.meta, oracleShards: state.meta.oracleShards + state.act * 15 },
          round: { ...round, phase: 'game_over' },
        };
      }
      return {
        ...state,
        cutscene: null,
        round: dealFreshHandInSameRound(
          round,
          state.deckMods,
          state.characterId,
          state.relicIds,
          state.extraOrbitSlots,
          rng,
        ),
      };
    }

    case 'PICK_ELITE_RELIC': {
      const round = state.round;
      if (!round) return state;
      const nextRelics =
        action.relicId && !state.relicIds.includes(action.relicId)
          ? [...state.relicIds, action.relicId]
          : state.relicIds;
      return {
        ...state,
        relicIds: nextRelics,
        actMap: state.actMap ? markNodeCleared(state.actMap, round.nodeId) : null,
        round: null,
        screen: 'map',
      };
    }

    case 'BUY_SHOP_ITEM':
      return resolveBuyShopItem(state, action.itemId);
    case 'REROLL_SHOP':
      return resolveRerollShop(state, rng);
    case 'LEAVE_SHOP':
      return { ...state, screen: 'map' };
    case 'APPLY_SANCTUARY':
      return resolveSanctuary(
        state,
        action.optionId,
        action.targetSuit,
        action.targetTileId,
        action.targetYakuId,
      );
    case 'CHOOSE_EVENT_OPTION':
      return resolveEventChoice(state, action.choiceId, rng);
    case 'LEAVE_EVENT':
      return { ...state, screen: 'map', activeEventId: null, eventResultMessage: null };
    default:
      return state;
  }
}
