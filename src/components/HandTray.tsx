import { useState } from 'react';
import { groupHandTiles } from '../engine/handGrouper';
import { countRemainingWaitCopies, pickOptimalHonorTile } from '../engine/roundHelpers';
import { getTileDisplay, isNumberTile, shiftTileId } from '../engine/tileUtils';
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
  readonly waits: readonly TileId[];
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
  readonly onApplyVoidScribe: (tileUid: string) => void;
  readonly onCancelSkill: () => void;
}

const GROUP_ACCENT = {
  complete: { label: '완성', bar: 'border-t-emerald-400/75 text-emerald-300/90' },
  kan: { label: '깡', bar: 'border-t-amber-400/80 text-amber-300' },
  pair: { label: '짝', bar: 'border-t-yellow-400/75 text-yellow-200/90' },
  taatsu: { label: '대기', bar: 'border-t-cyan-400/65 text-cyan-300/85' },
  orphan: { label: '', bar: 'border-t-transparent text-slate-500' },
} as const;

export function HandTray({
  round,
  waits,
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
  onApplyVoidScribe,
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
  const isVoidScribeMode = round.activeSkillMode === 'void_scribe';
  const voidScribeTargetMeta = isVoidScribeMode
    ? getTileDisplay(pickOptimalHonorTile(round.hand, round.roundWind))
    : null;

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
      if (isNumberTile(tile.tileId)) setShiftSelected(tile);
      return;
    }
    if (isTransmuteMode) {
      onApplyTransmute(tile.uid);
      return;
    }
    if (isVoidScribeMode) {
      onApplyVoidScribe(tile.uid);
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
  const isTutorial = round.nodeId.startsWith('tutorial');
  const showTenpaiStrip = !isDiscardPhase && waits.length > 0 && !isShiftMode && !isTransmuteMode && !isVoidScribeMode;
  const showTopStrip = Boolean(
    isShiftMode || isTransmuteMode || isVoidScribeMode || hoveredAdvice || showTenpaiStrip || isTutorial,
  );

  return (
    <section
      className={`glass-panel relative shrink-0 rounded-2xl px-4 py-2.5 transition-all ${
        isDiscardPhase ? 'border-cyan-400/45' : ''
      }`}
    >
      {/* Contextual Top Strip — clear, legible coach & skill prompts */}
      {showTopStrip && (
        <div className="mb-2 flex items-center justify-between gap-2 text-sm">
          {isShiftMode ? (
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <span>✨ 숫자 패 선택</span>
              {shiftSelected && (
                <div className="flex items-center gap-1 rounded-lg bg-slate-900 border border-emerald-400/50 px-2 py-0.5">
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
            <div className="flex items-center gap-2 text-emerald-300 font-bold">
              <span>⚙️ 도라로 변성할 패 클릭</span>
              <button
                type="button"
                onClick={onCancelSkill}
                className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 cursor-pointer"
              >
                취소
              </button>
            </div>
          ) : isVoidScribeMode ? (
            <div className="flex items-center gap-2 text-violet-300 font-bold">
              <span>
                🌌 공허 각인 ➜ [{voidScribeTargetMeta?.shortLabel} {voidScribeTargetMeta?.label}]로 바꿀 손패 클릭
              </span>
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
                      : 'text-slate-400'
              }`}
            >
              {hoveredAdvice.message}
            </span>
          ) : showTenpaiStrip ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-black text-emerald-300 whitespace-nowrap">
                🎯 텐파이 대기패:
              </span>
              {waits.slice(0, 7).map((wId) => {
                const info = getTileDisplay(wId);
                const rem = countRemainingWaitCopies(round, wId);
                const isDoraWait = doraSet.has(wId);
                return (
                  <span
                    key={`wait_${wId}`}
                    className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-black bg-slate-950/90"
                    style={{
                      borderColor: isDoraWait ? '#f5c65c' : `${info.color}88`,
                      color: info.color,
                    }}
                  >
                    {isDoraWait && <span>✨</span>}
                    <span>{info.shortLabel}</span>
                    <span className={rem > 0 ? 'text-slate-200' : 'text-rose-400'}>
                      {rem}장
                    </span>
                  </span>
                );
              })}
              {waits.length > 7 && (
                <span className="text-xs font-bold text-slate-400">+{waits.length - 7}종</span>
              )}
            </div>
          ) : (
            <span className="font-bold text-amber-200 truncate">{round.statusMessage}</span>
          )}
        </div>
      )}

      {/* Clean Open Hand Row + Primary Actions */}
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-1 items-end gap-3 overflow-x-auto pb-0.5">
          {groups.map((grp, gIdx) => {
            const accent = GROUP_ACCENT[grp.type];
            return (
              <div
                key={`${grp.type}_${gIdx}`}
                className={`flex flex-col items-center border-t-2 pt-1.5 ${accent.bar}`}
              >
                <div className="flex items-center gap-1.5">
                  {grp.tiles.map((tile) => {
                    const isTut = tutorialHighlightUid === tile.uid;
                    const canInteract =
                      (isDiscardPhase && !round.isRiichi) ||
                      (isShiftMode && isNumberTile(tile.tileId)) ||
                      isTransmuteMode ||
                      isVoidScribeMode;
                    return (
                      <TileView
                        key={tile.uid}
                        tileId={tile.tileId}
                        isDora={doraSet.has(tile.tileId)}
                        isGolden={tile.isGolden}
                        isNew={round.lastDrawnUid === tile.uid}
                        dimmed={grp.type === 'orphan' && !isTut}
                        size="md"
                        highlight={
                          shiftSelected?.uid === tile.uid || (isTouch && touchArmedUid === tile.uid)
                            ? 'selected'
                            : isTut
                              ? 'win'
                              : isTransmuteMode ||
                                  isVoidScribeMode ||
                                  (isShiftMode && isNumberTile(tile.tileId))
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
                {accent.label && (
                  <span className="mt-1 text-[11px] font-bold leading-none opacity-90">
                    {accent.label}
                  </span>
                )}
              </div>
            );
          })}

          {round.melds.length > 0 && (
            <div className="flex items-end gap-2 border-l border-slate-800 pl-3">
              {round.melds.map((meld, mIdx) => (
                <div
                  key={`meld_${mIdx}`}
                  className="flex flex-col items-center border-t-2 border-t-amber-400/70 pt-1.5"
                >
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
                  <span className="mt-1 text-[11px] font-bold text-amber-300 leading-none">
                    {meld.type === 'chi'
                      ? '치'
                      : meld.type === 'pon'
                        ? '펑'
                        : meld.type === 'ankan'
                          ? '암깡'
                          : meld.type === 'kakan'
                            ? '가깡'
                            : '명깡'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Clean Action Buttons */}
        <div className="flex w-[168px] shrink-0 flex-col gap-1.5">
          <button
            type="button"
            disabled={!isDiscardPhase || !tsumoPreview.valid}
            onClick={onDeclareTsumo}
            className={`w-full rounded-xl px-3 py-2 text-sm font-black transition-all ${
              isDiscardPhase && tsumoPreview.valid
                ? 'bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(245,198,92,0.5)] hover:brightness-110 cursor-pointer'
                : 'border border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
            }`}
          >
            {isDiscardPhase && tsumoPreview.valid
              ? `✨ 완성 (${tsumoPreview.totalHan}판)`
              : '✨ 완성'}
          </button>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={!canDeclareRiichi}
              onClick={onDeclareRiichi}
              title={`리치 선언 (${riichiWager}턴 공탁 · +1판 · 뒷도라 오픈)`}
              className={`rounded-lg px-2 py-1.5 text-xs font-black transition-all ${
                canDeclareRiichi
                  ? 'bg-cyan-400 text-slate-950 hover:brightness-110 cursor-pointer'
                  : 'border border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
              }`}
            >
              ⚡리치
            </button>

            <button
              type="button"
              disabled={ankanTileId === null && kakanTile === null}
              onClick={() => {
                if (ankanTileId !== null) onDeclareAnkan(ankanTileId);
                else if (kakanTile) onDeclareKakan(kakanTile.uid);
              }}
              className={`rounded-lg px-2 py-1.5 text-xs font-black transition-all ${
                ankanTileId !== null || kakanTile !== null
                  ? 'bg-amber-400 text-slate-950 hover:brightness-110 cursor-pointer'
                  : 'border border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
              }`}
            >
              {kakanTile ? '💥가깡' : '💥깡'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
