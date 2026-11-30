import { getBossDef, getCharacterDef } from '../engine/dataLoader';
import type { ActiveSkillMode, CharacterId, RoundState } from '../engine/types';
import { CharacterPortrait } from './CharacterPortrait';

interface LeftSidebarProps {
  readonly characterId: CharacterId;
  readonly round: RoundState;
  readonly isTenpai: boolean;
  readonly hasShiftUpgrade: boolean;
  readonly onUseReroll: () => void;
  readonly onUseAddDora: () => void;
  readonly onToggleSkillMode: (mode: ActiveSkillMode) => void;
}

export function LeftSidebar({
  characterId,
  round,
  isTenpai,
  hasShiftUpgrade,
  onUseReroll,
  onUseAddDora,
  onToggleSkillMode,
}: LeftSidebarProps) {
  const charDef = getCharacterDef(characterId);
  const boss = getBossDef(round.bossId);
  const mood = isTenpai ? 'tenpai' : round.phase === 'discard' ? 'thinking' : 'idle';
  const speechLine = isTenpai
    ? charDef.lines.tenpai
    : round.phase === 'discard'
      ? charDef.lines.thinking
      : charDef.lines.idle;

  const progressPct = Math.min(100, Math.round((round.roundScore / round.targetScore) * 100));
  const skillsLocked = round.isRiichi || round.phase === 'win_anim' || round.phase === 'game_over';
  const sigSkill = charDef.activeSkill;

  const sigMode: ActiveSkillMode =
    sigSkill.id === 'starlight_peek'
      ? 'starlight_peek'
      : sigSkill.id === 'foxfire_snatch'
        ? 'foxfire_snatch'
        : 'fate_transmute';

  const canUseSig =
    !skillsLocked &&
    round.mana >= sigSkill.cost &&
    (sigSkill.id !== 'foxfire_snatch' || round.phase === 'draw');

  return (
    <aside className="glass-panel flex w-[228px] shrink-0 flex-col justify-between gap-2.5 rounded-xl p-2.5 overflow-hidden">
      {/* Protagonist SD Card */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <CharacterPortrait
            characterId={characterId}
            slot="sd"
            mood={mood}
            className="h-16 w-16 shrink-0 rounded-xl border border-slate-600/70"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="text-sm">{charDef.icon}</span>
              <span className="font-bold text-sm text-white truncate">{charDef.name}</span>
              {isTenpai && (
                <span className="rounded bg-emerald-500/25 px-1 text-[9px] font-black text-emerald-300 animate-pulse">
                  텐파이!
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300 line-clamp-2">
              “{speechLine}”
            </p>
          </div>
        </div>

        {/* Quota Progress + Turns */}
        <div className="rounded-lg bg-slate-950/75 border border-slate-800 p-2 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">🎯 목표 점수</span>
            <span className="font-display text-xs font-black text-amber-300">
              {round.roundScore.toLocaleString()} / {round.targetScore.toLocaleString()}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs pt-0.5">
            <span className="text-slate-400">⏳ 남은 턴</span>
            <span
              className={`font-display text-sm font-black ${
                round.turnsLeft <= 3 ? 'text-rose-400 animate-pulse' : 'text-cyan-300'
              }`}
            >
              {round.turnsLeft} / {round.maxTurns}
            </span>
          </div>
        </div>

        {/* Passive reminder (compact, visible when no boss banner or plenty height) */}
        {!boss && (
          <div className="hidden xl:block rounded-lg bg-slate-950/60 border border-slate-800/80 px-2 py-1.5 text-[10px]">
            <div className="font-bold text-cyan-300">✦ 패시브 [{charDef.passive.name}]</div>
            <p className="mt-0.5 leading-snug text-slate-400">{charDef.passive.description}</p>
          </div>
        )}

        {/* Boss Gimmick Panel */}
        {boss && (
          <div
            className="rounded-lg border p-2 text-[11px]"
            style={{
              borderColor: `${boss.themeColor}66`,
              background: `linear-gradient(135deg, ${boss.themeColor}1c, rgba(15,23,42,0.85))`,
            }}
          >
            <div className="flex items-center justify-between font-bold text-white">
              <span>
                {boss.icon} {boss.name}
              </span>
              <span className="text-[10px] opacity-80">BOSS</span>
            </div>
            <p className="mt-0.5 text-[10px] leading-tight text-slate-200">{boss.summary}</p>
            {boss.id === 'B3B' && (
              <div className="mt-1.5">
                <div className="flex justify-between text-[10px] font-bold text-rose-300">
                  <span>보스 텐파이 게이지</span>
                  <span>{round.bossGauge}/6</span>
                </div>
                <div className="mt-0.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-rose-500 transition-all"
                    style={{ width: `${(round.bossGauge / 6) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tactical Skills */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 px-0.5">
          <span>🧩 전술 스킬</span>
          {round.isRiichi ? (
            <span className="text-rose-400">🔒 리치 봉인</span>
          ) : (
            <span className="text-amber-300">⚡ {round.mana}/{round.maxMana}</span>
          )}
        </div>

        {/* Signature Skill */}
        <button
          type="button"
          disabled={!canUseSig}
          onClick={() =>
            onToggleSkillMode(round.activeSkillMode === sigMode ? null : sigMode)
          }
          title={sigSkill.description}
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-bold transition-all ${
            round.activeSkillMode === sigMode
              ? 'border-amber-300 bg-amber-400/25 text-amber-100 ring-1 ring-amber-300'
              : canUseSig
                ? 'border-cyan-400/45 bg-cyan-500/12 hover:bg-cyan-500/25 text-cyan-100 cursor-pointer'
                : 'border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
          }`}
        >
          <span className="truncate">
            {sigSkill.icon} {sigSkill.name}
          </span>
          <span className="shrink-0 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-amber-300">
            ⚡{sigSkill.cost}
          </span>
        </button>

        {/* Common Skill 1: Reroll Rails */}
        <button
          type="button"
          disabled={skillsLocked || round.mana < 1 || round.phase !== 'draw'}
          onClick={onUseReroll}
          title="4열 패산 앞줄 4장을 새 패로 교체 (동결 해동)"
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
            !skillsLocked && round.mana >= 1 && round.phase === 'draw'
              ? 'border-slate-700 bg-slate-900/85 hover:border-cyan-400/60 hover:bg-slate-800 text-slate-200 cursor-pointer'
              : 'border-slate-800/70 bg-slate-950/50 text-slate-600 cursor-not-allowed'
          }`}
        >
          <span>🔄 패산 리롤</span>
          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-amber-300">
            ⚡1
          </span>
        </button>

        {/* Common Skill 2: Shift Number ±1 */}
        <button
          type="button"
          disabled={skillsLocked || round.mana < 1}
          onClick={() =>
            onToggleSkillMode(round.activeSkillMode === 'shift_number' ? null : 'shift_number')
          }
          title="손패 숫자 패 1장을 ±1(또는 ±2) 변조"
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
            round.activeSkillMode === 'shift_number'
              ? 'border-emerald-300 bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300'
              : !skillsLocked && round.mana >= 1
                ? 'border-slate-700 bg-slate-900/85 hover:border-emerald-400/60 hover:bg-slate-800 text-slate-200 cursor-pointer'
                : 'border-slate-800/70 bg-slate-950/50 text-slate-600 cursor-not-allowed'
          }`}
        >
          <span>✨ 숫자 ±{hasShiftUpgrade ? 2 : 1}</span>
          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-amber-300">
            ⚡1
          </span>
        </button>

        {/* Common Skill 3: Add Dora */}
        <button
          type="button"
          disabled={skillsLocked || round.mana < 1}
          onClick={onUseAddDora}
          title="이번 라운드 행운 패(도라) 1종 추가 소환"
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-all ${
            !skillsLocked && round.mana >= 1
              ? 'border-slate-700 bg-slate-900/85 hover:border-amber-400/60 hover:bg-slate-800 text-slate-200 cursor-pointer'
              : 'border-slate-800/70 bg-slate-950/50 text-slate-600 cursor-not-allowed'
          }`}
        >
          <span>🌟 도라 추가</span>
          <span className="rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] text-amber-300">
            ⚡1
          </span>
        </button>
      </div>
    </aside>
  );
}
