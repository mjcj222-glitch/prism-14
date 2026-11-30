import type { RailSynergy, RoundState } from '../engine/types';
import { TileView } from './TileView';

interface RailDraftProps {
  readonly round: RoundState;
  readonly frontSynergies: readonly RailSynergy[];
  readonly tutorialHighlightCol?: number | null;
  readonly onDrawRail: (colIndex: number) => void;
  readonly onStarlightPull: (colIndex: number, rowIndex: number) => void;
  readonly onHoverTile: () => void;
}

export function RailDraft({
  round,
  frontSynergies,
  tutorialHighlightCol = null,
  onDrawRail,
  onStarlightPull,
  onHoverTile,
}: RailDraftProps) {
  const isDrawPhase = round.phase === 'draw';
  const isPeekMode = round.activeSkillMode === 'starlight_peek';
  const hideBackPreview = round.bossId === 'B1B' && !round.peekActive;
  const doraSet = new Set(round.doras);

  return (
    <section
      className={`glass-panel relative flex flex-1 flex-col justify-between rounded-xl px-3 py-2.5 transition-all duration-200 min-h-0 ${
        !isDrawPhase ? 'opacity-65 saturate-75' : ''
      } ${
        isPeekMode
          ? 'ring-2 ring-cyan-300 shadow-[0_0_26px_rgba(0,210,255,0.45)]'
          : 'border-cyan-400/25'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-black tracking-wide text-cyan-300">
          [ 4열 공개 패산 · 앞줄 선택 / 뒷줄 예고 ]
        </span>
        <span className="text-[10px] font-semibold text-slate-400">
          {isPeekMode
            ? '🌠 성좌 투시 활성! 2~3번째 줄 패를 클릭해 앞줄로 끌어오세요!'
            : isDrawPhase
              ? '앞줄 1장 클릭 (1턴 소모 · 멘젠 유지)'
              : '손패에서 1장을 버릴 차례입니다'}
        </span>
      </div>

      {/* 4 Columns */}
      <div className="my-auto grid grid-cols-4 gap-3 px-2 py-1">
        {round.rails.map((col, colIdx) => {
          const front = col[0];
          const back = col[1];
          const deep = col[2];
          const frozen = round.frozenColumns[colIdx];
          const synergy = frontSynergies[colIdx];
          const isTutHighlight = tutorialHighlightCol === colIdx;

          return (
            <div
              key={`rail_col_${colIdx}`}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-slate-950/55 border border-slate-800/80 py-2 px-1.5"
            >
              {/* Hidden 3rd row when Luna peek is active */}
              {round.peekActive && deep && (
                <div className="flex flex-col items-center">
                  <span className="mb-0.5 text-[9px] font-bold text-cyan-300">🌠 3줄 투시</span>
                  <TileView
                    tileId={deep.tileId}
                    isDora={doraSet.has(deep.tileId)}
                    isGolden={deep.isGolden}
                    size="xs"
                    highlight={isPeekMode ? 'skill' : null}
                    onClick={isPeekMode ? () => onStarlightPull(colIdx, 2) : undefined}
                  />
                </div>
              )}

              {/* Back row (Next-turn preview) */}
              <div className="flex flex-col items-center">
                <span className="mb-0.5 text-[9px] font-bold text-slate-500">예고</span>
                {back ? (
                  <TileView
                    tileId={back.tileId}
                    isDora={!hideBackPreview && doraSet.has(back.tileId)}
                    isGolden={!hideBackPreview && back.isGolden}
                    hidden={hideBackPreview}
                    size="xs"
                    dimmed={!isPeekMode}
                    highlight={isPeekMode ? 'skill' : null}
                    onClick={isPeekMode ? () => onStarlightPull(colIdx, 1) : undefined}
                  />
                ) : (
                  <div className="h-11 w-8 rounded-md border border-dashed border-slate-800" />
                )}
              </div>

              <span className="text-[10px] text-cyan-400/60 leading-none">▼</span>

              {/* Front row (Clickable draw) */}
              {front ? (
                <TileView
                  tileId={front.tileId}
                  isDora={doraSet.has(front.tileId)}
                  isGolden={front.isGolden}
                  frozen={frozen}
                  size="md"
                  synergy={isDrawPhase && !frozen ? synergy : undefined}
                  highlight={
                    isTutHighlight || synergy?.badge === 'win'
                      ? 'win'
                      : synergy?.badge === 'tenpai'
                        ? 'tenpai'
                        : null
                  }
                  disabled={!isDrawPhase || isPeekMode}
                  onMouseEnter={onHoverTile}
                  onClick={() => onDrawRail(colIdx)}
                />
              ) : (
                <div className="h-[74px] w-[54px] rounded-xl border border-dashed border-slate-800 flex items-center justify-center text-[10px] text-slate-600">
                  소진
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Riichi Stick Bar */}
      {round.isRiichi ? (
        <div className="flex items-center justify-center gap-3 rounded-lg border border-amber-400/70 bg-gradient-to-r from-rose-600/30 via-amber-500/25 to-rose-600/30 py-1 px-3 shadow-[0_0_20px_rgba(245,198,92,0.4)]">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_10px_#ff3b6b] animate-ping" />
          <span className="font-display text-xs font-black tracking-[0.2em] text-amber-200">
            ═══ ⚡ RIICHI OVERDRIVE STICK ⚡ ═══
          </span>
          <span className="text-[10px] font-bold text-amber-100">
            뒷도라 {round.uraDoras.length}장 대기 중
          </span>
        </div>
      ) : (
        <div className="text-center text-[10px] text-slate-500">
          남은 패산: <span className="font-mono font-bold text-slate-300">{round.wall.length}</span>장
          {' · '}
          상태: <span className={round.isMenzen ? 'text-cyan-300 font-bold' : 'text-rose-300 font-bold'}>
            {round.isMenzen ? '멘젠 (리치 가능)' : '울기 오픈 상태'}
          </span>
        </div>
      )}
    </section>
  );
}
