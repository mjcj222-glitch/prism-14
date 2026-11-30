import { useState } from 'react';
import { CHARACTERS, HIDDEN_CHARACTER_TEASER, getRelicDef } from '../engine/dataLoader';
import { getCharacterUnlockProgress } from '../engine/metaProgress';
import type { CharacterId, MetaProgress } from '../engine/types';
import { CharacterPortrait } from './CharacterPortrait';

interface CharacterSelectProps {
  readonly meta: MetaProgress;
  readonly onStartRun: (characterId: CharacterId, runTutorial: boolean) => void;
  readonly onStartTutorial: () => void;
  readonly onOpenYakuGuide: () => void;
}

export function CharacterSelect({
  meta,
  onStartRun,
  onStartTutorial,
  onOpenYakuGuide,
}: CharacterSelectProps) {
  const [selectedId, setSelectedId] = useState<CharacterId>('luna');
  const selectedChar = CHARACTERS.find((c) => c.id === selectedId) ?? CHARACTERS[0];
  const selectedUnlocked = meta.unlockedCharacters.includes(selectedId);

  return (
    <div className="obsidian-bg flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4">
      {/* Hero Header */}
      <header className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-0.5 font-display text-[10px] font-bold tracking-[0.2em] text-cyan-300">
              NEON ORACLE ROGUELIKE · v2.1
            </span>
            <span className="text-xs font-bold text-amber-300">
              ✨ 오라클 파편: {meta.oracleShards}
            </span>
          </div>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-cyan-300 via-white to-rose-400 bg-clip-text text-transparent">
            PRISM 14 : 운명의 공명
          </h1>
          <p className="text-xs md:text-sm text-slate-300">
            네온 프리즘 타일 · 유실 궤도 0턴 울기 · 진짜 리치 · 귀여운 주인공 3인의 반전 각성 컷씬!
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenYakuGuide}
            className="rounded-xl border border-violet-400/45 bg-violet-500/15 hover:bg-violet-500/25 px-3.5 py-2 text-xs font-bold text-violet-200 cursor-pointer"
          >
            📖 20종 역 족보 보기
          </button>
          <button
            type="button"
            onClick={onStartTutorial}
            className="rounded-xl border border-amber-400/60 bg-amber-400/15 hover:bg-amber-400/25 px-4 py-2 text-xs font-black text-amber-200 cursor-pointer"
          >
            🌠 10초 컷 튜토리얼
          </button>
        </div>
      </header>

      {/* 3 Protagonists + 4th Hidden Slot Grid */}
      <main className="my-auto grid grid-cols-4 gap-3.5 py-3">
        {CHARACTERS.map((char) => {
          const prog = getCharacterUnlockProgress(char.id, meta);
          const isSelected = selectedId === char.id;
          const startRelic = getRelicDef(char.startingRelicId);

          return (
            <button
              key={char.id}
              type="button"
              onClick={() => setSelectedId(char.id)}
              className={`glass-panel group relative flex flex-col justify-between rounded-2xl p-3.5 text-left transition-all cursor-pointer ${
                isSelected ? 'scale-[1.015] ring-2' : 'opacity-85 hover:opacity-100'
              }`}
              style={{
                borderColor: isSelected ? char.themePrimary : undefined,
                boxShadow: isSelected ? `0 0 28px ${char.themePrimary}44` : undefined,
              }}
            >
              <div>
                {/* Portrait */}
                <div className="relative mb-2.5 h-36 w-full overflow-hidden rounded-xl border border-slate-700/70">
                  <CharacterPortrait
                    characterId={char.id}
                    slot="sd"
                    locked={!prog.unlocked}
                    className="h-full w-full"
                  />
                  <span
                    className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-black"
                    style={{
                      backgroundColor: prog.unlocked ? `${char.themePrimary}dd` : '#1e293b',
                      color: prog.unlocked ? '#070912' : '#94a3b8',
                    }}
                  >
                    {prog.unlocked ? `🔓 ${char.archetype}` : '🔒 잠김'}
                  </span>
                </div>

                {/* Title */}
                <div className="flex items-center gap-1.5">
                  <span className="text-lg">{char.icon}</span>
                  <h2 className="text-lg font-black text-white">
                    {char.name}{' '}
                    <span className="font-display text-xs font-semibold text-slate-400">
                      {char.englishName}
                    </span>
                  </h2>
                </div>
                <p className="text-[11px] font-semibold" style={{ color: char.themeSecondary }}>
                  {char.title}
                </p>

                {/* Abilities */}
                <div className="mt-2 space-y-1.5 text-[11px] leading-snug text-slate-300">
                  <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800">
                    <span className="font-bold text-cyan-300">패시브 [{char.passive.name}]</span>
                    <p className="mt-0.5 text-[10px] text-slate-300">{char.passive.description}</p>
                  </div>
                  <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800">
                    <span className="font-bold text-amber-300">
                      전용 스킬 [{char.activeSkill.icon} {char.activeSkill.name} ⚡{char.activeSkill.cost}]
                    </span>
                    <p className="mt-0.5 text-[10px] text-slate-300">
                      {char.activeSkill.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer: Starting Relic or Unlock Progress */}
              <div className="mt-2.5 pt-2 border-t border-slate-800">
                {prog.unlocked ? (
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                    <span>{startRelic?.icon}</span>
                    <span className="font-bold text-amber-200">{startRelic?.name}:</span>
                    <span className="truncate">{startRelic?.description}</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-rose-300">{prog.text}</div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full bg-gradient-to-r from-rose-400 to-amber-300"
                        style={{ width: `${Math.round((prog.current / prog.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </button>
          );
        })}

        {/* 4th Hidden Teaser Slot */}
        <div className="glass-panel flex flex-col items-center justify-center rounded-2xl border-dashed border-slate-700/80 p-5 text-center opacity-75">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-dashed border-violet-500/40 bg-slate-950/80 font-display text-3xl font-black text-violet-400/60">
            ???
          </div>
          <h3 className="mt-4 font-display text-lg font-black text-slate-300">
            {HIDDEN_CHARACTER_TEASER.name}
          </h3>
          <p className="mt-1 text-xs font-semibold text-violet-300">
            {HIDDEN_CHARACTER_TEASER.title}
          </p>
          <p className="mt-3 rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-400">
            {HIDDEN_CHARACTER_TEASER.unlockHint}
          </p>
        </div>
      </main>

      {/* Bottom Launch Action Bar */}
      <footer className="glass-panel flex items-center justify-between rounded-2xl px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{selectedChar.icon}</span>
          <div>
            <div className="text-sm font-black text-white">
              선택된 대국자: {selectedChar.name} ({selectedChar.archetype})
            </div>
            <div className="text-xs text-slate-400">
              {selectedUnlocked
                ? 'Act 1~3 마법 탑(21층 · 보스 6종)을 정복하고 운명의 공명을 완성하세요!'
                : `해금 조건: ${selectedChar.unlockCondition.label}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!selectedUnlocked}
            onClick={() => onStartRun(selectedId, !meta.tutorialCompleted && selectedId === 'luna')}
            className={`rounded-xl px-7 py-2.5 text-sm font-black transition-all ${
              selectedUnlocked
                ? 'bg-gradient-to-r from-cyan-400 via-violet-400 to-rose-400 text-slate-950 shadow-[0_0_24px_rgba(0,210,255,0.5)] hover:scale-105 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {selectedUnlocked
              ? !meta.tutorialCompleted && selectedId === 'luna'
                ? '🌠 튜토리얼 후 출격하기 →'
                : '⚔️ 마법 탑 출격하기 →'
              : '🔒 조건 달성 시 해금'}
          </button>
          {selectedUnlocked && !meta.tutorialCompleted && selectedId === 'luna' && (
            <button
              type="button"
              onClick={() => onStartRun(selectedId, false)}
              className="rounded-xl border border-slate-600 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 cursor-pointer"
            >
              바로 본 게임 시작
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
