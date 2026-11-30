import { getBossDef } from '../engine/dataLoader';
import { getTileDisplay } from '../engine/tileUtils';
import type { CallOption, RoundState, TileId } from '../engine/types';
import { TileView } from './TileView';

interface OrbitStreamProps {
  readonly round: RoundState;
  readonly callOptions: readonly CallOption[];
  readonly waits: readonly TileId[];
  readonly onCallOrbit: (callId: string) => void;
  readonly onFoxfireSnatch: (orbitIndex: number) => void;
  readonly onOpenDrawer: () => void;
  readonly onHoverTile: () => void;
}

export function OrbitStream({
  round,
  callOptions,
  waits,
  onCallOrbit,
  onFoxfireSnatch,
  onOpenDrawer,
  onHoverTile,
}: OrbitStreamProps) {
  const isDrawPhase = round.phase === 'draw';
  const isSnatchMode = round.activeSkillMode === 'foxfire_snatch';
  const doraSet = new Set(round.doras);
  const boss = getBossDef(round.bossId);
  const canSeeMirage = round.peekActive || round.isRiichi;

  return (
    <section
      className={`glass-panel relative rounded-2xl px-4 py-2 transition-all duration-200 ${
        !isDrawPhase ? 'opacity-60' : ''
      } ${isSnatchMode ? 'ring-2 ring-rose-400/80' : ''}`}
    >
      {/* Clean header: Orbit Tag | Dora + Wind Pills + Drawer Trigger */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-black text-slate-100 whitespace-nowrap">유실 궤도</span>
          <span className="rounded-md bg-violet-500/20 px-2 py-0.5 text-xs font-bold text-violet-200 whitespace-nowrap">
            {round.bossId === 'B2B' ? '1턴' : '0턴'}
          </span>
          {boss?.orbitRule && (
            <span
              title={boss.orbitRule.description}
              className="rounded-md border px-2 py-0.5 text-xs font-bold truncate cursor-help"
              style={{
                borderColor: `${boss.themeColor}66`,
                backgroundColor: `${boss.themeColor}18`,
                color: '#f1f5f9',
              }}
            >
              {boss.icon} {boss.orbitRule.name}
            </span>
          )}
          {isSnatchMode && (
            <span className="text-xs font-bold text-rose-300">🦊 패 선택</span>
          )}
        </div>

        {/* Right: Readable Inline Dora + Wind + Info Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-0.5">
            <span className="text-xs font-bold text-amber-300">✨도라</span>
            {round.doras.map((d, i) => {
              const di = getTileDisplay(d);
              return (
                <span
                  key={`${d}_${i}`}
                  className="rounded px-1.5 text-xs font-black"
                  style={{ color: di.color, backgroundColor: `${di.color}1a` }}
                >
                  {di.shortLabel}
                </span>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenDrawer}
            className={`rounded-lg border px-3 py-0.5 text-xs font-bold transition-colors cursor-pointer ${
              waits.length > 0
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-slate-700 bg-slate-900 text-slate-200 hover:text-white'
            }`}
            title="추천 역·대기패·버림패 서랍 열기"
          >
            {waits.length > 0 ? `🎯 대기 ${waits.length}` : `📡 정보`}
          </button>
        </div>
      </div>

      {/* Orbit Tiles */}
      <div className="flex items-start justify-center gap-6 min-h-[88px]">
        {round.orbit.length === 0 ? (
          <div className="self-center text-sm text-slate-600">—</div>
        ) : (
          round.orbit.map((tile, idx) => {
            const tileCalls = callOptions.filter((c) => c.orbitIndex === idx);
            const hasRon = tileCalls.some((c) => c.type === 'ron');
            const isFrostLocked = Boolean(round.orbitLockedIndices?.[idx]);
            const isVeiled = Boolean(round.orbitHiddenIndices?.[idx]) && !canSeeMirage && !hasRon;

            return (
              <div
                key={tile.uid}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="animate-orbit-slide flex flex-col items-center gap-1"
              >
                <TileView
                  tileId={tile.tileId}
                  isDora={!isVeiled && doraSet.has(tile.tileId)}
                  isGolden={!isVeiled && tile.isGolden}
                  hidden={isVeiled}
                  frozen={isFrostLocked}
                  size="sm"
                  highlight={
                    isSnatchMode ? 'skill' : hasRon ? 'win' : tileCalls.length > 0 ? 'tenpai' : null
                  }
                  onMouseEnter={onHoverTile}
                  onClick={isSnatchMode ? () => onFoxfireSnatch(idx) : undefined}
                />

                {isFrostLocked && !hasRon && (
                  <span className="text-[11px] font-bold text-sky-300">🧊 봉인</span>
                )}

                {isDrawPhase && !isSnatchMode && tileCalls.length > 0 && (
                  <div className="flex flex-col items-center gap-0.5">
                    <div className="flex flex-wrap justify-center gap-1">
                      {tileCalls.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onCallOrbit(opt.id)}
                          title={opt.warningText}
                          className={`rounded-md px-2.5 py-0.5 text-xs font-black transition-transform hover:scale-105 cursor-pointer ${
                            opt.type === 'ron'
                              ? 'bg-amber-400 text-slate-950'
                              : opt.hasYaku
                                ? 'bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 hover:bg-emerald-500/35'
                                : 'bg-rose-500/20 border border-rose-400/60 text-rose-200 hover:bg-rose-500/35'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <span
                      title={tileCalls[0].warningText}
                      className={`text-[11px] font-bold ${
                        tileCalls[0].hasYaku ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {tileCalls[0].type === 'ron'
                        ? '화료'
                        : tileCalls[0].hasYaku
                          ? `✓ ${tileCalls[0].previewYakuNames[0]}`
                          : '⚠ 역없음'}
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
