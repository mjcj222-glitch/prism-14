import { useEffect, useState } from 'react';
import { audioManager } from '../audio/audioManager';
import { getCharacterDef } from '../engine/dataLoader';
import type { BossDef, CharacterId } from '../engine/types';
import { vfxEngine } from '../vfx/vfxCanvas';
import { BossPortrait } from './BossPortrait';
import { CharacterPortrait } from './CharacterPortrait';

interface BossIntroCutsceneProps {
  readonly boss: BossDef;
  readonly characterId: CharacterId;
  readonly speed2x: boolean;
  readonly isPreview?: boolean;
  readonly onDismiss: () => void;
}

type IntroBeat = 'WARNING' | 'REVEAL' | 'CLASH';

export function BossIntroCutscene({
  boss,
  characterId,
  speed2x,
  isPreview = false,
  onDismiss,
}: BossIntroCutsceneProps) {
  const charDef = getCharacterDef(characterId);
  const [beat, setBeat] = useState<IntroBeat>('WARNING');
  const [invertFrame, setInvertFrame] = useState(false);
  const [shakeAmp, setShakeAmp] = useState(0);

  useEffect(() => {
    const scale = speed2x ? 0.58 : 1;
    const timers: number[] = [];

    setBeat('WARNING');
    audioManager.duck(1.2);
    audioManager.playBossIntro(boss.act);
    vfxEngine.spawnShockwave(boss.themeColor, 540);

    // Beat 2: Full-bleed Boss Art Slam + Signature Boss VFX + Impact Frame
    timers.push(
      window.setTimeout(() => {
        setBeat('REVEAL');
        setInvertFrame(true);
        timers.push(window.setTimeout(() => setInvertFrame(false), boss.act >= 3 ? 85 : 55));

        setShakeAmp(boss.act >= 3 ? 22 : 14);
        timers.push(window.setTimeout(() => setShakeAmp(0), 420));

        vfxEngine.spawnBossIntro(boss.id, boss.themeColor);
      }, Math.round(280 * scale)),
    );

    // Beat 3: Boss Quote, Orbit Rule, Gimmicks & Hero VS Clash Bar
    timers.push(
      window.setTimeout(() => {
        setBeat('CLASH');
      }, Math.round(620 * scale)),
    );

    // Auto-dismiss (longer in preview so user can soak in art, or click anytime)
    timers.push(
      window.setTimeout(onDismiss, Math.round((isPreview ? 4600 : 3400) * scale)),
    );

    return () => {
      for (const t of timers) window.clearTimeout(t);
    };
  }, [boss, speed2x, isPreview, onDismiss]);

  const warningText = `⚠ WARNING · ACT ${boss.act} BOSS APPROACHING · ${boss.name.toUpperCase()} · `;

  return (
    <div
      onClick={onDismiss}
      style={{ '--shake-amp': `${shakeAmp}px` } as React.CSSProperties}
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#04060d]/95 cursor-pointer select-none ${
        invertFrame ? 'impact-invert' : ''
      } ${shakeAmp > 0 ? 'animate-shake' : ''}`}
    >
      {/* Full-Bleed Boss Splash Background */}
      {beat !== 'WARNING' && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <BossPortrait
            boss={boss}
            motion="zoom"
            className="h-full w-full opacity-90"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(95deg, rgba(4,6,13,0.92) 0%, rgba(4,6,13,0.68) 42%, rgba(4,6,13,0.18) 72%, rgba(4,6,13,0.55) 100%)`,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 72% 45%, ${boss.themeColor}24, transparent 58%)`,
            }}
          />
        </div>
      )}

      {/* Top Animated Hazard Warning Tape */}
      <div
        className="relative z-20 flex h-9 shrink-0 items-center overflow-hidden border-y-2 boss-hazard-bar"
        style={{
          borderColor: boss.themeColor,
          backgroundColor: 'rgba(7, 9, 18, 0.92)',
        }}
      >
        <div
          className="animate-marquee-fast whitespace-nowrap font-display text-xs font-black tracking-[0.28em]"
          style={{ color: boss.themeColor }}
        >
          {warningText.repeat(6)}
        </div>
      </div>

      {/* Center Stage */}
      <div className="relative z-20 flex flex-1 items-center justify-between px-10 py-6">
        {beat === 'WARNING' ? (
          <div className="mx-auto flex flex-col items-center text-center animate-punch">
            <div
              className="rounded-full border-2 px-5 py-1 font-display text-sm font-black tracking-[0.35em]"
              style={{
                borderColor: boss.themeColor,
                color: boss.themeColor,
                backgroundColor: `${boss.themeColor}22`,
              }}
            >
              WARNING · ACT {boss.act} BOSS
            </div>
            <div className="mt-3 font-display text-5xl font-black tracking-widest text-white drop-shadow-[0_0_28px_rgba(244,63,94,0.8)]">
              {boss.icon} {boss.name}
            </div>
          </div>
        ) : (
          <>
            {/* Left: Dramatic Boss Title, Quote, Orbit Rule & Gimmicks */}
            <div className="max-w-xl space-y-3 animate-boss-title-in">
              <div className="flex items-center gap-2.5">
                <span
                  className="rounded-md px-2.5 py-0.5 font-display text-xs font-black tracking-[0.25em] text-slate-950"
                  style={{ backgroundColor: boss.themeColor }}
                >
                  ACT {boss.act} {boss.act === 3 ? 'FINAL BOSS' : 'BOSS'}
                </span>
                <span className="font-display text-xs font-black text-amber-300">
                  목표 {boss.targetScore.toLocaleString()}점 · ⏳ {boss.turns}턴
                </span>
              </div>

              <div>
                <div
                  className="text-sm font-black tracking-wider"
                  style={{ color: boss.themeColor }}
                >
                  {boss.title}
                </div>
                <h1 className="font-display text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)]">
                  {boss.icon} {boss.name}
                </h1>
              </div>

              {boss.introQuote && (
                <p
                  className="border-l-4 pl-3.5 text-base font-bold italic text-slate-100 drop-shadow"
                  style={{ borderColor: boss.themeColor }}
                >
                  “{boss.introQuote}”
                </p>
              )}

              {beat === 'CLASH' && (
                <div className="space-y-2 pt-1 animate-punch">
                  {boss.orbitRule && (
                    <div className="rounded-xl border border-violet-400/55 bg-slate-950/85 px-3.5 py-2 backdrop-blur-md">
                      <div className="text-[11px] font-black text-violet-300">
                        🛸 특수 궤도 · {boss.orbitRule.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-200">
                        {boss.orbitRule.description}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {boss.gimmicks.map((g) => (
                      <div
                        key={g.id}
                        className="rounded-lg border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 text-xs backdrop-blur-md"
                      >
                        <span className="font-black text-amber-300">[{g.label}]</span>{' '}
                        <span className="text-slate-300">{g.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right-Bottom: Protagonist Eye VS Counter-Clash Strip */}
            {beat === 'CLASH' && (
              <div className="hidden md:flex flex-col items-end self-end gap-2 animate-punch">
                <div
                  className="relative flex h-20 w-72 items-center justify-between overflow-hidden rounded-2xl border-2 px-4 shadow-2xl"
                  style={{
                    borderColor: charDef.themePrimary,
                    backgroundColor: '#070912',
                  }}
                >
                  <CharacterPortrait
                    characterId={characterId}
                    slot="eye"
                    className="absolute inset-0 opacity-70"
                  />
                  <div className="relative z-10 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                    <div
                      className="font-display text-[10px] font-black tracking-widest"
                      style={{ color: charDef.themeSecondary }}
                    >
                      CHALLENGER
                    </div>
                    <div className="text-sm font-black text-white">
                      {charDef.icon} {charDef.name}
                    </div>
                  </div>
                  <span className="relative z-10 font-display text-xl font-black italic text-amber-300 drop-shadow-[0_2px_12px_rgba(0,0,0,1)]">
                    VS
                  </span>
                </div>
                <span className="rounded-full bg-slate-950/80 border border-slate-700/80 px-3 py-1 text-[11px] font-bold text-slate-300">
                  {isPreview ? '클릭하여 도감으로 돌아가기' : '클릭 / Space 로 즉시 전투 개시 →'}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Animated Hazard Warning Tape */}
      <div
        className="relative z-20 flex h-9 shrink-0 items-center overflow-hidden border-y-2 boss-hazard-bar"
        style={{
          borderColor: boss.themeColor,
          backgroundColor: 'rgba(7, 9, 18, 0.92)',
        }}
      >
        <div
          className="animate-marquee-fast whitespace-nowrap font-display text-xs font-black tracking-[0.28em]"
          style={{ color: boss.themeColor }}
        >
          {warningText.repeat(6)}
        </div>
      </div>
    </div>
  );
}
