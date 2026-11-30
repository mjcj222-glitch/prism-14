import { getCharacterDef, getRelicDef } from '../engine/dataLoader';
import type { CharacterId, GameState } from '../engine/types';
import { CharacterPortrait } from './CharacterPortrait';

export function EliteRelicModal({
  choices,
  onPick,
}: {
  readonly choices: readonly string[];
  readonly onPick: (relicId: string | null) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="glass-panel max-w-3xl w-full rounded-2xl border border-amber-400/60 p-6 text-center shadow-2xl">
        <div className="font-display text-xs font-black tracking-widest text-amber-300">
          ELITE VICTORY REWARD
        </div>
        <h2 className="mt-1 text-2xl font-black text-white">🔥 엘리트 격파! 유물 1개를 선택하세요</h2>
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5 text-left">
          {choices.map((rid) => {
            const relic = getRelicDef(rid);
            if (!relic) return null;
            return (
              <button
                key={rid}
                type="button"
                onClick={() => onPick(rid)}
                className="flex flex-col justify-between rounded-2xl border border-slate-700 bg-slate-900/90 hover:border-amber-400 hover:scale-[1.03] p-4 transition-all cursor-pointer"
              >
                <div>
                  <div className="text-3xl">{relic.icon}</div>
                  <div className="mt-2 text-lg font-black text-white">{relic.name}</div>
                  <div className="text-xs font-bold text-cyan-300">{relic.metaTag}</div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">{relic.description}</p>
                </div>
                <div className="mt-4 rounded-lg bg-amber-400 py-2 text-center text-sm font-black text-slate-950">
                  이 유물 장착
                </div>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onPick(null)}
          className="mt-4 text-xs text-slate-400 hover:text-white cursor-pointer"
        >
          건너뛰기
        </button>
      </div>
    </div>
  );
}

export function GameOverModal({
  state,
  onRestart,
}: {
  readonly state: GameState;
  readonly onRestart: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
      <div className="glass-panel max-w-md w-full rounded-2xl border border-rose-500/60 p-7 text-center shadow-2xl">
        <div className="text-5xl mb-2">💔</div>
        <h2 className="font-display text-2xl font-black text-rose-400">RESONANCE BROKEN</h2>
        <p className="mt-2 text-sm text-slate-300">
          Act {state.act} 라운드에서 제한 턴이 모두 소진되었습니다.
        </p>
        <div className="mt-4 rounded-xl bg-slate-900/85 border border-slate-800 p-3 text-xs text-amber-300 font-bold">
          ✨ 오라클 파편 +{state.act * 15} 획득! (누적 {state.meta.oracleShards})
        </div>
        <button
          type="button"
          onClick={onRestart}
          className="mt-5 w-full rounded-xl bg-gradient-to-r from-cyan-400 to-rose-400 py-3 text-sm font-black text-slate-950 hover:scale-105 transition-transform cursor-pointer"
        >
          캐릭터 선택으로 돌아가기
        </button>
      </div>
    </div>
  );
}

export function VictoryScreen({
  state,
  onReturnTitle,
}: {
  readonly state: GameState;
  readonly onReturnTitle: () => void;
}) {
  const charDef = getCharacterDef(state.characterId);
  return (
    <div className="obsidian-bg flex h-full w-full items-center justify-center p-6">
      <div className="glass-panel max-w-2xl w-full rounded-3xl border-2 border-amber-300/70 p-8 text-center shadow-2xl">
        <CharacterPortrait
          characterId={state.characterId}
          slot="victory"
          className="mx-auto h-40 w-40 rounded-2xl border-2 border-amber-300 shadow-[0_0_32px_rgba(245,198,92,0.5)]"
        />
        <div className="mt-4 font-display text-xs font-black tracking-[0.3em] text-amber-300">
          PRISM 14 · GRAND VICTORY
        </div>
        <h1 className="mt-1 font-display text-4xl font-black bg-gradient-to-r from-cyan-300 via-amber-200 to-rose-300 bg-clip-text text-transparent">
          운명의 공명 완전 정복!!
        </h1>
        <p className="mt-2 text-sm font-bold text-cyan-200">
          {charDef.name}: “{charDef.lines.victory}”
        </p>
        <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-slate-400">클리어 캐릭터</div>
            <div className="mt-1 text-base font-black text-white">
              {charDef.icon} {charDef.name}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-slate-400">보유 유물</div>
            <div className="mt-1 text-base font-black text-amber-300">
              {state.relicIds.length}개
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3">
            <div className="text-slate-400">오라클 파편</div>
            <div className="mt-1 text-base font-black text-cyan-300">
              {state.meta.oracleShards}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onReturnTitle}
          className="mt-6 rounded-xl bg-gradient-to-r from-amber-300 via-cyan-300 to-violet-400 px-8 py-3 text-sm font-black text-slate-950 hover:scale-105 transition-transform cursor-pointer"
        >
          타이틀로 돌아가기
        </button>
      </div>
    </div>
  );
}

export function CharacterUnlockToast({
  unlockedIds,
  onDismiss,
}: {
  readonly unlockedIds: readonly CharacterId[];
  readonly onDismiss: () => void;
}) {
  if (unlockedIds.length === 0) return null;
  const charDef = getCharacterDef(unlockedIds[0]);
  return (
    <div
      onClick={onDismiss}
      className="fixed bottom-5 right-5 z-50 animate-punch flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-slate-950/95 px-4 py-3 shadow-[0_0_32px_rgba(245,198,92,0.55)] cursor-pointer"
    >
      <CharacterPortrait
        characterId={charDef.id}
        slot="sd"
        className="h-14 w-14 rounded-xl border border-amber-300/80"
      />
      <div>
        <div className="font-display text-[10px] font-black tracking-widest text-amber-300">
          NEW CHARACTER UNLOCKED!!
        </div>
        <div className="text-sm font-black text-white">
          {charDef.icon} {charDef.name} ({charDef.archetype}) 해금!
        </div>
        <div className="text-[11px] text-slate-300">다음 런부터 선택할 수 있습니다 (클릭해 닫기)</div>
      </div>
    </div>
  );
}
