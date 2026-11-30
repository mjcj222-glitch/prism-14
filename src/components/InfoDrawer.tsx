import { useState } from 'react';
import { getTileDisplay } from '../engine/tileUtils';
import type { RoundState, TileId, YakuRadarItem } from '../engine/types';
import { TileView } from './TileView';

interface InfoDrawerProps {
  readonly open: boolean;
  readonly round: RoundState;
  readonly radarItems: readonly YakuRadarItem[];
  readonly waits: readonly TileId[];
  readonly onClose: () => void;
}

const SHORT_NAMES: Record<string, string> = {
  chinitsu: '순수 단색',
  honitsu: '단색 공명',
  tanyao: '중앙 돌파',
  toitoi: '트리플 폭주',
  chiitoitsu: '세븐 페어',
  daisangen: '🌟 삼원 각성',
};

export function InfoDrawer({ open, round, radarItems, waits, onClose }: InfoDrawerProps) {
  const [tab, setTab] = useState<'radar' | 'discards'>('radar');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex h-full w-80 flex-col gap-3 border-l border-slate-700/60 p-4 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex rounded-lg border border-slate-800 bg-slate-950/80 p-0.5 text-sm font-bold">
            <button
              type="button"
              onClick={() => setTab('radar')}
              className={`rounded-md px-3 py-1 cursor-pointer ${
                tab === 'radar' ? 'bg-slate-800 text-cyan-200' : 'text-slate-400'
              }`}
            >
              추천 역
            </button>
            <button
              type="button"
              onClick={() => setTab('discards')}
              className={`rounded-md px-3 py-1 cursor-pointer ${
                tab === 'discards' ? 'bg-slate-800 text-amber-200' : 'text-slate-400'
              }`}
            >
              버림패 ({round.discards.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-2.5 py-1 text-sm font-bold text-slate-300 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        {tab === 'radar' ? (
          <div className="flex flex-col gap-3 overflow-y-auto">
            {waits.length > 0 && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/8 p-3">
                <div className="mb-2 text-sm font-bold text-emerald-300">
                  🎯 대기패 ({waits.length}종)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {waits.map((w) => (
                    <TileView key={w} tileId={w} highlight="tenpai" size="xs" />
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {radarItems.map((item) => {
                const pct = Math.min(100, Math.round((item.current / item.target) * 100));
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-slate-100">
                        {SHORT_NAMES[item.id] ?? item.name}
                      </span>
                      <span className="font-display font-black text-amber-300">
                        +{item.han}판
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-cyan-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-bold text-slate-300">
                        {item.current}/{item.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap content-start gap-2 overflow-y-auto">
            {round.discards.length === 0 ? (
              <span className="text-sm text-slate-400">아직 버린 패가 없습니다.</span>
            ) : (
              round.discards.map((t) => {
                const info = getTileDisplay(t.tileId);
                return (
                  <span
                    key={t.uid}
                    className="rounded-lg border px-2.5 py-1 text-sm font-bold bg-slate-950"
                    style={{ borderColor: `${info.color}66`, color: info.color }}
                  >
                    {info.shortLabel}
                  </span>
                );
              })
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
