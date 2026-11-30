import type { RailSynergy, RoundState } from '../engine/types';
import { TileView } from './TileView';

interface RailDraftProps {
  readonly round: RoundState;
  readonly frontSynergies: readonly RailSynergy[];
  readonly tutorialHighlightCol?: number | null;
  readonly telegraphWarning?: boolean;
  readonly onDrawRail: (colIndex: number) => void;
  readonly onStarlightPull: (colIndex: number, rowIndex: number) => void;
  readonly onHoverTile: () => void;
}

export function RailDraft({
  round,
  frontSynergies,
  tutorialHighlightCol = null,
  telegraphWarning = false,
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
      className={`glass-panel relative flex flex-1 flex-col justify-between rounded-2xl px-5 py-3 transition-all duration-200 min-h-0 ${
        !isDrawPhase ? 'opacity-60' : ''
      } ${
        isPeekMode
          ? 'ring-2 ring-cyan-300/80'
          : telegraphWarning
            ? 'ring-2 ring-amber-400/70'
            : ''
      }`}
    >
      {/* Readable Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-black text-slate-100">4열 패산</span>
          <span className="font-mono text-xs font-bold text-slate-400">남은 패 {round.wall.length}</span>
        </div>
        <span
          className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
            isPeekMode
              ? 'bg-cyan-500/20 text-cyan-200'
              : round.isMenzen
                ? 'bg-slate-800/80 text-cyan-300'
                : 'bg-rose-500/15 text-rose-300'
          }`}
        >
          {isPeekMode ? '🌠 뒷줄 선택' : round.isMenzen ? '멘젠' : '울기'}
        </span>
      </div>

      {/* Spacious 4 Columns with Larger Tactile Tiles */}
      <div className="my-auto grid grid-cols-4 gap-5 px-4 py-1">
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
              className="flex flex-col items-center gap-2 rounded-2xl bg-slate-950/40 border border-slate-800/50 py-3 px-2"
            >
              {round.peekActive && deep && (
                <TileView
                  tileId={deep.tileId}
                  isDora={doraSet.has(deep.tileId)}
                  isGolden={deep.isGolden}
                  size="xs"
                  highlight={isPeekMode ? 'skill' : null}
                  onClick={isPeekMode ? () => onStarlightPull(colIdx, 2) : undefined}
                />
              )}

              {back ? (
                <TileView
                  tileId={back.tileId}
                  isDora={!hideBackPreview && doraSet.has(back.tileId)}
                  isGolden={!hideBackPreview && back.isGolden}
                  hidden={hideBackPreview}
                  size="sm"
                  dimmed={!isPeekMode}
                  highlight={isPeekMode ? 'skill' : null}
                  onClick={isPeekMode ? () => onStarlightPull(colIdx, 1) : undefined}
                />
              ) : (
                <div className="h-[62px] w-11 rounded-lg border border-dashed border-slate-800" />
              )}

              <span className="text-[10px] text-slate-600 leading-none">▼</span>

              {front ? (
                <TileView
                  key={front.uid}
                  tileId={front.tileId}
                  isDora={doraSet.has(front.tileId)}
                  isGolden={front.isGolden}
                  frozen={frozen}
                  size="lg"
                  className="animate-rail-drop"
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
                <div className="h-[88px] w-[64px] rounded-xl border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-600">
                  —
                </div>
              )}
            </div>
          );
        })}
      </div>

      {round.isRiichi && (
        <div className="flex items-center justify-center gap-3 rounded-xl border border-rose-400/70 bg-gradient-to-r from-rose-500/20 via-amber-500/20 to-rose-500/20 py-1.5 px-4 shadow-[0_0_20px_rgba(244,63,94,0.28)]">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400 animate-ping" />
          <span className="font-display text-sm font-black tracking-[0.2em] text-amber-200">
            ⚡ RIICHI OVERDRIVE
          </span>
          {round.riichiTurnStamp !== null &&
            round.totalTurnsUsedInRound - round.riichiTurnStamp <= 1 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-black text-white">
                🔥 일발 찬스!
              </span>
            )}
          <span className="text-xs font-bold text-amber-100/95">
            뒷도라 {round.uraDoras.length}장 대기
          </span>
        </div>
      )}
    </section>
  );
}
