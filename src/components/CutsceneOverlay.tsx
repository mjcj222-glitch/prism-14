import { useEffect, useState } from 'react';
import { audioManager } from '../audio/audioManager';
import { getCharacterDef } from '../engine/dataLoader';
import type { CutscenePayload, WinRank } from '../engine/types';
import {
  buildTimelineSchedule,
  getRankIntensity,
  type TimelinePhase,
} from '../vfx/timelineController';
import { vfxEngine } from '../vfx/vfxCanvas';
import { BossIntroCutscene } from './BossIntroCutscene';
import { CharacterPortrait } from './CharacterPortrait';
import { TileView } from './TileView';

interface CutsceneOverlayProps {
  readonly cutscene: CutscenePayload;
  readonly speed2x: boolean;
  readonly onDismiss: () => void;
  readonly onContinueWin: () => void;
}

const RANK_STAMP: Record<WinRank, { label: string; gradient: string }> = {
  normal: { label: 'RESONANCE', gradient: 'from-cyan-300 to-slate-200' },
  mangan: { label: '🔥 MANGAN · 만관!', gradient: 'from-amber-300 via-yellow-200 to-orange-400' },
  haneman: { label: '⚡ HANEMAN · 하네만!!', gradient: 'from-cyan-300 via-violet-300 to-amber-300' },
  baiman: { label: '💥 BAIMAN · 배만!!', gradient: 'from-rose-400 via-amber-300 to-cyan-300' },
  sanbaiman: { label: '👑 SANBAIMAN · 삼배만!!!', gradient: 'from-amber-200 via-rose-400 to-violet-400' },
  yakuman: { label: '🌟 YAKUMAN · 전설 역만!!', gradient: 'from-yellow-200 via-amber-400 to-rose-500' },
};

export function CutsceneOverlay({
  cutscene,
  speed2x,
  onDismiss,
  onContinueWin,
}: CutsceneOverlayProps) {
  const charDef = getCharacterDef(cutscene.characterId);
  const [phase, setPhase] = useState<TimelinePhase>('A_EYE');
  const [visibleYakuCount, setVisibleYakuCount] = useState(0);
  const [displayedScore, setDisplayedScore] = useState(0);
  const [invertFrame, setInvertFrame] = useState(false);
  const [shakeAmp, setShakeAmp] = useState(0);
  const [activeYakuFlashName, setActiveYakuFlashName] = useState<string | null>(null);

  // Rolling score animation
  useEffect(() => {
    const target = cutscene.scoreBreakdown?.finalScore ?? 0;
    if (cutscene.kind !== 'win' || target <= 0 || phase === 'A_EYE') {
      setDisplayedScore(0);
      return undefined;
    }
    if (phase === 'D_FINISH') {
      setDisplayedScore(target);
      return undefined;
    }
    let rafId = 0;
    const startVal = displayedScore;
    const endVal = phase === 'B_COUNTUP' ? Math.round(target * 0.65) : target;
    const startTs = performance.now();
    const duration = speed2x ? 340 : 580;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayedScore(Math.round(startVal + (endVal - startVal) * eased));
      if (t < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [phase, cutscene.kind, cutscene.scoreBreakdown?.finalScore, speed2x]);

  // Eye cut-in (Boss Intro is handled by BossIntroCutscene)
  useEffect(() => {
    if (cutscene.kind === 'eye') {
      audioManager.play(cutscene.title.includes('RIICHI') ? 'riichi' : 'call');
      audioManager.playCharacterSignature(cutscene.characterId);
      vfxEngine.spawnYakuEffect(cutscene.title.includes('RIICHI') ? 'riichi_bolt' : 'center_break');
      const timer = window.setTimeout(onDismiss, speed2x ? 550 : 880);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [cutscene, speed2x, onDismiss]);

  // Full 5-Phase Win Timeline with Per-Yaku VFX + 6-Tier Escalating Han Finale!
  useEffect(() => {
    if (cutscene.kind !== 'win' || !cutscene.scoreBreakdown) return undefined;

    const breakdown = cutscene.scoreBreakdown;
    const hasUra = Boolean(cutscene.uraDoras && cutscene.uraDoras.length > 0);
    const sched = buildTimelineSchedule(hasUra, speed2x);
    const intensity = getRankIntensity(breakdown.rank);
    const timers: number[] = [];

    // Phase A: Call & Eye Cut-in
    setPhase('A_EYE');
    setVisibleYakuCount(0);
    setActiveYakuFlashName(null);
    audioManager.play(cutscene.winType === 'ron' ? 'ron' : 'tsumo');
    vfxEngine.spawnShockwave(charDef.themePrimary, 520);

    // Phase B: Sequential Yaku Pop — EACH Yaku fires its own unique signature Canvas VFX!
    timers.push(
      window.setTimeout(() => {
        setPhase('B_COUNTUP');
        const totalItems = breakdown.yaku.length + (breakdown.doraCount > 0 ? 1 : 0);
        const stepMs = Math.max(
          160,
          Math.floor((sched.phaseBEndMs - sched.phaseAEndMs) / Math.max(1, totalItems)),
        );
        for (let i = 0; i < totalItems; i += 1) {
          timers.push(
            window.setTimeout(() => {
              setVisibleYakuCount(i + 1);
              audioManager.playYakuBell(i);
              const matched = breakdown.yaku[i];
              if (matched) {
                setActiveYakuFlashName(matched.name);
                vfxEngine.spawnYakuEffect(matched.vfxId);
              } else {
                setActiveYakuFlashName('✨ 행운 패 도라');
                vfxEngine.spawnBurst('#f5c65c', 30);
              }
            }, i * stepMs),
          );
        }
      }, sched.phaseAEndMs),
    );

    // Phase B+: Riichi Ura-Dora flip
    if (hasUra) {
      timers.push(
        window.setTimeout(() => {
          setPhase('B_URA');
          setActiveYakuFlashName('⚡ 리치 뒷도라 오픈');
          if (breakdown.uraDoraCount > 0) {
            audioManager.play('ura_hit');
            vfxEngine.spawnYakuEffect('riichi_bolt');
          } else {
            audioManager.playYakuBell(6);
          }
        }, sched.phaseBEndMs),
      );
    }

    // Phase C: 6-Tier Escalating Han Finale (Normal -> Mangan -> Haneman -> Baiman -> Sanbaiman -> Yakuman!)
    timers.push(
      window.setTimeout(() => {
        setPhase('C_AWAKEN');
        setActiveYakuFlashName(null);
        audioManager.duck(1.0);
        audioManager.play('riser');

        if (intensity.impactInvertMs > 0) {
          setInvertFrame(true);
          timers.push(window.setTimeout(() => setInvertFrame(false), intensity.impactInvertMs));
          // Double impact flash for Sanbaiman & Yakuman!
          if (breakdown.rank === 'sanbaiman' || breakdown.rank === 'yakuman') {
            timers.push(
              window.setTimeout(() => {
                setInvertFrame(true);
                timers.push(window.setTimeout(() => setInvertFrame(false), 75));
              }, intensity.impactInvertMs + 95),
            );
          }
        }

        setShakeAmp(intensity.shakePx);
        timers.push(window.setTimeout(() => setShakeAmp(0), 420));

        timers.push(
          window.setTimeout(() => {
            audioManager.playBurst(breakdown.rank);
            audioManager.playCharacterSignature(cutscene.characterId);
            vfxEngine.spawnHanTierFinale(
              breakdown.rank,
              cutscene.characterId,
              charDef.themePrimary,
              charDef.themeSecondary,
            );
          }, 110),
        );
      }, sched.phaseBPlusEndMs),
    );

    // Phase D+: Final Score & Overkill Victory V-Pose
    timers.push(
      window.setTimeout(() => {
        setPhase('D_FINISH');
        if (cutscene.isOverkill) {
          audioManager.play('coin');
          vfxEngine.spawnCoinFountain();
          if (cutscene.bossOverkillVfxId) {
            audioManager.play('shatter');
            vfxEngine.spawnBossOverkill(cutscene.bossOverkillVfxId);
          }
        }
        audioManager.play('victory');
      }, sched.phaseCEndMs),
    );

    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [cutscene, speed2x, charDef.themePrimary, charDef.themeSecondary]);

  const handleOverlayClick = () => {
    if (cutscene.kind === 'win' && phase !== 'D_FINISH') {
      setPhase('D_FINISH');
      setVisibleYakuCount((cutscene.scoreBreakdown?.yaku.length ?? 0) + 1);
      setInvertFrame(false);
      setActiveYakuFlashName(null);
    } else if (cutscene.kind !== 'win') {
      onDismiss();
    }
  };

  if (cutscene.kind === 'eye') {
    return (
      <div
        onClick={handleOverlayClick}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 cursor-pointer overflow-hidden"
      >
        <div
          className="animate-cutin-slide relative flex h-44 w-full items-center justify-between border-y-2 px-10 shadow-2xl overflow-hidden"
          style={{
            borderColor: charDef.themePrimary,
            background: `linear-gradient(95deg, #070912 0%, ${charDef.themePrimary}33 45%, #070912 100%)`,
          }}
        >
          <CharacterPortrait
            characterId={cutscene.characterId}
            slot="eye"
            className="absolute inset-0 opacity-80"
          />
          <div className="relative z-10 flex flex-col drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
            <span
              className="font-display text-3xl font-black tracking-wider"
              style={{ color: charDef.themeSecondary }}
            >
              {cutscene.title}
            </span>
            <span className="mt-1 text-base font-bold text-white">“{cutscene.quote}”</span>
          </div>
        </div>
      </div>
    );
  }

  if (cutscene.kind === 'boss_intro' && cutscene.boss) {
    return (
      <BossIntroCutscene
        boss={cutscene.boss}
        characterId={cutscene.characterId}
        speed2x={speed2x}
        onDismiss={onDismiss}
      />
    );
  }

  const breakdown = cutscene.scoreBreakdown;
  if (!breakdown) return null;
  const stamp = RANK_STAMP[breakdown.rank];
  const isHighTier = breakdown.totalHan >= 4;
  const isVoidBlackout = breakdown.rank === 'yakuman' && phase === 'C_AWAKEN';

  return (
    <div
      onClick={handleOverlayClick}
      style={{ '--shake-amp': `${shakeAmp}px` } as React.CSSProperties}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-4 transition-colors duration-300 ${
        isVoidBlackout ? 'bg-black/95' : 'bg-black/78 backdrop-blur-md'
      } ${invertFrame ? 'impact-invert' : ''} ${shakeAmp > 0 ? 'animate-shake' : ''}`}
    >
      {/* Background Awakening Splash Art (Escalates brightness & opacity with Han tier!) */}
      {(phase === 'C_AWAKEN' || phase === 'D_FINISH') && isHighTier && (
        <div
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{
            opacity:
              breakdown.rank === 'yakuman' || breakdown.rank === 'sanbaiman'
                ? 0.65
                : breakdown.rank === 'baiman'
                  ? 0.55
                  : 0.42,
          }}
        >
          <CharacterPortrait
            characterId={cutscene.characterId}
            slot="awaken"
            className="animate-awaken-zoom h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070912] via-transparent to-[#070912]/75" />
        </div>
      )}

      {/* Phase A: Diagonal Eye Strip */}
      {phase === 'A_EYE' && (
        <div
          className="animate-cutin-slide relative flex h-48 w-full max-w-4xl items-center justify-center overflow-hidden rounded-2xl border-2"
          style={{ borderColor: charDef.themePrimary }}
        >
          <CharacterPortrait characterId={cutscene.characterId} slot="eye" className="absolute inset-0" />
          <div className="relative z-10 text-center drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)]">
            <div className="font-display text-4xl font-black text-amber-300">{cutscene.title}</div>
            <div className="mt-1 text-lg font-bold text-white">“{cutscene.quote}”</div>
          </div>
        </div>
      )}

      {/* Phase C Epic Tier Rank Stamp Floating Banner */}
      {(phase === 'C_AWAKEN' || phase === 'D_FINISH') && isHighTier && (
        <div
          className={`animate-punch relative z-20 mb-2 font-display font-black tracking-wider bg-gradient-to-r bg-clip-text text-transparent drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] ${
            stamp.gradient
          } ${
            breakdown.rank === 'yakuman'
              ? 'text-4xl md:text-5xl'
              : breakdown.rank === 'sanbaiman' || breakdown.rank === 'baiman'
                ? 'text-3xl md:text-4xl'
                : 'text-2xl md:text-3xl'
          }`}
        >
          {stamp.label}
        </div>
      )}

      {/* Phase B Live Yaku Flash Callout */}
      {phase === 'B_COUNTUP' && activeYakuFlashName && (
        <div
          key={activeYakuFlashName}
          className="animate-punch relative z-20 mb-2 rounded-full border border-amber-300/60 bg-slate-950/90 px-4 py-1 text-sm font-black text-amber-200 shadow-xl"
        >
          ✦ {activeYakuFlashName} 발동!
        </div>
      )}

      {/* Score Breakdown Card */}
      {phase !== 'A_EYE' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="glass-panel relative z-10 flex w-full max-w-3xl flex-col gap-3 rounded-2xl border-2 p-5 shadow-2xl"
          style={{ borderColor: charDef.themePrimary }}
        >
          <div className="flex items-center gap-4">
            <CharacterPortrait
              characterId={cutscene.characterId}
              slot={phase === 'D_FINISH' ? 'victory' : isHighTier ? 'awaken' : 'excited'}
              className="h-24 w-24 shrink-0 rounded-2xl border-2 border-amber-300/75 shadow-xl"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-black text-slate-950">
                  {breakdown.tierName} · {breakdown.totalHan}판
                </span>
                {cutscene.isOverkill && (
                  <span className="rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-2.5 py-0.5 text-xs font-black text-white">
                    💥 OVERKILL +25G
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-2xl font-black text-white">{cutscene.title}</h2>
              <p className="text-xs font-semibold text-cyan-200">
                “{phase === 'D_FINISH' ? charDef.lines.victory : cutscene.quote}”
              </p>
            </div>
            <div className="flex items-center gap-3">
              {cutscene.winningTileId !== undefined && (
                <div className="animate-punch flex flex-col items-center">
                  <span className="mb-0.5 text-[9px] font-black text-amber-300">화료 패</span>
                  <TileView tileId={cutscene.winningTileId} highlight="win" size="sm" />
                </div>
              )}
              <div className="text-right">
                <div className="text-[11px] font-bold text-slate-400">최종 점수</div>
                <div className="font-display text-3xl font-black text-amber-300">
                  {displayedScore.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 auto-rows-max gap-2 rounded-xl bg-slate-950/75 border border-slate-800 p-3 max-h-44 overflow-y-auto">
            {breakdown.yaku.slice(0, visibleYakuCount).map((y, idx) => (
              <div
                key={`${y.id}_${idx}`}
                className={`animate-punch flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                  y.isYakuman
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500/30 to-rose-500/30 text-amber-100'
                    : 'border-cyan-500/35 bg-slate-900/90 text-slate-100'
                }`}
              >
                <span className="font-bold truncate">{y.name}</span>
                <span className="font-display font-black text-amber-300">+{y.han}판</span>
              </div>
            ))}
            {breakdown.doraCount + breakdown.uraDoraCount > 0 &&
              visibleYakuCount > breakdown.yaku.length && (
                <div className="animate-punch flex items-center justify-between rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-xs">
                  <span className="font-bold text-amber-200">
                    ✨ 도라 {breakdown.doraCount}
                    {breakdown.uraDoraCount > 0 ? ` + 뒷도라 ${breakdown.uraDoraCount}` : ''}
                  </span>
                  <span className="font-display font-black text-amber-300">
                    +{breakdown.doraHan}판
                  </span>
                </div>
              )}
          </div>

          {cutscene.uraDoras &&
            cutscene.uraDoras.length > 0 &&
            (phase === 'B_URA' || phase === 'C_AWAKEN' || phase === 'D_FINISH') && (
              <div className="flex items-center justify-between rounded-xl border border-rose-400/45 bg-rose-500/10 px-3 py-1.5">
                <span className="text-xs font-black text-rose-200">⚡ 리치 뒷도라</span>
                <div className="flex items-center gap-1.5">
                  {cutscene.uraDoras.map((u, i) => (
                    <TileView key={`ura_${i}_${u}`} tileId={u} isDora size="xs" />
                  ))}
                </div>
              </div>
            )}

          <div className="flex items-center justify-between rounded-xl bg-slate-900/80 border border-slate-800 px-3.5 py-2 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                칩 <strong className="text-cyan-300">{breakdown.totalChips.toLocaleString()}</strong>
              </span>
              <span>×</span>
              <span>
                배율 <strong className="text-amber-300">×{breakdown.hanMultiplier}</strong>
              </span>
              {breakdown.multFactors.map((f, idx) => (
                <span
                  key={idx}
                  className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[11px] text-violet-200"
                >
                  ×{f.mult} ({f.label})
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onContinueWin}
              className="shrink-0 rounded-xl bg-gradient-to-r from-cyan-400 to-amber-300 px-5 py-2 text-xs font-black text-slate-950 hover:brightness-110 cursor-pointer"
            >
              다음으로 →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
