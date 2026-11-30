import { useState } from 'react';
import { groupHandTiles } from '../engine/handGrouper';
import { isNumberTile, shiftTileId } from '../engine/tileUtils';
import type {
  DiscardAdvice,
  RoundState,
  ScoreBreakdown,
  TileId,
  TileInstance,
} from '../engine/types';
import { TileView } from './TileView';

interface HandTrayProps {
  readonly round: RoundState;
  readonly tsumoPreview: ScoreBreakdown;
  readonly canDeclareRiichi: boolean;
  readonly riichiWager: number;
  readonly hasShiftUpgrade: boolean;
  readonly hoveredAdvice: DiscardAdvice | null;
  readonly tutorialHighlightUid?: string | null;
  readonly onHoverTile: (tileUid: string | null) => void;
  readonly onDiscardTile: (tileUid: string) => void;
  readonly onDeclareTsumo: () => void;
  readonly onDeclareRiichi: () => void;
  readonly onDeclareAnkan: (tileId: TileId) => void;
  readonly onDeclareKakan: (tileUid: string) => void;
  readonly onApplyShift: (tileUid: string, delta: number) => void;
  readonly onApplyTransmute: (tileUid: string) => void;
  readonly onCancelSkill: () => void;
}

const GROUP_STYLE = {
  complete: 'border-emerald-400/45 bg-emerald-500/8 text-emerald-300',
  kan: 'border-amber-400/60 bg-amber-500/12 text-amber-300',
  pair: 'border-yellow-400/50 border-dashed bg-yellow-500/8 text-yellow-200',
  taatsu: 'border-cyan-400/45 border-dashed bg-cyan-500/8 text-cyan-200',
  orphan: 'border-slate-700/80 bg-slate-900/60 text-slate-400',
} as const;

export function HandTray({
  round,
  tsumoPreview,
  canDeclareRiichi,
  riichiWager,
  hasShiftUpgrade,
  hoveredAdvice,
  tutorialHighlightUid = null,
  onHoverTile,
  onDiscardTile,
  onDeclareTsumo,
  onDeclareRiichi,
  onDeclareAnkan,
  onDeclareKakan,
  onApplyShift,
  onApplyTransmute,
  onCancelSkill,
}: HandTrayProps) {
  const [shiftSelected, setShiftSelected] = useState<TileInstance | null>(null);
  const [touchArmedUid, setTouchArmedUid] = useState<string | null>(null);
  const isTouch =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;
  const groups = groupHandTiles(round.hand);
  const doraSet = new Set(round.doras);
  const isDiscardPhase = round.phase === 'discard';
  const isShiftMode = round.activeSkillMode === 'shift_number';
  const isTransmuteMode = round.activeSkillMode === 'fate_transmute';

  // Detect Ankan & Kakan availability during discard phase
  const ankanTileId =
    isDiscardPhase && !round.isRiichi
      ? groups.find((g) => g.type === 'kan')?.tiles[0]?.tileId ?? null
      : null;

  const kakanTile =
    isDiscardPhase && !round.isRiichi
      ? round.hand.find((t) =>
          round.melds.some((m) => m.type === 'pon' && m.baseTileId === t.tileId),
        ) ?? null
      : null;

  const handleTileClick = (tile: TileInstance) => {
    if (isShiftMode) {
      if (isNumberTile(tile.tileId)) {
        setShiftSelected(tile);
      }
      return;
    }
    if (isTransmuteMode) {
      onApplyTransmute(tile.uid);
      return;
    }
    if (isDiscardPhase && !round.isRiichi) {
      if (isTouch && touchArmedUid !== tile.uid) {
        setTouchArmedUid(tile.uid);
        onHoverTile(tile.uid);
        return;
      }
      setTouchArmedUid(null);
      onDiscardTile(tile.uid);
    }
  };

  const shiftDeltas = hasShiftUpgrade ? [-2, -1, 1, 2] : [-1, 1];

  return (
    <section
      className={`glass-panel relative shrink-0 rounded-xl px-3 py-2 transition-all ${
        isDiscardPhase
          ? 'border-cyan-400/60 shadow-[0_0_24px_rgba(0,210,255,0.2)]'
          : 'border-slate-700/60'
      }`}
    >
      {/* Top Coach / Skill Prompt Strip */}
      <div className="mb-1.5 flex items-center justify-between gap-2 min-h-[22px]">
        <div className="flex items-center gap-2 text-xs min-w-0">
          {isShiftMode ? (
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <span>✨ 숫자 변형 모드: 손패의 숫자 패를 클릭하세요</span>
              {shiftSelected && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-emerald-400/60 px-2 py-0.5">
                  {shiftDeltas.map((d) => {
                    const target = shiftTileId(shiftSelected.tileId, d);
                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={target === null}
                        onClick={() => {
                          onApplyShift(shiftSelected.uid, d);
                          setShiftSelected(null);
                        }}
                        className="rounded bg-emerald-500/25 hover:bg-emerald-400 hover:text-slate-950 disabled:opacity-30 px-2 py-0.5 text-[11px] font-black cursor-pointer"
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setShiftSelected(null);
                  onCancelSkill();
                }}
                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 cursor-pointer"
              >
                취소
              </button>
            </div>
          ) : isTransmuteMode ? (
            <div className="flex items-center gap-2 text-violet-300 font-bold">
              <span>⚙️ 운명 치환: 현재 도라로 변성할 손패 1장을 클릭하세요!</span>
              <button
                type="button"
                onClick={onCancelSkill}
                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 cursor-pointer"
              >
                취소
              </button>
            </div>
          ) : hoveredAdvice ? (
            <span
              className={`font-bold truncate ${
                hoveredAdvice.status === 'tenpai'
                  ? hoveredAdvice.hasYakuWait
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                  : hoveredAdvice.status === 'breaks_set'
                    ? 'text-rose-400'
                    : hoveredAdvice.status === 'orphan'
                      ? 'text-cyan-300'
                      : 'text-slate-300'
              }`}
            >
              {hoveredAdvice.message}
            </span>
          ) : (
            <span className="font-semibold text-slate-300 truncate">{round.statusMessage}</span>
          )}
        </div>

        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${
            isDiscardPhase
              ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          {isDiscardPhase ? '▶ 버리기 / 화료 차례' : '▶ 뽑기 / 울기 차례'}
        </span>
      </div>

      {/* Main Tray: Grouped Concealed Hand + Open Melds + Primary Action Buttons */}
      <div className="flex items-end justify-between gap-2.5">
        {/* Hand Groups + Melds */}
        <div className="flex flex-1 items-end gap-2 overflow-x-auto pb-0.5">
          {groups.map((grp, gIdx) => (
            <div
              key={`${grp.type}_${gIdx}`}
              className={`flex flex-col items-center rounded-xl border px-1.5 pt-1 pb-1.5 ${GROUP_STYLE[grp.type]}`}
            >
              <span className="mb-1 text-[9px] font-black whitespace-nowrap">{grp.label}</span>
              <div className="flex items-center gap-1">
                {grp.tiles.map((tile) => {
                  const isTut = tutorialHighlightUid === tile.uid;
                  const canInteract =
                    (isDiscardPhase && !round.isRiichi) ||
                    (isShiftMode && isNumberTile(tile.tileId)) ||
                    isTransmuteMode;
                  return (
                    <TileView
                      key={tile.uid}
                      tileId={tile.tileId}
                      isDora={doraSet.has(tile.tileId)}
                      isGolden={tile.isGolden}
                      dimmed={grp.type === 'orphan' && !isTut}
                      size="md"
                      highlight={
                        shiftSelected?.uid === tile.uid || (isTouch && touchArmedUid === tile.uid)
                          ? 'selected'
                          : isTut
                            ? 'win'
                            : isTransmuteMode || (isShiftMode && isNumberTile(tile.tileId))
                              ? 'skill'
                              : null
                      }
                      disabled={!canInteract}
                      onMouseEnter={() => onHoverTile(tile.uid)}
                      onMouseLeave={() => onHoverTile(null)}
                      onClick={() => handleTileClick(tile)}
                    />
                  );
                })}
              </div>
            </div>
          ))}

          {/* Open / Concealed Melds */}
          {round.melds.length > 0 && (
            <div className="flex items-end gap-1.5 border-l border-slate-700/70 pl-2">
              {round.melds.map((meld, mIdx) => (
                <div
                  key={`meld_${mIdx}`}
                  className="flex flex-col items-center rounded-xl border border-amber-400/40 bg-amber-500/10 px-1.5 pt-1 pb-1.5"
                >
                  <span className="mb-1 text-[9px] font-black text-amber-300 uppercase">
                    {meld.type === 'chi'
                      ? '🔗치'
                      : meld.type === 'pon'
                        ? '⚡펑'
                        : meld.type === 'ankan'
                          ? '💥암깡'
                          : meld.type === 'kakan'
                            ? '💥가깡'
                            : '💥명깡'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {meld.tiles.map((t) => (
                      <TileView
                        key={t.uid}
                        tileId={t.tileId}
                        isDora={doraSet.has(t.tileId)}
                        isGolden={t.isGolden}
                        size="xs"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Primary Actions */}
        <div className="flex w-[168px] shrink-0 flex-col gap-1.5">
          {/* Tsumo Win Button */}
          <button
            type="button"
            disabled={!isDiscardPhase || !tsumoPreview.valid}
            onClick={onDeclareTsumo}
            className={`w-full rounded-xl px-3 py-2 text-xs font-black transition-all ${
              isDiscardPhase && tsumoPreview.valid
                ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-rose-400 text-slate-950 shadow-[0_0_22px_rgba(245,198,92,0.75)] animate-pulse hover:scale-[1.03] cursor-pointer'
                : 'border border-slate-800 bg-slate-900/70 text-slate-600 cursor-not-allowed'
            }`}
          >
            {isDiscardPhase && tsumoPreview.valid
              ? `✨ 공명 완성! (${tsumoPreview.totalHan}판)`
              : '✨ 공명 완성!'}
          </button>

          {/* Riichi & Kan Row */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!canDeclareRiichi}
              onClick={onDeclareRiichi}
              title={`멘젠 텐파이에서 ${riichiWager}턴 공탁 → +1판 + 일발 + 뒷도라 + 론 개방!`}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-black transition-all ${
                canDeclareRiichi
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 shadow-[0_0_16px_rgba(0,210,255,0.65)] animate-pulse hover:scale-105 cursor-pointer'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-600 cursor-not-allowed'
              }`}
            >
              ⚡리치({riichiWager}t)
            </button>

            <button
              type="button"
              disabled={ankanTileId === null && kakanTile === null}
              onClick={() => {
                if (ankanTileId !== null) onDeclareAnkan(ankanTileId);
                else if (kakanTile) onDeclareKakan(kakanTile.uid);
              }}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-black transition-all ${
                ankanTileId !== null || kakanTile !== null
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.6)] hover:scale-105 cursor-pointer'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-600 cursor-not-allowed'
              }`}
            >
              {kakanTile ? '💥가깡!' : '💥깡'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
