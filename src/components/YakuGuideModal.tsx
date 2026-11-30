import { X } from 'lucide-react';
import { YAKU_LIST } from '../engine/dataLoader';

interface YakuGuideModalProps {
  readonly yakuBonuses: Readonly<Record<string, number>>;
  readonly onClose: () => void;
}

export function YakuGuideModal({ yakuBonuses, onClose }: YakuGuideModalProps) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-violet-400/50 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-xl font-black text-white">📖 PRISM 14 리밸런싱 역(Yaku) 20종 도감</h2>
            <p className="text-xs text-slate-400">
              최종 점수 = (1,000 + 몸통·도라·유물 칩) × 판수 배율(1판×1 ~ 역만×32+) × 유물·캐릭터 곱연산
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 overflow-y-auto pr-1">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-950/95 text-[11px] text-slate-400">
              <tr>
                <th className="py-2 px-2">분류</th>
                <th className="py-2 px-2">역 이름 (원형)</th>
                <th className="py-2 px-2 text-center">멘젠 / 울기</th>
                <th className="py-2 px-2">완성 조건</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {YAKU_LIST.map((y) => {
                const bonus = yakuBonuses[y.id] ?? 0;
                return (
                  <tr key={y.id} className="hover:bg-slate-900/60">
                    <td className="py-2 px-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          y.isYakuman
                            ? 'bg-amber-500/25 text-amber-200'
                            : y.menzenOnly
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'bg-emerald-500/20 text-emerald-200'
                        }`}
                      >
                        {y.category}
                      </span>
                    </td>
                    <td className="py-2 px-2 font-bold text-white whitespace-nowrap">
                      {y.name}{' '}
                      <span className="font-normal text-slate-400">({y.origin})</span>
                      {bonus > 0 && (
                        <span className="ml-1 rounded bg-violet-500/30 px-1 text-[10px] text-violet-200">
                          +{bonus}강화
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2 text-center font-display font-bold text-amber-300 whitespace-nowrap">
                      {y.menzenHan + bonus} / {y.openHan > 0 ? y.openHan + bonus : '✕'}
                    </td>
                    <td className="py-2 px-2 text-slate-300">{y.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
