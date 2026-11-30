import { BookOpen, Home, Volume2, VolumeX, Zap } from 'lucide-react';
import { getRelicDef } from '../engine/dataLoader';
import type { GameState } from '../engine/types';

interface TopHudProps {
  readonly state: GameState;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
  readonly onToggleSpeed: () => void;
  readonly onOpenYakuGuide: () => void;
  readonly onReturnTitle: () => void;
  readonly onSkipTutorial?: () => void;
}

export function TopHud({
  state,
  muted,
  onToggleMute,
  onToggleSpeed,
  onOpenYakuGuide,
  onReturnTitle,
  onSkipTutorial,
}: TopHudProps) {
  const round = state.round;
  const stageLabel =
    state.screen === 'tutorial'
      ? `TUTORIAL ${state.tutorialStep}/2`
      : round
        ? `ACT ${state.act} · R${round.roundNumber}`
        : `ACT ${state.act} MAP`;

  return (
    <header className="glass-panel flex h-12 shrink-0 items-center justify-between gap-2 rounded-xl px-3 border-slate-700/60">
      {/* Left: Brand & Stage */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-display text-sm font-black tracking-widest bg-gradient-to-r from-cyan-300 via-violet-300 to-rose-400 bg-clip-text text-transparent whitespace-nowrap">
          PRISM 14
        </span>
        <span className="rounded-md bg-slate-800/90 border border-cyan-400/30 px-2 py-0.5 text-[11px] font-bold text-cyan-200 whitespace-nowrap">
          {stageLabel}
        </span>

        {round && (
          <div className="flex items-center gap-1 rounded-md bg-amber-500/15 border border-amber-400/35 px-2 py-0.5 text-xs font-bold text-amber-300 whitespace-nowrap">
            <Zap className="h-3.5 w-3.5 fill-amber-300" />
            <span>
              마력 {round.mana}/{round.maxMana}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1 rounded-md bg-yellow-500/15 border border-yellow-400/35 px-2 py-0.5 text-xs font-bold text-yellow-200 whitespace-nowrap">
          <span>🪙</span>
          <span>{state.gold}G</span>
        </div>
      </div>

      {/* Center: Equipped Relics */}
      <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-[420px]">
        {state.relicIds.map((rid, idx) => {
          const relic = getRelicDef(rid);
          if (!relic) return null;
          return (
            <div
              key={`${rid}_${idx}`}
              title={`${relic.name} (${relic.metaTag}) — ${relic.description}`}
              className="group relative flex items-center gap-1 rounded-lg border border-slate-600/60 bg-slate-900/90 px-2 py-0.5 text-xs cursor-help hover:border-amber-400/70 transition-colors"
            >
              <span>{relic.icon}</span>
              <span className="max-w-[78px] truncate text-[11px] font-medium text-slate-200">
                {relic.name}
              </span>
            </div>
          );
        })}
        {Array.from({ length: Math.max(0, 5 - state.relicIds.length) }).map((_, i) => (
          <div
            key={`empty_${i}`}
            className="h-6 w-6 rounded-lg border border-dashed border-slate-700/70 bg-slate-950/50"
          />
        ))}
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {state.screen === 'tutorial' && onSkipTutorial && (
          <button
            type="button"
            onClick={onSkipTutorial}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1 text-xs font-bold text-slate-200 cursor-pointer"
          >
            튜토리얼 건너뛰기 →
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSpeed}
          className={`rounded-lg border px-2 py-1 text-xs font-black cursor-pointer transition-colors ${
            state.speed2x
              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
          }`}
          title="연출 배속 전환"
        >
          {state.speed2x ? '2x' : '1x'}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-slate-500 cursor-pointer"
          title={muted ? '음소거 해제' : '음소거'}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-cyan-300" />}
        </button>

        <button
          type="button"
          onClick={onOpenYakuGuide}
          className="flex items-center gap-1 rounded-lg border border-violet-400/40 bg-violet-500/15 hover:bg-violet-500/25 px-2.5 py-1 text-xs font-bold text-violet-200 cursor-pointer"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>족보</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-400 hover:text-white hover:border-slate-500 cursor-pointer"
          title="캐릭터 선택으로"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
