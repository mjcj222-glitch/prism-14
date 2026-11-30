import { getEventDef } from '../engine/dataLoader';
import type { GameState } from '../engine/types';

interface EventModalProps {
  readonly state: GameState;
  readonly onChoose: (choiceId: string) => void;
  readonly onLeave: () => void;
}

export function EventModal({ state, onChoose, onLeave }: EventModalProps) {
  const ev = state.activeEventId ? getEventDef(state.activeEventId) : undefined;
  if (!ev) return null;

  return (
    <div className="glass-panel flex flex-1 items-center justify-center rounded-2xl p-6">
      <div className="w-full max-w-2xl rounded-2xl border border-violet-400/50 bg-slate-950/90 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="text-4xl">{ev.icon}</span>
          <div>
            <div className="font-display text-[11px] font-black tracking-widest text-violet-300">
              MYSTERY RIFT EVENT
            </div>
            <h2 className="text-2xl font-black text-white">{ev.name}</h2>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">{ev.description}</p>

        {state.eventResultMessage ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-sm font-bold text-emerald-200">
              {state.eventResultMessage}
            </div>
            <button
              type="button"
              onClick={onLeave}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-violet-400 py-3 text-sm font-black text-slate-950 hover:scale-[1.01] cursor-pointer"
            >
              탑 지도로 계속하기 →
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            {ev.choices.map((c) => {
              const canAfford = state.gold >= c.costGold;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onChoose(c.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs md:text-sm font-bold transition-all ${
                    canAfford
                      ? 'border-slate-700 bg-slate-900/90 hover:border-amber-400 hover:bg-slate-800 text-slate-100 cursor-pointer'
                      : 'border-slate-800 bg-slate-950/50 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>{c.label}</span>
                  {c.costGold > 0 && (
                    <span className="ml-3 shrink-0 rounded-md bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
                      🪙 {c.costGold}G
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
