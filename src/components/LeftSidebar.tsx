import { useEffect, useState } from 'react';
import { getBossDef, getCharacterDef } from '../engine/dataLoader';
import type { ActiveSkillMode, CharacterId, DiscardAdvice, RoundState } from '../engine/types';
import { BossPortrait } from './BossPortrait';
import { CharacterPortrait, type PortraitSlot } from './CharacterPortrait';
import { SkillVisualCard, getSkillVisualSpec, type SkillKey } from './SkillTooltip';

interface LeftSidebarProps {
  readonly characterId: CharacterId;
  readonly round: RoundState;
  readonly isTenpai: boolean;
  readonly hasShiftUpgrade: boolean;
  readonly hoveredAdvice?: DiscardAdvice | null;
  readonly onUseReroll: () => void;
  readonly onUseAddDora: () => void;
  readonly onToggleSkillMode: (mode: ActiveSkillMode) => void;
}

const SHORT_REACTIONS: Record<CharacterId, { tenpai: string; worry: string; tap: string }> = {
  luna: { tenpai: '딱 1장…!', worry: '어라, 조심해…!', tap: '별빛이 반짝여 ✨' },
  kohaku: { tenpai: '이제 한 방!', worry: '잠깐, 그건 아까워!', tap: '헤헤, 준비 완료 🦊' },
  miro: { tenpai: '계산 완료.', worry: '오차가 커지는데…', tap: '다음 수를 읽었어 ⚙️' },
  noa: { tenpai: '마지막 한 획…!', worry: '그 기록은 지우면 안 돼…', tap: '은하의 서사는 완벽해 🌌' },
};

export function LeftSidebar({
  characterId,
  round,
  isTenpai,
  hasShiftUpgrade,
  hoveredAdvice = null,
  onUseReroll,
  onUseAddDora,
  onToggleSkillMode,
}: LeftSidebarProps) {
  const [hoveredSkill, setHoveredSkill] = useState<SkillKey | null>(null);
  const [reactionKey, setReactionKey] = useState(0);
  const [tapExprIndex, setTapExprIndex] = useState<number | null>(null);

  const charDef = getCharacterDef(characterId);
  const boss = getBossDef(round.bossId);
  const quotes = SHORT_REACTIONS[characterId];

  useEffect(() => {
    setReactionKey((k) => k + 1);
  }, [round.turnsElapsedInHand, round.callCountInHand, isTenpai, round.isRiichi]);

  // Dynamic live facial expression selection!
  const isWarningHover = hoveredAdvice?.status === 'breaks_set';
  const isTenpaiHover = hoveredAdvice?.status === 'tenpai';
  const isUrgent = round.turnsLeft <= 4;

  let expressionSlot: PortraitSlot = 'sd';
  if (tapExprIndex !== null) {
    const cycle: PortraitSlot[] = ['victory', 'excited', 'think'];
    expressionSlot = cycle[tapExprIndex % cycle.length];
  } else if (isWarningHover) {
    expressionSlot = 'think';
  } else if (isTenpai || isTenpaiHover || round.isRiichi || hoveredSkill !== null) {
    expressionSlot = 'excited';
  } else if (round.phase === 'discard' || isUrgent) {
    expressionSlot = 'think';
  }

  const mood =
    expressionSlot === 'excited' || expressionSlot === 'victory'
      ? 'tenpai'
      : expressionSlot === 'think'
        ? 'thinking'
        : 'idle';

  const activeQuote =
    tapExprIndex !== null
      ? quotes.tap
      : isWarningHover
        ? quotes.worry
        : isTenpai || isTenpaiHover
          ? quotes.tenpai
          : null;

  const handlePet = () => {
    setReactionKey((k) => k + 1);
    setTapExprIndex((prev) => (prev === null ? 0 : prev + 1));
    window.setTimeout(() => setTapExprIndex(null), 2000);
  };

  const progressPct = Math.min(100, Math.round((round.roundScore / round.targetScore) * 100));
  const skillsLocked = round.isRiichi || round.phase === 'win_anim' || round.phase === 'game_over';

  const sigKey: SkillKey = charDef.activeSkill.id;
  const sigSpec = getSkillVisualSpec(sigKey, hasShiftUpgrade);
  const canUseSig =
    !skillsLocked &&
    round.mana >= sigSpec.cost &&
    (sigKey !== 'foxfire_snatch' || round.phase === 'draw');

  const skills: Array<{
    key: SkillKey;
    spec: ReturnType<typeof getSkillVisualSpec>;
    active: boolean;
    enabled: boolean;
    onClick: () => void;
    isSig?: boolean;
  }> = [
    {
      key: sigKey,
      spec: sigSpec,
      active: round.activeSkillMode === sigKey,
      enabled: canUseSig,
      onClick: () => onToggleSkillMode(round.activeSkillMode === sigKey ? null : sigKey),
      isSig: true,
    },
    {
      key: 'reroll_rail',
      spec: getSkillVisualSpec('reroll_rail'),
      active: false,
      enabled: !skillsLocked && round.mana >= 1 && round.phase === 'draw',
      onClick: onUseReroll,
    },
    {
      key: 'shift_number',
      spec: getSkillVisualSpec('shift_number', hasShiftUpgrade),
      active: round.activeSkillMode === 'shift_number',
      enabled: !skillsLocked && round.mana >= 1,
      onClick: () =>
        onToggleSkillMode(round.activeSkillMode === 'shift_number' ? null : 'shift_number'),
    },
    {
      key: 'add_dora',
      spec: getSkillVisualSpec('add_dora'),
      active: false,
      enabled: !skillsLocked && round.mana >= 1,
      onClick: onUseAddDora,
    },
  ];

  return (
    <aside className="glass-panel relative z-30 flex w-[250px] shrink-0 flex-col justify-between gap-2.5 rounded-2xl p-2.5">
      {/* Tall Live Multi-Expression Portrait Stage */}
      <div
        className="relative flex-1 min-h-[195px] w-full overflow-hidden rounded-xl border bg-[#070a14]"
        style={{
          borderColor:
            expressionSlot === 'excited'
              ? charDef.themeSecondary
              : `${charDef.themePrimary}38`,
        }}
      >
        <CharacterPortrait
          characterId={characterId}
          slot={expressionSlot}
          mood={mood}
          reactionKey={reactionKey}
          onClick={handlePet}
          className="h-full w-full"
        />

        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-full bg-slate-950/80 px-3 py-0.5 backdrop-blur-sm">
          <span className="text-sm">{charDef.icon}</span>
          <span className="text-xs font-black text-white">{charDef.name}</span>
        </div>

        {isTenpai ? (
          <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-emerald-400 px-2.5 py-0.5 text-xs font-black text-slate-950">
            텐파이
          </span>
        ) : round.handsWonInRound >= 1 ? (
          <span className="pointer-events-none absolute top-2 right-2 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-xs font-black text-slate-950">
            🔥 {round.handsWonInRound + 1}연속 ×{(1 + Math.min(4, round.handsWonInRound) * 0.2).toFixed(1)}
          </span>
        ) : null}

        {activeQuote && (
          <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 animate-punch rounded-lg bg-slate-950/90 border border-slate-700/70 px-3 py-1.5 text-center text-xs font-bold text-slate-100 backdrop-blur-sm">
            {activeQuote}
          </div>
        )}
      </div>

      {/* Clear Readable Score + Turns */}
      <div className="space-y-1.5 px-0.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-display font-black text-amber-300">
            {round.roundScore.toLocaleString()}
            <span className="text-xs font-semibold text-slate-400">
              /{round.targetScore.toLocaleString()}
            </span>
          </span>
          <span
            className={`font-display text-sm font-black ${
              round.turnsLeft <= 3 ? 'text-rose-400' : 'text-cyan-300'
            }`}
          >
            ⏳{round.turnsLeft}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-300 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {boss && (
          <div
            title={`${boss.name}: ${boss.summary}`}
            className="flex items-center justify-between gap-2 rounded-lg border p-1 pr-2 text-xs font-bold cursor-help"
            style={{
              borderColor: `${boss.themeColor}55`,
              backgroundColor: `${boss.themeColor}14`,
              color: '#f1f5f9',
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <BossPortrait
                boss={boss}
                className="h-7 w-10 shrink-0 rounded border border-slate-700/70"
              />
              <span className="truncate">
                {boss.icon} {boss.name}
              </span>
            </div>
            <span className="shrink-0 text-xs text-slate-200">
              {boss.id === 'B3B' ? `${round.bossGauge}/6` : 'BOSS'}
            </span>
          </div>
        )}
      </div>

      {/* Clean 4-Icon Skill Dock */}
      <div className="space-y-1">
        <div className="flex items-center justify-between px-0.5 text-xs font-bold text-slate-400">
          <span>스킬</span>
          <span className={round.isRiichi ? 'text-rose-400' : 'text-amber-300'}>
            {round.isRiichi ? '🔒 리치' : `⚡${round.mana}/${round.maxMana}`}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {skills.map((s) => (
            <button
              key={s.key}
              type="button"
              disabled={!s.enabled}
              onClick={s.onClick}
              onMouseEnter={() => setHoveredSkill(s.key)}
              onMouseLeave={() => setHoveredSkill(null)}
              className={`relative flex h-13 flex-col items-center justify-center rounded-xl border transition-all ${
                s.active
                  ? 'border-amber-300 bg-amber-400/20 ring-1 ring-amber-300'
                  : s.enabled
                    ? s.isSig
                      ? 'border-cyan-400/45 bg-cyan-500/12 hover:bg-cyan-500/25 cursor-pointer'
                      : 'border-slate-800 bg-slate-900/90 hover:border-slate-600 cursor-pointer'
                    : 'border-slate-800/50 bg-slate-950/40 opacity-35 cursor-not-allowed'
              }`}
            >
              <span className="text-xl leading-none">{s.spec.icon}</span>
              <span className="mt-0.5 text-[11px] font-black text-amber-300">
                ⚡{s.spec.cost}
              </span>
            </button>
          ))}
        </div>
      </div>

      {hoveredSkill && (
        <SkillVisualCard skillKey={hoveredSkill} hasShiftUpgrade={hasShiftUpgrade} />
      )}
    </aside>
  );
}
