import { getTileDisplay } from '../engine/tileUtils';
import type { RoundState, TileId, YakuRadarItem } from '../engine/types';
import { TileView } from './TileView';

interface YakuRadarProps {
  readonly round: RoundState;
  readonly radarItems: readonly YakuRadarItem[];
  readonly waits: readonly TileId[];
  readonly doraHanPerTile: number;
}

const SHORT_RADAR_NAMES: Record<string, string> = {
  chinitsu: '순수 단색',
  honitsu: '단색 공명',
  tanyao: '중앙 돌파',
  toitoi: '트리플 폭주',
  chiitoitsu: '세븐 페어',
  daisangen: '🌟 삼원 각성',
};

export function YakuRadar({ round, radarItems, waits, doraHanPerTile }: YakuRadarProps) {
  const windInfo = getTileDisplay(round.roundWind);
  const recentDiscards = round.discards.slice(-10);

  return (
    <aside className="glass-panel flex w-[204px] shrink-0 flex-col justify-between gap-2 rounded-xl p-2.5 overflow-hidden">
      {/* Dora + Round Wind */}
      <div className="space-y-2.5">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-300">
              ✨ 도라 +{doraHanPerTile}판
            </span>
            <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
              {windInfo.label}풍
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-950/70 border border-slate-800/80 p-2">
            {round.doras.map((doraId, idx) => (
              <TileView key={`dora_${idx}_${doraId}`} tileId={doraId} isDora size="xs" />
            ))}
          </div>
        </div>

        {/* Top 3 Real-time Yaku Radar */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold text-slate-400">추천 역</div>
          {radarItems.slice(0, 3).map((item) => {
            const pct = Math.min(100, Math.round((item.current / item.target) * 100));
            return (
              <div
                key={item.id}
                className={`rounded-lg border px-2 py-1.5 text-[11px] ${
                  item.completed
                    ? 'border-emerald-400/50 bg-emerald-500/12'
                    : 'border-slate-800/80 bg-slate-950/55'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-bold text-slate-200">
                    {SHORT_RADAR_NAMES[item.id] ?? item.name}
                  </span>
                  <span className="shrink-0 font-display text-[10px] font-bold text-amber-300">
                    +{item.han}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-cyan-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-slate-500">
                    {item.current}/{item.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Waiting Tiles + Compact Discard River */}
      <div className="space-y-2">
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold text-emerald-300">🎯 대기패</span>
            <span className="text-[10px] font-bold text-slate-500">
              {waits.length > 0 ? `${waits.length}종` : '—'}
            </span>
          </div>
          {waits.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {waits.slice(0, 5).map((w) => (
                <TileView key={`wait_${w}`} tileId={w} highlight="tenpai" size="xs" />
              ))}
              {waits.length > 5 && (
                <span className="self-center text-[10px] text-emerald-300 font-bold">
                  +{waits.length - 5}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800/70 bg-slate-950/55 px-2 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
            <span>버림패 강</span>
            <span>{round.discards.length}장</span>
          </div>
          {recentDiscards.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {recentDiscards.map((t) => {
                const info = getTileDisplay(t.tileId);
                return (
                  <span
                    key={t.uid}
                    className="rounded border px-1 py-0.5 text-[9px] font-bold leading-none bg-slate-900"
                    style={{ borderColor: `${info.color}55`, color: info.color }}
                  >
                    {info.shortLabel}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="text-[10px] text-slate-600">—</div>
          )}
        </div>
      </div>
    </aside>
  );
}
