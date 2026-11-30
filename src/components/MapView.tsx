import { GAME_CONFIG, getBossDef, getCharacterDef } from '../engine/dataLoader';
import { getAvailableNodeIds } from '../engine/mapGenerator';
import type { ActMap, GameState, MapNode } from '../engine/types';
import { BossPortrait } from './BossPortrait';
import { CharacterPortrait } from './CharacterPortrait';

interface MapViewProps {
  readonly state: GameState;
  readonly actMap: ActMap;
  readonly onSelectNode: (nodeId: string) => void;
}

const NODE_COLORS = {
  normal: 'border-cyan-400/60 bg-cyan-950/85 text-cyan-100',
  elite: 'border-rose-400/75 bg-rose-950/85 text-rose-100',
  shop: 'border-amber-400/70 bg-amber-950/80 text-amber-100',
  sanctuary: 'border-emerald-400/70 bg-emerald-950/80 text-emerald-100',
  event: 'border-violet-400/70 bg-violet-950/80 text-violet-100',
  boss: 'border-rose-500 bg-gradient-to-r from-rose-700/90 to-amber-600/85 text-white',
} as const;

function getNodeCoords(node: MapNode): { x: number; y: number } {
  // lane 0 -> 20%, lane 1 -> 50%, lane 2 -> 80%
  const x = node.lane === 0 ? 22 : node.lane === 1 ? 50 : 78;
  // floor 7 -> 9%, floor 1 -> 91%
  const y = 9 + ((7 - node.floor) / 6) * 82;
  return { x, y };
}

export function MapView({ state, actMap, onSelectNode }: MapViewProps) {
  const availableIds = new Set(getAvailableNodeIds(actMap));
  const boss = getBossDef(actMap.bossId);
  const charDef = getCharacterDef(state.characterId);
  const actInfo = GAME_CONFIG.roundScaling.acts.find((a) => a.act === actMap.act);
  const nodeById = new Map(actMap.nodes.map((n) => [n.id, n]));

  return (
    <div className="flex flex-1 min-h-0 gap-3 overflow-hidden">
      {/* Left: Act Boss Preview & Strategy Guide */}
      <aside className="glass-panel flex w-80 shrink-0 flex-col justify-between gap-2 overflow-y-auto rounded-2xl p-4">
        <div className="space-y-2.5">
          <div>
            <div className="font-display text-xs font-black tracking-widest text-cyan-300">
              {actInfo?.name ?? `ACT ${actMap.act}`}
            </div>
            <h2 className="mt-0.5 text-xl font-black text-white">7층 분기형 마법 탑</h2>
            <p className="text-xs text-slate-300">
              보스 기믹을 확인하고 멘젠·리치 또는 울기 빌드를 완성하세요!
            </p>
          </div>

          {boss && (
            <div
              className="rounded-xl border p-3 space-y-2"
              style={{
                borderColor: `${boss.themeColor}88`,
                background: `linear-gradient(145deg, ${boss.themeColor}22, rgba(7,9,18,0.9))`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black tracking-wider text-rose-300">
                  7층 예고 보스
                </span>
                <span className="font-display text-xs font-black text-amber-300">
                  목표 {boss.targetScore.toLocaleString()}
                </span>
              </div>
              <div className="relative h-24 w-full overflow-hidden rounded-lg border border-slate-700/70">
                <BossPortrait boss={boss} motion="idle" className="h-full w-full" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070912] via-transparent to-transparent" />
                <div className="absolute bottom-1.5 left-2 right-2 flex items-end justify-between">
                  <div>
                    <div className="text-base font-black text-white drop-shadow">
                      {boss.icon} {boss.name}
                    </div>
                    <div className="text-xs font-semibold text-slate-200 drop-shadow">
                      {boss.title}
                    </div>
                  </div>
                </div>
              </div>
              <div className="space-y-1.5 pt-0.5">
                {boss.orbitRule && (
                  <div className="rounded-lg border border-violet-400/45 bg-violet-500/15 p-2 text-xs">
                    <div className="font-bold text-violet-200">
                      🛸 특수 궤도 [{boss.orbitRule.name}]
                    </div>
                    <div className="text-slate-100 leading-snug">{boss.orbitRule.description}</div>
                  </div>
                )}
                {boss.gimmicks.map((g) => (
                  <div key={g.id} className="rounded-lg bg-slate-950/80 p-2 text-xs">
                    <div className="font-bold text-amber-200">[{g.label}]</div>
                    <div className="text-slate-200 leading-snug">{g.description}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-lg bg-cyan-500/15 border border-cyan-400/35 p-2 text-xs text-cyan-100 leading-snug">
                💡 {boss.counterTip}
              </div>
            </div>
          )}
        </div>

        {/* Character Badge */}
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-950/80 border border-slate-800 p-2.5">
          <CharacterPortrait
            characterId={state.characterId}
            slot="sd"
            className="h-12 w-12 shrink-0 rounded-lg border border-slate-700"
          />
          <div className="min-w-0">
            <div className="text-sm font-black text-white">
              {charDef.icon} {charDef.name}
            </div>
            <div className="text-xs text-slate-300 truncate">
              유물 {state.relicIds.length}개 · 황금패 {state.deckMods.goldenTileIds.length}종
            </div>
          </div>
        </div>
      </aside>

      {/* Center: 7-Floor Tower Graph with Neon SVG Branch Connectors */}
      <section className="glass-panel relative flex-1 overflow-hidden rounded-2xl p-4">
        {/* SVG Branch Lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {actMap.nodes.map((node) => {
            const from = getNodeCoords(node);
            return node.nextIds.map((nextId) => {
              const target = nodeById.get(nextId);
              if (!target) return null;
              const to = getNodeCoords(target);
              const isHighlighted =
                (actMap.currentNodeId === node.id && availableIds.has(nextId)) ||
                (node.cleared && target.cleared);
              return (
                <line
                  key={`${node.id}_${nextId}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={isHighlighted ? '#f5c65c' : 'rgba(148, 163, 184, 0.35)'}
                  strokeWidth={isHighlighted ? 0.6 : 0.32}
                  strokeDasharray={isHighlighted ? undefined : '1.2 1.2'}
                />
              );
            });
          })}
        </svg>

        {/* Floor labels on left */}
        {[7, 6, 5, 4, 3, 2, 1].map((f) => {
          const y = 9 + ((7 - f) / 6) * 82;
          return (
            <div
              key={`fl_${f}`}
              style={{ top: `${y}%` }}
              className="pointer-events-none absolute left-4 -translate-y-1/2 font-display text-sm font-black text-slate-400"
            >
              {f}F
            </div>
          );
        })}

        {/* Positioned Nodes */}
        {actMap.nodes.map((node) => {
          const { x, y } = getNodeCoords(node);
          const isAvailable = availableIds.has(node.id);
          const isCurrent = actMap.currentNodeId === node.id;

          return (
            <button
              key={node.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => onSelectNode(node.id)}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-sm font-black transition-all ${
                NODE_COLORS[node.type]
              } ${
                isAvailable
                  ? 'z-20 scale-105 ring-2 ring-amber-300 shadow-[0_0_22px_rgba(245,198,92,0.65)] hover:scale-110 cursor-pointer'
                  : node.cleared
                    ? 'z-10 opacity-50 line-through cursor-default'
                    : 'z-10 opacity-60 cursor-not-allowed'
              } ${isCurrent ? 'z-20 ring-2 ring-cyan-300 opacity-95' : ''}`}
            >
              <span>{node.label}</span>
              {isAvailable && (
                <span className="h-2 w-2 rounded-full bg-amber-300 animate-ping" />
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
