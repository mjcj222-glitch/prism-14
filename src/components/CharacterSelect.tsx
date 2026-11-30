import { useState } from 'react';
import {
  CHARACTERS,
  META_BLESSINGS,
  getAscensionDef,
  getCharacterDef,
  getRelicDef,
} from '../engine/dataLoader';
import { getBlessingLevel, getCharacterUnlockProgress } from '../engine/metaProgress';
import type { CharacterId, GameState, MetaProgress } from '../engine/types';
import { CharacterPortrait } from './CharacterPortrait';

interface CharacterSelectProps {
  readonly meta: MetaProgress;
  readonly ascensionLevel: number;
  readonly savedRun: GameState | null;
  readonly largeText: boolean;
  readonly onToggleLargeText: () => void;
  readonly onResumeRun: () => void;
  readonly onChangeAscension: (level: number) => void;
  readonly onOpenMetaShop: () => void;
  readonly onOpenCodex: () => void;
  readonly onStartRun: (characterId: CharacterId, runTutorial: boolean) => void;
  readonly onStartTutorial: () => void;
  readonly onOpenYakuGuide: () => void;
}

const COMPACT_SPECS: Record<
  CharacterId,
  {
    readonly passiveChip: string;
    readonly skillFlow: string;
    readonly relicChip: string;
  }
> = {
  luna: {
    passiveChip: '리치 1턴 공탁 · 뒷도라 3장',
    skillFlow: '[숨겨진 3줄] ➜ [앞줄로 즉시 소환]',
    relicChip: '멘젠 쯔모 기초칩 +300',
  },
  kohaku: {
    passiveChip: '울기마다 +350칩 · 쿠이사다리 면제',
    skillFlow: '[궤도 아무 패] ➜ [0턴 강제 획득]',
    relicChip: '유실 궤도 슬롯 3→4칸',
  },
  miro: {
    passiveChip: '마력 5/5 · 보유 도라 종당 ×1.15',
    skillFlow: '[손패 아무 패] ➜ [✨현재 도라로 변성]',
    relicChip: '숫자 변형 시 50% 마력 환급',
  },
  noa: {
    passiveChip: '성물 묶음당 +450칩 · 역만 ×1.25',
    skillFlow: '[손패 아무 패] ➜ [✨최적 성물 각인]',
    relicChip: '마력 4/4 · 성물 화료 +600칩',
  },
};

export function CharacterSelect({
  meta,
  ascensionLevel,
  savedRun,
  largeText,
  onToggleLargeText,
  onResumeRun,
  onChangeAscension,
  onOpenMetaShop,
  onOpenCodex,
  onStartRun,
  onStartTutorial,
  onOpenYakuGuide,
}: CharacterSelectProps) {
  const [selectedId, setSelectedId] = useState<CharacterId>('luna');
  const [previewAwaken, setPreviewAwaken] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const exprCycle = ['sd', 'excited', 'think', 'victory'] as const;
  const currentHeroSlot = previewAwaken
    ? 'awaken'
    : exprCycle[tapCount % exprCycle.length];

  const selectedChar = CHARACTERS.find((c) => c.id === selectedId) ?? CHARACTERS[0];
  const selectedProg = getCharacterUnlockProgress(selectedId, meta);
  const selectedUnlocked = selectedProg.unlocked;
  const startRelic = getRelicDef(selectedChar.startingRelicId);
  const compact = COMPACT_SPECS[selectedId];
  const ascDef = getAscensionDef(ascensionLevel);

  const hasAffordableBlessing = META_BLESSINGS.some((b) => {
    const lv = getBlessingLevel(meta, b.id);
    return lv < b.maxLevel && meta.oracleShards >= (b.costs[lv] ?? 9999);
  });

  const handleSelectChar = (id: CharacterId) => {
    setSelectedId(id);
    setPreviewAwaken(false);
    setTapCount((c) => c + 1);
  };

  return (
    <div className="obsidian-bg flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4 gap-3">
      {/* Minimal Clean Top Bar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-black tracking-wider text-white">
            PRISM <span className="text-cyan-300">14</span>
          </h1>
          <span className="h-4 w-px bg-slate-700" />
          <span className="text-sm font-semibold text-slate-300">운명의 공명</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLargeText}
            className={`rounded-xl border px-3 py-1.5 text-sm font-black cursor-pointer transition-colors ${
              largeText
                ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                : 'border-slate-700 bg-slate-900/80 hover:border-slate-500 text-slate-200'
            }`}
            title="큰 글씨 모드 전환"
          >
            {largeText ? '가+ 큰글씨' : '가 보통'}
          </button>
          <button
            type="button"
            onClick={onOpenMetaShop}
            className={`rounded-xl border px-3.5 py-1.5 text-sm font-bold cursor-pointer transition-colors ${
              hasAffordableBlessing
                ? 'border-amber-300/80 bg-amber-400/20 text-amber-100'
                : 'border-slate-700 bg-slate-900/80 hover:border-amber-400/50 text-amber-200'
            }`}
          >
            ✨ 축복 ({meta.oracleShards})
          </button>
          <button
            type="button"
            onClick={onOpenCodex}
            className="rounded-xl border border-slate-700 bg-slate-900/80 hover:border-cyan-400/50 px-3.5 py-1.5 text-sm font-bold text-slate-100 cursor-pointer"
          >
            📚 도감
          </button>
          <button
            type="button"
            onClick={onOpenYakuGuide}
            className="rounded-xl border border-slate-700 bg-slate-900/80 hover:border-violet-400/50 px-3.5 py-1.5 text-sm font-bold text-slate-100 cursor-pointer"
          >
            📖 족보
          </button>
          <button
            type="button"
            onClick={onStartTutorial}
            className="rounded-xl border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 px-3.5 py-1.5 text-sm font-bold text-cyan-200 cursor-pointer"
          >
            🌠 튜토리얼
          </button>
        </div>
      </header>

      {/* Main Hero Showcase Split (Left: Live Character Stage / Right: Clean Roster Grid) */}
      <main className="grid flex-1 min-h-0 grid-cols-12 gap-4">
        {/* Left 7 Cols: Live Breathing Heroine Stage */}
        <section
          className="glass-panel relative col-span-7 flex flex-col justify-between overflow-hidden rounded-2xl p-5"
          style={{ borderColor: `${selectedChar.themePrimary}44` }}
        >
          {/* Ambient awakening backdrop */}
          <div className="pointer-events-none absolute inset-0 opacity-20">
            <CharacterPortrait
              characterId={selectedChar.id}
              slot="awaken"
              locked={!selectedUnlocked}
              className="h-full w-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080b14] via-[#080b14]/65 to-[#080b14]/35" />
          </div>

          {/* Top Row: Name + Gap-Moe Toggle */}
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-3 py-0.5 text-xs font-black"
                  style={{
                    backgroundColor: `${selectedChar.themePrimary}28`,
                    color: selectedChar.themePrimary,
                    border: `1px solid ${selectedChar.themePrimary}55`,
                  }}
                >
                  {selectedChar.archetype}
                </span>
                {!selectedUnlocked && (
                  <span className="rounded-full bg-rose-500/20 border border-rose-400/50 px-2.5 py-0.5 text-xs font-bold text-rose-200">
                    🔒 잠김
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-4xl font-black text-white">
                {selectedChar.icon} {selectedChar.name}{' '}
                <span className="font-display text-base font-semibold text-slate-400">
                  {selectedChar.englishName}
                </span>
              </h2>
              <p className="text-sm font-semibold text-slate-200">{selectedChar.title}</p>
            </div>

            {selectedUnlocked && (
              <div className="flex rounded-xl border border-slate-700/80 bg-slate-950/75 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewAwaken(false)}
                  className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors ${
                    !previewAwaken ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  평소 모습
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewAwaken(true)}
                  className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors ${
                    previewAwaken ? 'bg-amber-400/25 text-amber-200' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ✨ 각성 컷
                </button>
              </div>
            )}
          </div>

          {/* Center: Big Animated Cel-Anime Portrait */}
          <div className="relative z-10 my-auto flex flex-col items-center justify-center py-1">
            <CharacterPortrait
              characterId={selectedChar.id}
              slot={selectedUnlocked ? currentHeroSlot : 'sd'}
              locked={!selectedUnlocked}
              mood={previewAwaken || currentHeroSlot === 'excited' ? 'tenpai' : currentHeroSlot === 'think' ? 'thinking' : 'hero'}
              reactionKey={tapCount}
              onClick={() => setTapCount((c) => c + 1)}
              className={
                previewAwaken
                  ? 'h-60 w-[430px] rounded-2xl border border-amber-300/60 shadow-2xl'
                  : 'h-60 w-60 rounded-3xl border border-slate-600/50 shadow-2xl'
              }
            />
          </div>

          {/* Bottom: Readable 3-Tag Kit Strip */}
          <div className="relative z-10 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2.5">
              <div className="text-xs font-bold text-slate-400">패시브</div>
              <div className="mt-0.5 text-[13px] font-bold text-cyan-200 leading-snug">{compact.passiveChip}</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2.5">
              <div className="text-xs font-bold text-slate-400">
                {selectedChar.activeSkill.icon} {selectedChar.activeSkill.name} ⚡{selectedChar.activeSkill.cost}
              </div>
              <div className="mt-0.5 text-[13px] font-bold text-amber-200 leading-snug">{compact.skillFlow}</div>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2.5">
              <div className="text-xs font-bold text-slate-400">
                {startRelic?.icon} {startRelic?.name}
              </div>
              <div className="mt-0.5 text-[13px] font-bold text-emerald-200 leading-snug">{compact.relicChip}</div>
            </div>
          </div>
        </section>

        {/* Right 5 Cols: Clean 2x2 Portrait Roster Grid */}
        <section className="col-span-5 grid grid-cols-2 gap-3">
          {CHARACTERS.map((char) => {
            const prog = getCharacterUnlockProgress(char.id, meta);
            const isSelected = selectedId === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => handleSelectChar(char.id)}
                className={`glass-panel group relative flex flex-col justify-between overflow-hidden rounded-2xl p-3 text-left transition-all cursor-pointer ${
                  isSelected ? 'ring-2' : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  borderColor: isSelected ? char.themePrimary : undefined,
                  boxShadow: isSelected ? `0 0 22px ${char.themePrimary}33` : undefined,
                }}
              >
                <div className="relative h-36 w-full overflow-hidden rounded-xl border border-slate-800">
                  <CharacterPortrait
                    characterId={char.id}
                    slot="sd"
                    locked={!prog.unlocked}
                    mood={isSelected ? 'idle' : 'none'}
                    className="h-full w-full"
                  />
                  {!prog.unlocked && (
                    <span className="absolute top-2 right-2 rounded-full bg-slate-950/85 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      🔒
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-black text-white">
                      {char.icon} {char.name}
                    </span>
                    <span
                      className="text-xs font-bold"
                      style={{ color: char.themePrimary }}
                    >
                      {char.archetype.split('/')[0].trim()}
                    </span>
                  </div>
                  {!prog.unlocked && (
                    <div className="mt-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-rose-400"
                          style={{ width: `${Math.round((prog.current / prog.target) * 100)}%` }}
                        />
                      </div>
                      <div className="mt-0.5 text-xs text-rose-300 truncate">{prog.text}</div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </section>
      </main>

      {/* Clean Compact Launch Footer */}
      <footer className="glass-panel flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-1.5">
            <span className="text-xs font-bold text-slate-200">🔥 마도 계위</span>
            <button
              type="button"
              disabled={ascensionLevel <= 0}
              onClick={() => onChangeAscension(ascensionLevel - 1)}
              className="h-6 w-6 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-sm font-black text-white cursor-pointer"
            >
              -
            </button>
            <span
              title={
                meta.maxAscensionUnlocked === 0
                  ? 'Act 3 클리어 시 승천 1~10 개방'
                  : ascDef.summary
              }
              className="min-w-[44px] text-center font-display text-sm font-black text-amber-300"
            >
              Lv.{ascensionLevel}
            </span>
            <button
              type="button"
              disabled={ascensionLevel >= meta.maxAscensionUnlocked}
              onClick={() => onChangeAscension(ascensionLevel + 1)}
              className="h-6 w-6 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-sm font-black text-white cursor-pointer"
            >
              +
            </button>
          </div>
          <span className="hidden sm:inline text-sm text-slate-300">{ascDef.summary}</span>
        </div>

        <div className="flex items-center gap-2">
          {savedRun && (
            <button
              type="button"
              onClick={onResumeRun}
              className="rounded-xl border border-emerald-400/65 bg-emerald-500/20 hover:bg-emerald-500/35 px-4 py-2 text-sm font-black text-emerald-100 cursor-pointer transition-all"
            >
              ▶ 이어하기 ({getCharacterDef(savedRun.characterId).icon} Act {savedRun.act} · 🪙
              {savedRun.gold}G)
            </button>
          )}
          {selectedUnlocked && !meta.tutorialCompleted && selectedId === 'luna' && (
            <button
              type="button"
              onClick={() => onStartRun(selectedId, false)}
              className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-bold text-slate-200 cursor-pointer"
            >
              바로 시작
            </button>
          )}
          <button
            type="button"
            disabled={!selectedUnlocked}
            onClick={() => onStartRun(selectedId, !meta.tutorialCompleted && selectedId === 'luna')}
            className={`rounded-xl px-7 py-2 text-base font-black transition-all ${
              selectedUnlocked
                ? 'bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 hover:brightness-110 cursor-pointer'
                : 'bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            {selectedUnlocked
              ? !meta.tutorialCompleted && selectedId === 'luna'
                ? '🌠 튜토리얼 후 출격 →'
                : '⚔️ 마법 탑 출격 →'
              : `🔒 ${selectedProg.text}`}
          </button>
        </div>
      </footer>
    </div>
  );
}
