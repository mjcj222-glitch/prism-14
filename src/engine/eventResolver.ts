import { GAME_CONFIG, SHOP_RELICS, YAKU_LIST, getEventDef } from './dataLoader';
import { getBlessingBonus, recordRelicsDiscovered } from './metaProgress';
import { generateShopItems } from './roundHelpers';
import { ACTIVE_NUMBER_TILE_IDS, shuffleArray } from './tileUtils';
import type { GameState, SuitType, TileId } from './types';

export function resolveBuyShopItem(state: GameState, itemId: string): GameState {
  const item = state.shopItems.find((i) => i.id === itemId);
  if (!item || item.sold || state.gold < item.price) return state;

  let relicIds = state.relicIds;
  let yakuBonuses = state.yakuBonuses;
  let deckMods = state.deckMods;
  let meta = state.meta;

  if (item.kind === 'relic' && item.relicId && !relicIds.includes(item.relicId)) {
    relicIds = [...relicIds, item.relicId];
    meta = recordRelicsDiscovered(meta, [item.relicId]);
  } else if (item.kind === 'grimoire' && item.yakuId) {
    yakuBonuses = {
      ...yakuBonuses,
      [item.yakuId]: (yakuBonuses[item.yakuId] ?? 0) + 1,
    };
  } else if (item.kind === 'deck_trim') {
    const trimIds: TileId[] = [0, 6, 9, 15];
    deckMods = {
      ...deckMods,
      removedTileIds: [...deckMods.removedTileIds, ...trimIds],
    };
  }

  return {
    ...state,
    gold: state.gold - item.price,
    relicIds,
    meta,
    yakuBonuses,
    deckMods,
    shopItems: state.shopItems.map((i) => (i.id === item.id ? { ...i, sold: true } : i)),
  };
}

export function resolveRerollShop(state: GameState, rng: () => number): GameState {
  const cost =
    GAME_CONFIG.shopPrices.rerollBase +
    state.shopRerollCount * GAME_CONFIG.shopPrices.rerollIncrement;
  if (state.gold < cost) return state;
  return {
    ...state,
    gold: state.gold - cost,
    shopRerollCount: state.shopRerollCount + 1,
    shopItems: generateShopItems(
      state.relicIds,
      rng,
      getBlessingBonus(state.meta, 'BL_SHOP'),
      state.ascensionLevel,
    ),
  };
}

export function resolveSanctuary(
  state: GameState,
  optionId: string,
  targetSuit?: SuitType,
  targetTileId?: TileId,
  targetYakuId?: string,
): GameState {
  let deckMods = state.deckMods;
  let yakuBonuses = state.yakuBonuses;

  if (optionId === 'deck_trim') {
    const suit = targetSuit ?? 'emerald';
    const base = suit === 'ruby' ? 0 : suit === 'cobalt' ? 9 : 18;
    deckMods = {
      ...deckMods,
      removedTileIds: [...deckMods.removedTileIds, base, base + 1, base + 5, base + 6],
    };
  } else if (optionId === 'golden_engrave') {
    const tid = targetTileId ?? 4;
    deckMods = {
      ...deckMods,
      goldenTileIds: [...new Set([...deckMods.goldenTileIds, tid])],
    };
  } else if (optionId === 'yaku_polish') {
    const yid = targetYakuId ?? 'tanyao';
    yakuBonuses = { ...yakuBonuses, [yid]: (yakuBonuses[yid] ?? 0) + 1 };
  }

  return { ...state, deckMods, yakuBonuses, screen: 'map' };
}

export function resolveEventChoice(
  state: GameState,
  choiceId: string,
  rng: () => number,
): GameState {
  if (!state.activeEventId) return state;
  const ev = getEventDef(state.activeEventId);
  const choice = ev?.choices.find((c) => c.id === choiceId);
  if (!ev || !choice || state.gold < choice.costGold) return state;

  let next: GameState = { ...state, gold: state.gold - choice.costGold };
  let msg = '';

  switch (choice.effectType) {
    case 'recolor_pool':
      next = {
        ...next,
        deckMods: {
          ...next.deckMods,
          recolorFromTo: [
            ...next.deckMods.recolorFromTo,
            { fromSuit: 'cobalt', toSuit: 'ruby', count: 3 },
            { fromSuit: 'emerald', toSuit: 'ruby', count: 3 },
          ],
        },
      };
      msg = '🔥 용광로의 불꽃으로 패 6장이 루비 계열로 영구 재주조되었습니다!';
      break;
    case 'random_golden_2': {
      const idx = Math.floor(rng() * ACTIVE_NUMBER_TILE_IDS.length);
      const g1 = ACTIVE_NUMBER_TILE_IDS[idx];
      const g2 = ACTIVE_NUMBER_TILE_IDS[(idx + 5) % ACTIVE_NUMBER_TILE_IDS.length];
      next = {
        ...next,
        deckMods: {
          ...next.deckMods,
          goldenTileIds: [...new Set([...next.deckMods.goldenTileIds, g1, g2])],
        },
      };
      msg = '🌟 무작위 패 2종에 영구 황금 패(+300칩) 각인이 새겨졌습니다!';
      break;
    }
    case 'riichi_gamble': {
      if (rng() < 0.5) {
        const legs = SHOP_RELICS.filter(
          (r) => r.rarity === 'legendary' && !next.relicIds.includes(r.id),
        );
        const picked = legs[0] ?? SHOP_RELICS.find((r) => !next.relicIds.includes(r.id));
        if (picked) {
          next = { ...next, relicIds: [...next.relicIds, picked.id] };
          msg = `🎲 대성공!! 전설 유물 [${picked.name}]을 획득했습니다!`;
        } else {
          next = { ...next, gold: next.gold + 100 };
          msg = '🎲 대성공!! 보상 +100G를 획득했습니다!';
        }
      } else {
        next = { ...next, nextRoundTurnPenalty: next.nextRoundTurnPenalty + 3 };
        msg = '🎲 도박 실패… 다음 라운드 제한 턴이 3턴 감소합니다.';
      }
      break;
    }
    case 'gain_gold_35':
      next = { ...next, gold: next.gold + 35 };
      msg = '🪙 안전하게 +35G를 챙겼습니다!';
      break;
    case 'add_dragons_pool': {
      const sacrificable = next.relicIds.find((id) => !id.startsWith('RL_'));
      const nextRelics = sacrificable
        ? next.relicIds.filter((id) => id !== sacrificable)
        : next.relicIds;
      next = {
        ...next,
        relicIds: nextRelics,
        deckMods: {
          ...next.deckMods,
          addedTileIds: [...next.deckMods.addedTileIds, 31, 31, 32, 32, 33, 33],
        },
      };
      msg = '⛩️ 패 풀에 ◇백·✦발·❖중이 각 2장씩 추가되었습니다! 대삼원 찬스!';
      break;
    }
    case 'next_round_mana_3':
      next = { ...next, nextRoundManaBonus: next.nextRoundManaBonus + 3 };
      msg = '⚡ 다음 라운드 시작 마력이 +3 증가합니다!';
      break;
    case 'boost_yakuman':
      next = {
        ...next,
        yakumanMultBonus: Number((next.yakumanMultBonus * 1.5).toFixed(2)),
        nextNormalEliteBoost: true,
      };
      msg = '📚 역만 3종의 배율이 영구 ×1.5 강화되었습니다! (다음 일반전 강화)';
      break;
    case 'upgrade_2_yaku': {
      const pool = shuffleArray(
        YAKU_LIST.filter((y) => !y.isYakuman),
        rng,
      ).slice(0, 2);
      const bonuses = { ...next.yakuBonuses };
      for (const y of pool) bonuses[y.id] = (bonuses[y.id] ?? 0) + 1;
      next = { ...next, yakuBonuses: bonuses };
      msg = `📖 ${pool.map((y) => y.name).join(', ')} 판수가 영구 +1판 상승했습니다!`;
      break;
    }
    case 'gain_gold_60':
      next = { ...next, gold: next.gold + 60 };
      msg = '🪙 금지된 서고에서 +60G를 약탈했습니다!';
      break;
    case 'expand_orbit_slot':
      next = { ...next, extraOrbitSlots: next.extraOrbitSlots + 1 };
      msg = '🛸 앞으로 모든 라운드의 유실 궤도 슬롯이 +1칸 영구 확장됩니다!';
      break;
    case 'gain_gold_30':
      next = { ...next, gold: next.gold + 30 };
      msg = '🪙 부품을 팔아 +30G를 얻었습니다!';
      break;
    case 'duplicate_relic': {
      const target = next.relicIds[next.relicIds.length - 1];
      next = {
        ...next,
        gold: 0,
        relicIds: target ? [...next.relicIds, target] : next.relicIds,
      };
      msg = '🪞 골드 전액을 바쳐 장착 유물을 복제했습니다!';
      break;
    }
    case 'next_round_dora_2':
      next = { ...next, nextRoundDoraBonus: next.nextRoundDoraBonus + 2 };
      msg = '🪞 거울 파쇄! 다음 라운드 시작 도라 +2종이 추가됩니다!';
      break;
    case 'grant_rare_relic': {
      const rares = SHOP_RELICS.filter(
        (r) => r.rarity === 'rare' && !next.relicIds.includes(r.id),
      );
      const picked = rares[Math.floor(rng() * rares.length)] ??
        SHOP_RELICS.find((r) => !next.relicIds.includes(r.id));
      if (picked) {
        next = { ...next, relicIds: [...next.relicIds, picked.id] };
        msg = `💎 성좌 경매 낙찰! 희귀 유물 [${picked.name}]을 획득했습니다!`;
      } else {
        next = { ...next, gold: next.gold + 90 };
        msg = '💎 모든 유물을 보유 중이어서 배당금 +90G를 받았습니다!';
      }
      break;
    }
    case 'gain_gold_25_mana_1':
      next = { ...next, gold: next.gold + 25, nextRoundManaBonus: next.nextRoundManaBonus + 1 };
      msg = '🪙 정보료 +25G와 다음 라운드 마력 +1을 획득했습니다!';
      break;
    case 'next_round_turns_4_dora_1':
      next = {
        ...next,
        nextRoundTurnBonus: next.nextRoundTurnBonus + 4,
        nextRoundDoraBonus: next.nextRoundDoraBonus + 1,
      };
      msg = '🌀 시간 역행! 다음 라운드 제한 턴 +4턴 & 도라 +1종!';
      break;
    case 'random_golden_3': {
      const idx = Math.floor(rng() * ACTIVE_NUMBER_TILE_IDS.length);
      const g1 = ACTIVE_NUMBER_TILE_IDS[idx];
      const g2 = ACTIVE_NUMBER_TILE_IDS[(idx + 7) % ACTIVE_NUMBER_TILE_IDS.length];
      const g3 = ACTIVE_NUMBER_TILE_IDS[(idx + 14) % ACTIVE_NUMBER_TILE_IDS.length];
      next = {
        ...next,
        deckMods: {
          ...next.deckMods,
          goldenTileIds: [...new Set([...next.deckMods.goldenTileIds, g1, g2, g3])],
        },
      };
      msg = '🌟 우물의 축복으로 무작위 패 3종이 영구 황금 패(+300칩)로 각인되었습니다!';
      break;
    }
    case 'upgrade_open_core':
      next = {
        ...next,
        yakuBonuses: {
          ...next.yakuBonuses,
          tanyao: (next.yakuBonuses.tanyao ?? 0) + 1,
          toitoi: (next.yakuBonuses.toitoi ?? 0) + 1,
        },
      };
      msg = '⚒️ 중앙 돌파(탕야오) & 트리플 폭주(또이또이) 판수가 영구 +1판 강화되었습니다!';
      break;
    case 'upgrade_menzen_core':
      next = {
        ...next,
        yakuBonuses: {
          ...next.yakuBonuses,
          riichi: (next.yakuBonuses.riichi ?? 0) + 1,
          pinfu: (next.yakuBonuses.pinfu ?? 0) + 1,
        },
      };
      msg = '⚒️ 리치 & 연속 스트림(핑후) 판수가 영구 +1판 강화되었습니다!';
      break;
    case 'vault_jackpot':
      next = {
        ...next,
        gold: next.gold + 75,
        nextNormalEliteBoost: true,
        meta: { ...next.meta, oracleShards: next.meta.oracleShards + 20 },
      };
      msg = '🗝️ 보물 금고 대박! +75G & 오라클 파편 +20 획득! (다음 일반전 강화)';
      break;
    case 'gain_shards_15':
      next = {
        ...next,
        meta: { ...next.meta, oracleShards: next.meta.oracleShards + 15 },
      };
      msg = '✨ 안전하게 오라클 파편 +15를 회수했습니다!';
      break;
  }

  return {
    ...next,
    meta: recordRelicsDiscovered(next.meta, next.relicIds),
    eventResultMessage: msg,
  };
}
