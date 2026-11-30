import { getBossesForAct } from './dataLoader';
import type { ActMap, MapNode, MapNodeType } from './types';

function nodeLabel(type: MapNodeType): string {
  switch (type) {
    case 'normal':
      return '⚔️ 일반 라운드';
    case 'elite':
      return '🔥 엘리트';
    case 'shop':
      return '🏪 상점';
    case 'sanctuary':
      return '⛺ 오라클 성소';
    case 'event':
      return '❓ 미지의 균열';
    case 'boss':
      return '💀 Act 보스';
  }
}

export function generateActMap(act: number, rng: () => number = Math.random): ActMap {
  const actBosses = getBossesForAct(act);
  const chosenBoss = actBosses[Math.floor(rng() * actBosses.length)] ?? actBosses[0];

  const makeNode = (
    id: string,
    floor: number,
    lane: number,
    type: MapNodeType,
    nextIds: readonly string[],
  ): MapNode => ({
    id,
    floor,
    lane,
    type,
    label: nodeLabel(type),
    nextIds,
    cleared: false,
  });

  // 7-Floor branching map matching GDD 6.2
  const nodes: MapNode[] = [
    // Floor 1
    makeNode(`a${act}_f1_0`, 1, 1, 'normal', [`a${act}_f2_0`, `a${act}_f2_1`]),
    // Floor 2
    makeNode(`a${act}_f2_0`, 2, 0, 'event', [`a${act}_f3_0`, `a${act}_f3_1`]),
    makeNode(`a${act}_f2_1`, 2, 2, 'normal', [`a${act}_f3_1`, `a${act}_f3_2`]),
    // Floor 3
    makeNode(`a${act}_f3_0`, 3, 0, 'shop', [`a${act}_f4_0`]),
    makeNode(`a${act}_f3_1`, 3, 1, 'event', [`a${act}_f4_0`, `a${act}_f4_1`, `a${act}_f4_2`]),
    makeNode(`a${act}_f3_2`, 3, 2, 'normal', [`a${act}_f4_1`, `a${act}_f4_2`]),
    // Floor 4
    makeNode(`a${act}_f4_0`, 4, 0, 'normal', [`a${act}_f5_0`, `a${act}_f5_1`]),
    makeNode(`a${act}_f4_1`, 4, 1, 'elite', [`a${act}_f5_0`, `a${act}_f5_1`, `a${act}_f5_2`]),
    makeNode(`a${act}_f4_2`, 4, 2, 'sanctuary', [`a${act}_f5_1`, `a${act}_f5_2`]),
    // Floor 5
    makeNode(`a${act}_f5_0`, 5, 0, 'elite', [`a${act}_f6_0`]),
    makeNode(`a${act}_f5_1`, 5, 1, 'event', [`a${act}_f6_0`, `a${act}_f6_1`]),
    makeNode(`a${act}_f5_2`, 5, 2, 'normal', [`a${act}_f6_1`]),
    // Floor 6
    makeNode(`a${act}_f6_0`, 6, 0, 'sanctuary', [`a${act}_f7_0`]),
    makeNode(`a${act}_f6_1`, 6, 2, 'shop', [`a${act}_f7_0`]),
    // Floor 7 (Boss)
    makeNode(`a${act}_f7_0`, 7, 1, 'boss', []),
  ];

  return {
    act,
    bossId: chosenBoss.id,
    nodes,
    currentNodeId: null,
  };
}

export function getAvailableNodeIds(map: ActMap): readonly string[] {
  if (map.currentNodeId === null) {
    return map.nodes.filter((n) => n.floor === 1).map((n) => n.id);
  }
  const current = map.nodes.find((n) => n.id === map.currentNodeId);
  if (!current) return [];
  return current.nextIds;
}

export function markNodeCleared(map: ActMap, nodeId: string): ActMap {
  return {
    ...map,
    currentNodeId: nodeId,
    nodes: map.nodes.map((n) => (n.id === nodeId ? { ...n, cleared: true } : n)),
  };
}
