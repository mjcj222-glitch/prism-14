import { X } from 'lucide-react';
import { META_BLESSINGS } from '../engine/dataLoader';
import { getBlessingLevel } from '../engine/metaProgress';
import type { MetaProgress } from '../engine/types';

interface MetaShopModalProps {
  readonly meta: MetaProgress;
  readonly onBuyBlessing: (blessingId: string) => void;
  readonly onClose: () => void;
}

export function MetaShopModal({ meta, onBuyBlessing, onClose }: MetaShopModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex max-h-[86vh] w-full max-w-4xl flex-col rounded-2xl border border-amber-400/55 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="font-display text-[11px] font-black tracking-widest text-amber-300">
              ORACLE SHARD SANCTUM
            </div>
            <h2 className="text-2xl font-black text-white">✨ 오라클 축복 상점 (영구 강화)</h2>
            <p className="text-sm text-slate-300">
              런 종료 시 획득한 오라클 파편으로 모든 캐릭터에 영구 적용되는 시작 축복을 강화하세요.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-amber-400/60 bg-amber-500/15 px-4 py-1.5 font-display text-base font-black text-amber-300">
              ✨ {meta.oracleShards} 파편
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3.5 overflow-y-auto pr-1">
          {META_BLESSINGS.map((b) => {
            const level = getBlessingLevel(meta, b.id);
            const maxed = level >= b.maxLevel;
            const nextCost = maxed ? 0 : b.costs[level] ?? 0;
            const canBuy = !maxed && meta.oracleShards >= nextCost;

            return (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-slate-900/85 p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{b.icon}</span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: b.maxLevel }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2.5 w-4 rounded-full ${
                            i < level ? 'bg-amber-400 shadow-[0_0_8px_#f5c65c]' : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-2.5 text-base font-black text-white">
                    {b.name}{' '}
                    <span className="text-sm font-bold text-cyan-300">
                      Lv.{level}/{b.maxLevel}
                    </span>
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{b.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuyBlessing(b.id)}
                  className={`mt-4 w-full rounded-xl py-2.5 text-sm font-black transition-all ${
                    maxed
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 cursor-default'
                      : canBuy
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:scale-[1.02] cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {maxed ? 'MAX 강화 완료' : `✨ ${nextCost} 파편으로 강화`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
