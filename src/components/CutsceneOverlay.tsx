import { useEffect, useState } from 'react';
import { audioManager } from '../audio/audioManager';
import { getCharacterDef } from '../engine/dataLoader';
import type { CutscenePayload } from '../engine/types';
import {
  buildTimelineSchedule,
  getRankIntensity,
  type TimelinePhase,
} from '../vfx/timelineController';
import { vfxEngine } from '../vfx/vfxCanvas';
import { CharacterPortrait } from './CharacterPortrait';
import { TileView } from './TileView';

interface CutsceneOverlayProps {
  readonly cutscene: CutscenePayload;
  readonly speed2x: boolean;
  readonly onDismiss: () => void;
  readonly onContinueWin: () => void;
}

export function CutsceneOverlay({
  cutscene,
  speed2x,
  onDismiss,
  onContinueWin,
}: CutsceneOverlayProps) {
  const charDef = getCharacterDef(cutscene.characterId);
  const [phase, setPhase] = useState<TimelinePhase>('A_EYE');
  const [visibleYakuCount, setVisibleYakuCount] = useState(0);
  const [invertFrame, setInvertFrame] = useState(false);
  const [shakeAmp, setShakeAmp] = useState(0);

  // Short eye cut-in (Call / Riichi) or Boss Intro
  useEffect(() => {
    if (cutscene.kind === 'eye') {
      audioManager.play(cutscene.title.includes('RIICHI') ? 'riichi' : 'call');
      audioManager.playCharacterSignature(cutscene.characterId);
      vfxEngine.spawnShockwave(charDef.themePrimary, 460);
      vfxEngine.spawnSlash(charDef.themeSecondary, cutscene.characterId === 'kohaku');
      const timer = window.setTimeout(onDismiss, speed2x ? 550 : 880);
      return () => window.clearTimeout(timer);
    }

    if (cutscene.kind === 'boss_intro') {
      audioManager.play('riser');
      vfxEngine.spawnShockwave(cutscene.boss?.themeColor ?? '#f43f5e', 560);
      const timer = window.setTimeout(onDismiss, speed2x ? 1200 : 1850);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [cutscene, speed2x, onDismiss, charDef.themePrimary, charDef.themeSecondary]);

  // Full 0.1s Master Win Timeline (Phase A -> B -> B+ -> C -> D+)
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
    audioManager.play(cutscene.winType === 'ron' ? 'ron' : 'tsumo');
    vfxEngine.spawnShockwave(charDef.themePrimary, 520);

    // Phase B: Sequential Yaku Countup
    timers.push(
      window.setTimeout(() => {
        setPhase('B_COUNTUP');
        const totalItems = breakdown.yaku.length + (breakdown.doraCount > 0 ? 1 : 0);
        const stepMs = Math.max(
          90,
          Math.floor((sched.phaseBEndMs - sched.phaseAEndMs) / Math.max(1, totalItems)),
        );
        for (let i = 0; i < totalItems; i += 1) {
          timers.push(
            window.setTimeout(() => {
              setVisibleYakuCount(i + 1);
              audioManager.playYakuBell(i);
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
          if (breakdown.uraDoraCount > 0) {
            audioManager.play('ura_hit');
            vfxEngine.spawnBurst('#ff3b6b', 36);
          } else {
            audioManager.playYakuBell(6);
          }
        }, sched.phaseBEndMs),
      );
    }

    // Phase C: Awakening Full Cut-in + Impact Frame + Canvas Shader
    timers.push(
      window.setTimeout(() => {
        setPhase('C_AWAKEN');
        audioManager.duck(0.9);
        audioManager.play('riser');
        if (intensity.impactInvertMs > 0) {
          setInvertFrame(true);
          timers.push(window.setTimeout(() => setInvertFrame(false), intensity.impactInvertMs));
        }
        setShakeAmp(intensity.shakePx);
        timers.push(window.setTimeout(() => setShakeAmp(0), 380));

        timers.push(
          window.setTimeout(() => {
            audioManager.playBurst(breakdown.rank);
            audioManager.playCharacterSignature(cutscene.characterId);
            if (intensity.screenShatter) {
              vfxEngine.spawnScreenShatter(charDef.themePrimary);
            } else {
              vfxEngine.spawnSlash(charDef.themePrimary, cutscene.characterId === 'kohaku');
              vfxEngine.spawnBurst(charDef.themeSecondary, 56);
            }
          }, 120),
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
        }
        audioManager.play('victory');
      }, sched.phaseCEndMs),
    );

    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [cutscene, speed2x, charDef.themePrimary, charDef.themeSecondary]);

  // Fast-forward on click during Win cutscene
  const handleOverlayClick = () => {
    if (cutscene.kind === 'win' && phase !== 'D_FINISH') {
      setPhase('D_FINISH');
      setVisibleYakuCount((cutscene.scoreBreakdown?.yaku.length ?? 0) + 1);
      setInvertFrame(false);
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
            className="absolute inset-0 opacity-75"
          />
          <div className="relative z-10 flex flex-col drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
            <span
              className="font-display text-3xl font-black tracking-wider"
              style={{ color: charDef.themeSecondary }}
            >
              {cutscene.title}
            </span>
            <span className="mt-1 text-base font-bold text-white">“{cutscene.quote}”</span>
            <span className="text-xs font-semibold text-cyan-200">{cutscene.subtitle}</span>
          </div>
        </div>
      </div>
    );
  }

  if (cutscene.kind === 'boss_intro' && cutscene.boss) {
    return (
      <div
        onClick={onDismiss}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm cursor-pointer"
      >
        <div
          className="animate-punch max-w-xl rounded-2xl border-2 bg-slate-950/95 p-7 text-center shadow-2xl"
          style={{ borderColor: cutscene.boss.themeColor }}
        >
          <div className="text-5xl mb-2">{cutscene.boss.icon}</div>
          <div className="font-display text-xs font-black tracking-[0.3em] text-rose-400">
            WARNING · ACT {cutscene.boss.act} BOSS
          </div>
          <h2 className="mt-1 text-3xl font-black text-white">{cutscene.title}</h2>
          <p className="mt-2 text-sm font-bold text-amber-300">{cutscene.boss.summary}</p>
          <p className="mt-3 rounded-lg bg-slate-900/90 border border-slate-700 p-3 text-xs text-cyan-200">
            💡 파훼 팁: {cutscene.boss.counterTip}
          </p>
          <div className="mt-4 text-[11px] text-slate-400">클릭하여 즉시 대국 시작</div>
        </div>
      </div>
    );
  }

  // Full Win Cutscene Modal
  const breakdown = cutscene.scoreBreakdown;
  if (!breakdown) return null;

  return (
    <div
      onClick={handleOverlayClick}
      style={{ '--shake-amp': `${shakeAmp}px` } as React.CSSProperties}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 ${
        invertFrame ? 'impact-invert' : ''
      } ${shakeAmp > 0 ? 'animate-shake' : ''}`}
    >
      {/* Background Awakening Art (Phase C & D for Mangan+) */}
      {(phase === 'C_AWAKEN' || phase === 'D_FINISH') && breakdown.totalHan >= 4 && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-45">
          <CharacterPortrait
            characterId={cutscene.characterId}
            slot="awaken"
            className="animate-awaken-zoom h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070912] via-transparent to-[#070912]/80" />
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

      {/* Phase B / B+ / C / D: Score Breakdown & Awakening Showcase */}
      {phase !== 'A_EYE' && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="glass-panel relative z-10 flex w-full max-w-3xl flex-col gap-3 rounded-2xl border-2 p-5 shadow-2xl"
          style={{ borderColor: charDef.themePrimary }}
        >
          {/* Header with Character Victory V-pose / Awaken */}
          <div className="flex items-center gap-4">
            <CharacterPortrait
              characterId={cutscene.characterId}
              slot={phase === 'D_FINISH' ? 'victory' : 'awaken'}
              className="h-24 w-24 shrink-0 rounded-2xl border-2 border-amber-300/80 shadow-xl"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-black text-slate-950">
                  {breakdown.tierName} · {breakdown.totalHan}판
                </span>
                {cutscene.isOverkill && (
                  <span className="animate-bounce rounded-full bg-gradient-to-r from-rose-500 to-amber-400 px-2.5 py-0.5 text-xs font-black text-white">
                    💥 OVERKILL! +25G
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-2xl font-black text-white">{cutscene.title}</h2>
              <p className="text-xs font-semibold text-cyan-200">
                {charDef.name}: “{phase === 'D_FINISH' ? charDef.lines.victory : cutscene.quote}”
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-bold text-slate-400">최종 점수</div>
              <div className="font-display text-3xl font-black text-amber-300 drop-shadow-[0_0_16px_rgba(245,198,92,0.7)]">
                {breakdown.finalScore.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Yaku Tags Sequential Pop */}
          <div className="grid grid-cols-2 auto-rows-max gap-2 rounded-xl bg-slate-950/75 border border-slate-800 p-3 max-h-48 overflow-y-auto">
            {breakdown.yaku.slice(0, visibleYakuCount).map((y, idx) => (
              <div
                key={`${y.id}_${idx}`}
                className={`animate-punch flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                  y.isYakuman
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500/30 to-rose-500/30 text-amber-100'
                    : 'border-cyan-500/35 bg-slate-900/90 text-slate-100'
                }`}
              >
                <span className="font-bold truncate">
                  {y.name} <span className="text-[10px] text-slate-400">({y.origin})</span>
                </span>
                <span className="font-display font-black text-amber-300">+{y.han}판</span>
              </div>
            ))}
            {breakdown.doraCount + breakdown.uraDoraCount > 0 &&
              visibleYakuCount > breakdown.yaku.length && (
                <div className="animate-punch flex items-center justify-between rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-xs">
                  <span className="font-bold text-amber-200">
                    ✨ 도라 {breakdown.doraCount}장
                    {breakdown.uraDoraCount > 0 ? ` + 뒷도라 ${breakdown.uraDoraCount}장` : ''}
                  </span>
                  <span className="font-display font-black text-amber-300">
                    +{breakdown.doraHan}판
                  </span>
                </div>
              )}
          </div>

          {/* Ura-Dora Spotlight */}
          {cutscene.uraDoras && cutscene.uraDoras.length > 0 && (phase === 'B_URA' || phase === 'C_AWAKEN' || phase === 'D_FINISH') && (
            <div className="flex items-center justify-between rounded-xl border border-rose-400/50 bg-rose-500/10 px-3 py-2">
              <span className="text-xs font-black text-rose-200">⚡ 리치 뒷도라 오픈!</span>
              <div className="flex items-center gap-1.5">
                {cutscene.uraDoras.map((u, i) => (
                  <TileView key={`ura_${i}_${u}`} tileId={u} isDora size="xs" />
                ))}
              </div>
            </div>
          )}

          {/* Formula Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/85 border border-slate-700/70 px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-slate-300">
              <span>
                기초칩 <strong className="text-cyan-300">{breakdown.totalChips.toLocaleString()}</strong>
              </span>
              <span>×</span>
              <span>
                판수 배율 <strong className="text-amber-300">×{breakdown.hanMultiplier}</strong>
              </span>
              {breakdown.multFactors.map((f, idx) => (
                <span key={idx} className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[11px] text-violet-200">
                  ×{f.mult} ({f.label})
                </span>
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-slate-400">
              {phase !== 'D_FINISH' ? '화면을 클릭하면 연출을 가속합니다' : '운명의 공명 정산 완료!'}
            </span>
            <button
              type="button"
              onClick={onContinueWin}
              className="rounded-xl bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300 px-6 py-2.5 text-sm font-black text-slate-950 shadow-lg hover:scale-105 transition-transform cursor-pointer"
            >
              다음으로 계속 →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
