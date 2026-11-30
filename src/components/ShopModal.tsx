import { GAME_CONFIG } from '../engine/dataLoader';
import type { GameState } from '../engine/types';

interface ShopModalProps {
  readonly state: GameState;
  readonly onBuyItem: (itemId: string) => void;
  readonly onReroll: () => void;
  readonly onLeave: () => void;
}

const RARITY_BADGE = {
  common: 'bg-slate-700 text-slate-200',
  rare: 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50',
  legendary: 'bg-amber-500/25 text-amber-200 border border-amber-400/60',
} as const;

export function ShopModal({ state, onBuyItem, onReroll, onLeave }: ShopModalProps) {
  const rerollCost =
    GAME_CONFIG.shopPrices.rerollBase +
    state.shopRerollCount * GAME_CONFIG.shopPrices.rerollIncrement;

  return (
    <div className="glass-panel flex flex-1 flex-col justify-between rounded-2xl p-6 overflow-y-auto">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="font-display text-xs font-black tracking-widest text-amber-300">
              ARCANE PRISM BOUTIQUE
            </div>
            <h2 className="mt-0.5 text-2xl font-black text-white">🏪 네온 오라클 상점</h2>
            <p className="text-xs text-slate-400">
              유물, 비전서(+1판 영구 강화), 패 정제로 덱 파워를 극대화하세요.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2 font-display text-lg font-black text-amber-300">
              🪙 {state.gold}G
            </div>
            <button
              type="button"
              disabled={state.gold < rerollCost}
              onClick={onReroll}
              className="rounded-xl border border-cyan-400/50 bg-cyan-500/15 hover:bg-cyan-500/30 disabled:opacity-40 px-4 py-2 text-xs font-black text-cyan-200 cursor-pointer"
            >
              🔄 상점 리롤 ({rerollCost}G)
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.shopItems.map((item) => {
            const affordable = state.gold >= item.price && !item.sold;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                  item.sold
                    ? 'border-slate-800 bg-slate-950/40 opacity-45'
                    : 'border-slate-700/80 bg-slate-900/80 hover:border-amber-400/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-3xl">{item.icon}</span>
                    {item.rarity && (
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${RARITY_BADGE[item.rarity]}`}>
                        {item.rarity === 'legendary'
                          ? '전설'
                          : item.rarity === 'rare'
                            ? '희귀'
                            : '일반'}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-black text-white">{item.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => onBuyItem(item.id)}
                  className={`mt-4 w-full rounded-xl py-2 text-xs font-black transition-all ${
                    item.sold
                      ? 'bg-slate-800 text-slate-500 cursor-default'
                      : affordable
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 hover:scale-[1.02] cursor-pointer'
                        : 'bg-slate-800 text-rose-300/70 cursor-not-allowed'
                  }`}
                >
                  {item.sold ? '구매 완료' : `🪙 ${item.price}G 구매`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={onLeave}
          className="rounded-xl bg-gradient-to-r from-cyan-400 to-violet-400 px-6 py-2.5 text-sm font-black text-slate-950 hover:scale-105 transition-transform cursor-pointer"
        >
          탑 지도로 돌아가기 →
        </button>
      </div>
    </div>
  );
}
