import { useState } from 'react';
import { YAKU_LIST } from '../engine/dataLoader';
import type { SuitType, TileId } from '../engine/types';
import { TileView } from './TileView';

interface SanctuaryModalProps {
  readonly onApply: (
    optionId: string,
    targetSuit?: SuitType,
    targetTileId?: TileId,
    targetYakuId?: string,
  ) => void;
}

const ENGRAVE_CANDIDATES: readonly TileId[] = [4, 13, 22, 31, 32, 33];

export function SanctuaryModal({ onApply }: SanctuaryModalProps) {
  const [suit, setSuit] = useState<SuitType>('emerald');
  const [tileId, setTileId] = useState<TileId>(4);
  const [yakuId, setYakuId] = useState<string>('tanyao');

  const polishableYaku = YAKU_LIST.filter((y) => !y.isYakuman).slice(0, 12);

  return (
    <div className="glass-panel flex flex-1 flex-col justify-between rounded-2xl p-6 overflow-y-auto">
      <div>
        <div className="font-display text-xs font-black tracking-widest text-emerald-300">
          ORACLE SANCTUARY
        </div>
        <h2 className="mt-1 text-2xl font-black text-white">⛺ 오라클 성소 — 3택 영구 정비</h2>
        <p className="text-sm text-slate-300">
          이번 런 동안 영구 적용되는 강화 1가지를 선택하세요.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Option 1: Deck Trim */}
          <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/40 bg-slate-900/80 p-4">
            <div>
              <div className="text-3xl">✂️</div>
              <h3 className="mt-2 text-lg font-black text-cyan-200">① 덱 압축</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                패 풀에서 선택한 계열의 끝수 패 4장을 영구 제거해 단색·속공 확률을 높입니다.
              </p>
              <div className="mt-3 flex gap-1.5">
                {(['ruby', 'cobalt', 'emerald'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSuit(s)}
                    className={`flex-1 rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                      suit === s
                        ? 'border-cyan-300 bg-cyan-500/25 text-white'
                        : 'border-slate-700 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {s === 'ruby' ? '◆루비' : s === 'cobalt' ? '◎코발트' : '❖에메랄드'}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onApply('deck_trim', suit)}
              className="mt-4 w-full rounded-xl bg-cyan-400 py-2.5 text-sm font-black text-slate-950 hover:scale-[1.02] cursor-pointer"
            >
              덱 압축 적용 →
            </button>
          </div>

          {/* Option 2: Golden Tile Engrave */}
          <div className="flex flex-col justify-between rounded-2xl border border-amber-400/45 bg-slate-900/80 p-4">
            <div>
              <div className="text-3xl">🌟</div>
              <h3 className="mt-2 text-lg font-black text-amber-200">② 도라 황금 각인</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                선택한 패 1종을 영구 황금 패(+300 기초칩)로 각인합니다.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {ENGRAVE_CANDIDATES.map((id) => (
                  <TileView
                    key={id}
                    tileId={id}
                    isGolden={tileId === id}
                    highlight={tileId === id ? 'win' : null}
                    size="xs"
                    onClick={() => setTileId(id)}
                  />
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onApply('golden_engrave', undefined, tileId)}
              className="mt-4 w-full rounded-xl bg-amber-400 py-2.5 text-sm font-black text-slate-950 hover:scale-[1.02] cursor-pointer"
            >
              황금 각인 새기기 →
            </button>
          </div>

          {/* Option 3: Yaku Polish */}
          <div className="flex flex-col justify-between rounded-2xl border border-violet-400/45 bg-slate-900/80 p-4">
            <div>
              <div className="text-3xl">📖</div>
              <h3 className="mt-2 text-lg font-black text-violet-200">③ 비전 연마 (+1판)</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                선택한 역 1종의 판수를 이번 런 동안 영구적으로 +1판 강화합니다.
              </p>
              <select
                value={yakuId}
                onChange={(e) => setYakuId(e.target.value)}
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm font-bold text-slate-100"
              >
                {polishableYaku.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name} ({y.origin}) — 기본 {y.menzenHan}판
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => onApply('yaku_polish', undefined, undefined, yakuId)}
              className="mt-4 w-full rounded-xl bg-violet-400 py-2.5 text-sm font-black text-slate-950 hover:scale-[1.02] cursor-pointer"
            >
              비전 연마 완료 →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
