import { getTileDisplay } from '../engine/tileUtils';
import type { RoundState, TileId, YakuRadarItem } from '../engine/types';
import { TileView } from './TileView';

interface YakuRadarProps {
  readonly round: RoundState;
  readonly radarItems: readonly YakuRadarItem[];
  readonly waits: readonly TileId[];
  readonly doraHanPerTile: number;
}

export function YakuRadar({ round, radarItems, waits, doraHanPerTile }: YakuRadarProps) {
  const windInfo = getTileDisplay(round.roundWind);

  return (
    <aside className="glass-panel flex w-[212px] shrink-0 flex-col justify-between gap-2.5 rounded-xl p-2.5 overflow-hidden">
      {/* Dora & Round Wind */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-amber-300">
            ✨ 도라 (+{doraHanPerTile}판)
          </span>
          <span className="rounded-md bg-violet-500/20 border border-violet-400/40 px-1.5 py-0.5 text-[10px] font-bold text-violet-200">
            🧭 {windInfo.label}풍
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-950/75 border border-amber-400/25 p-2">
          {round.doras.map((doraId, idx) => (
            <TileView key={`dora_${idx}_${doraId}`} tileId={doraId} isDora size="xs" />
          ))}
        </div>

        {/* Real-time Yaku Radar */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-cyan-300">📡 실시간 레이더</div>
          <div className="space-y-1.5">
            {radarItems.map((item) => {
              const pct = Math.min(100, Math.round((item.current / item.target) * 100));
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border px-2 py-1 text-[11px] ${
                    item.completed
                      ? 'border-emerald-400/60 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-950/65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-semibold text-slate-200">{item.name}</span>
                    <span className="shrink-0 font-display text-[10px] font-bold text-amber-300">
                      +{item.han}판
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono text-slate-400">
                      {item.current}/{item.target}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Waiting Tiles (Tenpai) */}
      <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold text-emerald-300">🎯 대기패</span>
          <span className="text-[10px] font-bold text-slate-400">
            {waits.length > 0 ? `${waits.length}종 텐파이!` : '조패 중'}
          </span>
        </div>
        {waits.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {waits.slice(0, 6).map((w) => (
              <TileView key={`wait_${w}`} tileId={w} highlight="tenpai" size="xs" />
            ))}
            {waits.length > 6 && (
              <span className="self-center text-[10px] text-emerald-300 font-bold">
                +{waits.length - 6}
              </span>
            )}
          </div>
        ) : (
          <p className="text-[10px] leading-snug text-slate-500">
            4묶음 + 1짝 완성까지 1장 남으면 대기패가 표시됩니다.
          </p>
        )}
      </div>
    </aside>
  );
}
