import type { CallOption, RoundState } from '../engine/types';
import { TileView } from './TileView';

interface OrbitStreamProps {
  readonly round: RoundState;
  readonly callOptions: readonly CallOption[];
  readonly onCallOrbit: (callId: string) => void;
  readonly onFoxfireSnatch: (orbitIndex: number) => void;
  readonly onHoverTile: () => void;
}

export function OrbitStream({
  round,
  callOptions,
  onCallOrbit,
  onFoxfireSnatch,
  onHoverTile,
}: OrbitStreamProps) {
  const isDrawPhase = round.phase === 'draw';
  const isSnatchMode = round.activeSkillMode === 'foxfire_snatch';
  const doraSet = new Set(round.doras);

  return (
    <section
      className={`glass-panel relative rounded-xl px-3 py-2 transition-all duration-200 ${
        !isDrawPhase ? 'opacity-65 saturate-75' : ''
      } ${
        isSnatchMode
          ? 'ring-2 ring-rose-400 shadow-[0_0_24px_rgba(255,59,107,0.45)]'
          : 'border-violet-400/30'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-black tracking-wide text-violet-300">
            ═══ [ 유실 궤도 · 흐름패 ] ═══
          </span>
          <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-200">
            {round.bossId === 'B2B' ? '크로노스 과세 1턴' : '0턴 울기 (프리 액션)'}
          </span>
        </div>
        <span className="text-[10px] text-slate-400">
          {isSnatchMode
            ? '🦊 훔칠 패를 클릭하세요!'
            : '다음 턴 소멸 · 지나가는 순간 낚아채세요!'}
        </span>
      </div>

      <div className="flex items-start justify-center gap-4 min-h-[96px]">
        {round.orbit.length === 0 ? (
          <div className="self-center text-xs text-slate-500">이번 턴 궤도 패가 모두 소비되었습니다.</div>
        ) : (
          round.orbit.map((tile, idx) => {
            const tileCalls = callOptions.filter((c) => c.orbitIndex === idx);
            const hasRon = tileCalls.some((c) => c.type === 'ron');
            return (
              <div key={tile.uid} className="flex flex-col items-center gap-1">
                <TileView
                  tileId={tile.tileId}
                  isDora={doraSet.has(tile.tileId)}
                  isGolden={tile.isGolden}
                  size="sm"
                  highlight={isSnatchMode ? 'skill' : hasRon ? 'win' : tileCalls.length > 0 ? 'tenpai' : null}
                  onMouseEnter={onHoverTile}
                  onClick={isSnatchMode ? () => onFoxfireSnatch(idx) : undefined}
                />

                {/* Call action buttons + Pre-call No-Yaku Warning */}
                {isDrawPhase && !isSnatchMode && tileCalls.length > 0 && (
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex flex-wrap justify-center gap-1">
                      {tileCalls.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onCallOrbit(opt.id)}
                          title={opt.warningText}
                          className={`rounded-md px-2 py-0.5 text-[10px] font-black shadow transition-transform hover:scale-105 cursor-pointer ${
                            opt.type === 'ron'
                              ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 animate-pulse'
                              : opt.hasYaku
                                ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-100 hover:bg-emerald-500/40'
                                : 'bg-rose-500/25 border border-rose-400 text-rose-100 hover:bg-rose-500/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <span
                      className={`max-w-[140px] text-center text-[9px] font-bold leading-tight ${
                        tileCalls[0].hasYaku ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {tileCalls[0].warningText}
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
