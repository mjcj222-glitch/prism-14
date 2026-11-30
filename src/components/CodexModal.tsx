import { useState } from 'react';
import { X } from 'lucide-react';
import { ALL_RELICS, BOSSES, CHARACTERS, YAKU_LIST } from '../engine/dataLoader';
import type { BossDef, MetaProgress, RelicDef } from '../engine/types';
import { BossPortrait } from './BossPortrait';

interface CodexModalProps {
  readonly meta: MetaProgress;
  readonly onPreviewBossIntro?: (boss: BossDef) => void;
  readonly onClose: () => void;
}

type CodexTab = 'relics' | 'bosses' | 'stats';
type RarityFilter = 'all' | RelicDef['rarity'];

const RARITY_STYLES: Record<RelicDef['rarity'], { label: string; cls: string }> = {
  starter: { label: '시작', cls: 'bg-violet-500/20 text-violet-200 border-violet-400/50' },
  common: { label: '일반', cls: 'bg-slate-700/70 text-slate-200 border-slate-500/50' },
  rare: { label: '희귀', cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50' },
  legendary: { label: '전설', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/60' },
};

export function CodexModal({ meta, onPreviewBossIntro, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('relics');
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');

  const discoveredRelics = new Set(meta.discoveredRelicIds);
  const defeatedBosses = new Set(meta.defeatedBossIds);
  const overkilledBosses = new Set(meta.overkilledBossIds);
  const discoveredYaku = new Set(meta.discoveredYakuIds);

  const filteredRelics =
    rarityFilter === 'all' ? ALL_RELICS : ALL_RELICS.filter((r) => r.rarity === rarityFilter);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex max-h-[88vh] w-full max-w-5xl flex-col rounded-2xl border border-cyan-400/50 p-5 shadow-2xl"
      >
        {/* Header & Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="font-display text-[10px] font-black tracking-[0.25em] text-cyan-300">
              PRISM 14 · ARCHIVE & CODEX
            </div>
            <h2 className="text-2xl font-black text-white">📚 오라클 도감 & 전적 갤러리</h2>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['relics', `💎 유물 (${discoveredRelics.size}/${ALL_RELICS.length})`],
                ['bosses', `💀 보스 (${defeatedBosses.size}/${BOSSES.length})`],
                ['stats', `📊 전적 & 역 (${discoveredYaku.size}/${YAKU_LIST.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-xl border px-3.5 py-1.5 text-sm font-black transition-all cursor-pointer ${
                  tab === key
                    ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100 shadow-[0_0_12px_rgba(0,210,255,0.3)]'
                    : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={onClose}
              className="ml-2 rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tab 1: Relic Gallery */}
        {tab === 'relics' && (
          <div className="mt-3 flex flex-1 flex-col min-h-0">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['all', 'starter', 'common', 'rare', 'legendary'] as const).map((rf) => (
                  <button
                    key={rf}
                    type="button"
                    onClick={() => setRarityFilter(rf)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold cursor-pointer ${
                      rarityFilter === rf
                        ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                        : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {rf === 'all' ? '전체' : RARITY_STYLES[rf].label}
                  </button>
                ))}
              </div>
              <span className="text-sm text-slate-300">
                수집률:{' '}
                <strong className="text-amber-300">
                  {Math.round((discoveredRelics.size / ALL_RELICS.length) * 100)}%
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto pr-1">
              {filteredRelics.map((r) => {
                const seen = discoveredRelics.has(r.id);
                const rStyle = RARITY_STYLES[r.rarity];
                return (
                  <div
                    key={r.id}
                    className={`rounded-xl border p-3.5 transition-all ${
                      seen
                        ? 'border-slate-700/80 bg-slate-900/85'
                        : 'border-slate-800/80 bg-slate-950/60 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-2xl ${seen ? '' : 'grayscale brightness-50'}`}>
                          {r.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-white truncate">
                            {seen ? r.name : '??? (미발견 유물)'}
                          </div>
                          <div className="text-xs text-cyan-300">{r.metaTag}</div>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${rStyle.cls}`}>
                        {rStyle.label}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-200">
                      {seen ? r.description : '상점, 엘리트 보상 또는 미지의 균열에서 획득하면 도감에 기록됩니다.'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Bosses & Special Orbit Patterns */}
        {tab === 'bosses' && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {BOSSES.map((b) => {
              const cleared = defeatedBosses.has(b.id);
              const overkilled = overkilledBosses.has(b.id);
              return (
                <div
                  key={b.id}
                  className="rounded-2xl border p-4 space-y-2"
                  style={{
                    borderColor: `${b.themeColor}66`,
                    background: `linear-gradient(145deg, ${b.themeColor}16, rgba(7,9,18,0.92))`,
                  }}
                >
                  <div className="relative h-32 w-full overflow-hidden rounded-xl border border-slate-700/70">
                    <BossPortrait boss={b} className="h-full w-full" />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070912] via-[#070912]/25 to-transparent" />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span
                        className="rounded px-1.5 py-0.5 font-display text-[10px] font-black text-slate-950"
                        style={{ backgroundColor: b.themeColor }}
                      >
                        ACT {b.act}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          cleared
                            ? 'bg-emerald-500/80 text-slate-950'
                            : 'bg-slate-950/85 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {cleared ? '🏆 격파' : '미격파'}
                      </span>
                      {overkilled && (
                        <span className="rounded-full bg-rose-500/85 px-2 py-0.5 text-[9px] font-black text-white">
                          💥 오버킬
                        </span>
                      )}
                    </div>
                    {onPreviewBossIntro && (
                      <button
                        type="button"
                        onClick={() => onPreviewBossIntro(b)}
                        className="absolute top-2 right-2 rounded-lg border border-amber-300/65 bg-slate-950/85 hover:bg-amber-400 hover:text-slate-950 px-3 py-1 text-xs font-black text-amber-200 transition-colors cursor-pointer backdrop-blur-sm"
                      >
                        🎬 등장 컷인
                      </button>
                    )}
                    <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between">
                      <div>
                        <h3 className="text-lg font-black text-white drop-shadow">
                          {b.icon} {b.name}{' '}
                          <span className="text-xs font-semibold text-slate-200">{b.title}</span>
                        </h3>
                        <div className="text-xs font-bold text-amber-300 drop-shadow">
                          목표 {b.targetScore.toLocaleString()}점 · {b.turns}턴 · 보상 {b.rewardGold}G
                        </div>
                      </div>
                    </div>
                  </div>

                  {b.orbitRule && (
                    <div className="rounded-lg border border-violet-400/40 bg-violet-500/12 px-3 py-2 text-xs">
                      <span className="font-black text-violet-200">
                        🛸 특수 궤도 [{b.orbitRule.name}]:
                      </span>{' '}
                      <span className="text-slate-100">{b.orbitRule.description}</span>
                    </div>
                  )}

                  <div className="space-y-1.5 text-xs text-slate-200">
                    {b.gimmicks.map((g) => (
                      <div key={g.id}>
                        <strong className="text-amber-200">[{g.label}]</strong> {g.description}
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg bg-slate-950/75 border border-slate-800 px-3 py-2 text-xs text-cyan-200">
                    💡 파훼: {b.counterTip}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Career Stats & Yaku Achievement Checklist */}
        {tab === 'stats' && (
          <div className="mt-3 flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                ['총 출격 횟수', `${meta.stats.totalRuns}회`, 'text-cyan-300'],
                ['Act 3 최종 우승', `${meta.stats.totalVictories}회`, 'text-amber-300'],
                ['최고 화료 점수', `${meta.stats.highestHandScore.toLocaleString()}점`, 'text-rose-300'],
                ['최고 판수', `${meta.stats.highestHan}판`, 'text-violet-300'],
                ['누적 화료', `${meta.stats.totalHandsWon}회`, 'text-emerald-300'],
                ['누적 울기 (치·펑·깡)', `${meta.cumulativeCalls}회`, 'text-pink-300'],
                ['오버킬 달성', `${meta.stats.totalOverkills}회`, 'text-yellow-300'],
                ['역만 달성', `${meta.stats.totalYakumans}회`, 'text-amber-200'],
              ].map(([label, val, color]) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-center"
                >
                  <div className="text-[11px] text-slate-400">{label}</div>
                  <div className={`mt-1 font-display text-lg font-black ${color}`}>{val}</div>
                </div>
              ))}
            </div>

            {/* Character Unlock Summary */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-xs font-black text-slate-300 mb-2">
                주인공 해금 현황 ({meta.unlockedCharacters.length}/{CHARACTERS.length}) · 최고 개방 마도 계위 Lv.{meta.maxAscensionUnlocked}
              </div>
              <div className="flex flex-wrap gap-2">
                {CHARACTERS.map((c) => {
                  const ok = meta.unlockedCharacters.includes(c.id);
                  return (
                    <span
                      key={c.id}
                      className={`rounded-lg border px-3 py-1 text-xs font-bold ${
                        ok
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-500'
                      }`}
                    >
                      {c.icon} {c.name} {ok ? '✓ 해금' : '🔒 잠김'}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 21 Yaku Achievement Grid */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="text-xs font-black text-cyan-300 mb-2">
                달성한 역 체크리스트 ({discoveredYaku.size}/{YAKU_LIST.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {YAKU_LIST.map((y) => {
                  const done = discoveredYaku.has(y.id);
                  return (
                    <div
                      key={y.id}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] ${
                        done
                          ? 'border-amber-400/50 bg-amber-500/12 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-500'
                      }`}
                    >
                      <span className="font-bold truncate">
                        {done ? '✅ ' : '⬜ '}
                        {y.name}
                      </span>
                      <span className="font-display text-[10px] font-black text-amber-300">
                        {y.menzenHan}판
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
