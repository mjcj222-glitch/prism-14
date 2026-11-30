import { BookOpen, Home, Library, Music, Volume2, VolumeX, Zap } from 'lucide-react';
import { getRelicDef } from '../engine/dataLoader';
import type { GameState } from '../engine/types';

interface TopHudProps {
  readonly state: GameState;
  readonly muted: boolean;
  readonly bgmEnabled: boolean;
  readonly largeText: boolean;
  readonly onToggleLargeText: () => void;
  readonly onToggleMute: () => void;
  readonly onToggleBgm: () => void;
  readonly onToggleSpeed: () => void;
  readonly onOpenYakuGuide: () => void;
  readonly onOpenCodex: () => void;
  readonly onReturnTitle: () => void;
  readonly onSkipTutorial?: () => void;
}

export function TopHud({
  state,
  muted,
  bgmEnabled,
  largeText,
  onToggleLargeText,
  onToggleMute,
  onToggleBgm,
  onToggleSpeed,
  onOpenYakuGuide,
  onOpenCodex,
  onReturnTitle,
  onSkipTutorial,
}: TopHudProps) {
  const round = state.round;
  const stageLabel =
    state.screen === 'tutorial'
      ? `TUTORIAL ${state.tutorialStep}/2`
      : round
        ? `ACT ${state.act} · R${round.roundNumber}`
        : `ACT ${state.act}`;

  return (
    <header className="glass-panel flex h-12 shrink-0 items-center justify-between gap-2 rounded-xl px-3.5">
      {/* Left: Brand & Resources */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-display text-base font-black tracking-wider text-white whitespace-nowrap">
          PRISM <span className="text-cyan-300">14</span>
        </span>
        <span className="rounded-md bg-slate-900 border border-slate-700/70 px-2.5 py-0.5 text-xs font-bold text-slate-100 whitespace-nowrap">
          {stageLabel}
        </span>

        {state.ascensionLevel > 0 && (
          <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-xs font-black text-rose-300 whitespace-nowrap">
            계위 {state.ascensionLevel}
          </span>
        )}

        {round && (
          <div className="flex items-center gap-1 rounded-md bg-slate-900 border border-slate-800 px-2.5 py-0.5 text-sm font-bold text-amber-300 whitespace-nowrap">
            <Zap className="h-3.5 w-3.5 fill-amber-300" />
            <span>
              {round.mana}/{round.maxMana}
            </span>
          </div>
        )}

        <div className="flex items-center gap-1 rounded-md bg-slate-900 border border-slate-800 px-2.5 py-0.5 text-sm font-bold text-yellow-200 whitespace-nowrap">
          <span>🪙</span>
          <span>{state.gold}G</span>
        </div>
      </div>

      {/* Center: Compact Equipped Relics */}
      <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-[380px]">
        {state.relicIds.map((rid, idx) => {
          const relic = getRelicDef(rid);
          if (!relic) return null;
          return (
            <div
              key={`${rid}_${idx}`}
              title={`${relic.name} — ${relic.description}`}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-xs cursor-help hover:border-amber-400/50 transition-colors"
            >
              <span>{relic.icon}</span>
              <span className="max-w-[84px] truncate text-xs font-semibold text-slate-200">
                {relic.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {state.screen === 'tutorial' && onSkipTutorial && (
          <button
            type="button"
            onClick={onSkipTutorial}
            className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1 text-xs font-bold text-slate-100 cursor-pointer"
          >
            건너뛰기 →
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLargeText}
          className={`rounded-lg border px-2.5 py-1 text-xs font-black cursor-pointer ${
            largeText
              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
          }`}
          title="큰 글씨 모드 전환"
        >
          {largeText ? '가+' : '가'}
        </button>

        <button
          type="button"
          onClick={onToggleSpeed}
          className={`rounded-lg border px-2.5 py-1 text-xs font-black cursor-pointer ${
            state.speed2x
              ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
          }`}
          title="연출 배속 전환"
        >
          {state.speed2x ? '2x' : '1x'}
        </button>

        <button
          type="button"
          onClick={onToggleBgm}
          className={`rounded-lg border p-1.5 cursor-pointer ${
            bgmEnabled && !muted
              ? 'border-slate-700 bg-slate-900 text-violet-300'
              : 'border-slate-800 bg-slate-950 text-slate-600'
          }`}
          title={bgmEnabled ? 'BGM 끄기' : 'BGM 켜기'}
        >
          <Music className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
          title={muted ? '음소거 해제' : '음소거'}
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-rose-400" />
          ) : (
            <Volume2 className="h-4 w-4 text-cyan-300" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCodex}
          className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 hover:border-cyan-400/50 px-2.5 py-1 text-xs font-bold text-slate-100 cursor-pointer"
          title="유물·보스·전적 도감"
        >
          <Library className="h-4 w-4 text-cyan-300" />
          <span className="hidden sm:inline">도감</span>
        </button>

        <button
          type="button"
          onClick={onOpenYakuGuide}
          className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 hover:border-violet-400/50 px-2.5 py-1 text-xs font-bold text-slate-100 cursor-pointer"
        >
          <BookOpen className="h-4 w-4 text-violet-300" />
          <span>족보</span>
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
          title="캐릭터 선택으로"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
