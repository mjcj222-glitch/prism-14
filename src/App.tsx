import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { audioManager } from './audio/audioManager';
import { BossIntroCutscene } from './components/BossIntroCutscene';
import { CharacterSelect } from './components/CharacterSelect';
import { CodexModal } from './components/CodexModal';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { EventModal } from './components/EventModal';
import { HandTray } from './components/HandTray';
import { InfoDrawer } from './components/InfoDrawer';
import { LeftSidebar } from './components/LeftSidebar';
import { MapView } from './components/MapView';
import { MetaShopModal } from './components/MetaShopModal';
import { MobileViewportScaler } from './components/MobileViewportScaler';
import { OrbitStream } from './components/OrbitStream';
import { RailDraft } from './components/RailDraft';
import {
  CharacterUnlockToast,
  EliteRelicModal,
  GameOverModal,
  VictoryScreen,
} from './components/RoundModals';
import { SanctuaryModal } from './components/SanctuaryModal';
import { ShopModal } from './components/ShopModal';
import { TopHud } from './components/TopHud';
import { YakuGuideModal } from './components/YakuGuideModal';
import { getBossUpcomingTelegraph } from './engine/bossLogic';
import {
  computeYakuRadar,
  evaluateDiscardCoach,
  evaluateOrbitCalls,
  evaluateRailSynergy,
} from './engine/discardCoach';
import { findTenpaiWaits } from './engine/handEvaluator';
import { createInitialGameState, gameReducer } from './engine/gameReducer';
import { getRiichiWager } from './engine/roundHelpers';
import { getTileDisplay, tilesToCounts } from './engine/tileUtils';
import type { BossDef } from './engine/types';
import { emptyInvalidBreakdown, scoreHand } from './engine/yakuScorer';
import {
  clearActiveRun,
  loadActiveRun,
  loadMetaProgress,
  loadTextScale,
  saveActiveRun,
  saveMetaProgress,
  saveTextScale,
  type TextScaleMode,
} from './utils/storage';
import { vfxEngine } from './vfx/vfxCanvas';

export function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialGameState(loadMetaProgress()),
  );
  const [savedRun, setSavedRun] = useState(() => loadActiveRun());
  const [hoveredTileUid, setHoveredTileUid] = useState<string | null>(null);
  const [showYakuGuide, setShowYakuGuide] = useState(false);
  const [showMetaShop, setShowMetaShop] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [previewBoss, setPreviewBoss] = useState<BossDef | null>(null);
  const [bossGimmickToast, setBossGimmickToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [textScale, setTextScale] = useState<TextScaleMode>(() => loadTextScale());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevTenpaiRef = useRef(false);
  const lastBossTriggerIdRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.dataset.textScale = textScale;
    saveTextScale(textScale);
  }, [textScale]);

  const handleToggleLargeText = () => {
    audioManager.play('hover');
    setTextScale((prev) => (prev === 'large' ? 'normal' : 'large'));
  };

  // Persist meta progress on changes
  useEffect(() => {
    saveMetaProgress(state.meta);
  }, [state.meta]);

  // Auto-save active run for seamless browser/mobile resume
  useEffect(() => {
    if (state.screen === 'victory' || state.round?.phase === 'game_over') {
      clearActiveRun();
      setSavedRun(null);
    } else if (
      state.screen === 'map' ||
      state.screen === 'battle' ||
      state.screen === 'shop' ||
      state.screen === 'sanctuary' ||
      state.screen === 'event'
    ) {
      saveActiveRun(state);
      setSavedRun(state);
    } else if (state.screen === 'character_select') {
      setSavedRun(loadActiveRun());
    }
  }, [state]);

  // Sync procedural BGM mood with current screen / boss state
  useEffect(() => {
    if ((state.screen === 'battle' || state.screen === 'tutorial') && state.round) {
      audioManager.setBgmMood(state.round.bossId ? 'boss' : 'battle');
    } else {
      audioManager.setBgmMood('idle');
    }
  }, [state.screen, state.round]);

  // Attach full-screen VFX Canvas 2D
  useEffect(() => {
    if (!canvasRef.current) return undefined;
    vfxEngine.attach(canvasRef.current);
    const onResize = () => vfxEngine.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      vfxEngine.detach();
    };
  }, []);

  const round = state.round;
  const coachEnv = useMemo(
    () =>
      round
        ? {
            round,
            characterId: state.characterId,
            relicIds: state.relicIds,
            yakuBonuses: state.yakuBonuses,
          }
        : null,
    [round, state.characterId, state.relicIds, state.yakuBonuses],
  );

  const waits = useMemo(() => {
    if (!round || round.phase !== 'draw') return [];
    return findTenpaiWaits(tilesToCounts(round.hand), round.melds);
  }, [round]);

  // Fire crystalline chime + sparkle the exact turn player enters Tenpai!
  useEffect(() => {
    const isNowTenpai = Boolean(
      (state.screen === 'battle' || state.screen === 'tutorial') &&
        round?.phase === 'draw' &&
        waits.length > 0,
    );
    if (isNowTenpai && !prevTenpaiRef.current) {
      audioManager.playTenpaiReady();
      vfxEngine.spawnMicroAction('tenpai_ready');
    }
    prevTenpaiRef.current = isNowTenpai;
  }, [state.screen, round?.phase, waits.length]);

  // React immediately with Canvas 2D VFX + SFX + floating toast when a Boss gimmick triggers!
  useEffect(() => {
    const trig = round?.lastBossTrigger;
    if (!trig || trig.id === lastBossTriggerIdRef.current) return undefined;
    lastBossTriggerIdRef.current = trig.id;
    audioManager.playBossGimmick(trig.kind);
    vfxEngine.spawnBossGimmick(trig.kind);
    setBossGimmickToast(trig.message);
    const t = window.setTimeout(() => setBossGimmickToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [round?.lastBossTrigger]);

  const callOptions = useMemo(() => {
    if (!coachEnv) return [];
    return evaluateOrbitCalls(coachEnv);
  }, [coachEnv]);

  const frontSynergies = useMemo(() => {
    if (!coachEnv || !round) return [];
    return round.rails.map((col) => evaluateRailSynergy(col[0] ?? null, coachEnv));
  }, [coachEnv, round]);

  const radarItems = useMemo(() => (round ? computeYakuRadar(round) : []), [round]);

  const hoveredAdvice = useMemo(() => {
    if (!coachEnv || !round || round.phase !== 'discard' || !hoveredTileUid) return null;
    return evaluateDiscardCoach(hoveredTileUid, coachEnv);
  }, [coachEnv, round, hoveredTileUid]);

  const tsumoPreview = useMemo(() => {
    if (!round || round.phase !== 'discard') return emptyInvalidBreakdown();
    return scoreHand({
      concealedTiles: round.hand,
      melds: round.melds,
      winType: 'tsumo',
      isMenzen: round.isMenzen,
      isRiichi: round.isRiichi,
      isIppatsu:
        round.isRiichi &&
        round.riichiTurnStamp !== null &&
        round.totalTurnsUsedInRound - round.riichiTurnStamp <= 1,
      roundWind: round.roundWind,
      doras: round.doras,
      uraDoras: round.uraDoras,
      turnsElapsedInHand: round.turnsElapsedInHand,
      turnsLeft: round.turnsLeft,
      characterId: state.characterId,
      relicIds: state.relicIds,
      yakuBonuses: state.yakuBonuses,
      yakumanMultBonus: state.yakumanMultBonus,
      callCountInHand: round.callCountInHand,
      callCountInRound: round.callCountInRound,
      handsWonInRound: round.handsWonInRound,
      bossId: round.bossId,
      bossGauge: round.bossGauge,
      bossAdaptedYakuId: round.bossAdaptedYakuId,
    });
  }, [round, state]);

  const riichiWager = getRiichiWager(state.characterId, state.relicIds);
  const canDeclareRiichi = Boolean(
    round &&
      round.phase === 'draw' &&
      round.isMenzen &&
      !round.isRiichi &&
      waits.length > 0 &&
      round.turnsLeft >= riichiWager,
  );
  const bossTelegraph = useMemo(
    () => (round ? getBossUpcomingTelegraph(round) : { imminent: false, message: null, affectsRails: false }),
    [round],
  );

  // Keyboard shortcuts for snappy PC play (1-4 draw rail, R riichi, Space tsumo/continue, Esc cancel)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'Escape') {
        if (previewBoss) setPreviewBoss(null);
        else if (showYakuGuide) setShowYakuGuide(false);
        else if (showMetaShop) setShowMetaShop(false);
        else if (showCodex) setShowCodex(false);
        else if (showInfoDrawer) setShowInfoDrawer(false);
        else if (round?.activeSkillMode) dispatch({ type: 'SET_SKILL_MODE', mode: null });
        return;
      }
      if (previewBoss) {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          setPreviewBoss(null);
        }
        return;
      }
      if (state.cutscene) {
        if (e.code === 'Space' || e.key === 'Enter') {
          e.preventDefault();
          if (state.cutscene.kind === 'win') dispatch({ type: 'CONTINUE_AFTER_WIN' });
          else dispatch({ type: 'DISMISS_CUTSCENE' });
        }
        return;
      }
      if ((state.screen !== 'battle' && state.screen !== 'tutorial') || !round) return;
      if (round.phase === 'draw' && !round.activeSkillMode && ['1', '2', '3', '4'].includes(e.key)) {
        audioManager.play('pick');
        dispatch({ type: 'DRAW_RAIL', colIndex: Number(e.key) - 1 });
      } else if ((e.key === 'r' || e.key === 'R') && canDeclareRiichi) {
        vfxEngine.spawnSkillEffect('riichi');
        dispatch({ type: 'DECLARE_RIICHI' });
      } else if (e.code === 'Space' && round.phase === 'discard' && tsumoPreview.valid) {
        e.preventDefault();
        dispatch({ type: 'DECLARE_TSUMO' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.screen, state.cutscene, round, canDeclareRiichi, tsumoPreview.valid, previewBoss, showYakuGuide, showMetaShop, showCodex, showInfoDrawer]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioManager.setMuted(next);
  };

  const handleToggleBgm = () => {
    const next = !bgmEnabled;
    setBgmEnabled(next);
    audioManager.setBgmEnabled(next);
  };

  const vfxLayer = (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );

  if (state.screen === 'character_select') {
    return (
      <MobileViewportScaler>
        {vfxLayer}
        <CharacterSelect
          meta={state.meta}
          ascensionLevel={state.ascensionLevel}
          savedRun={savedRun}
          largeText={textScale === 'large'}
          onToggleLargeText={handleToggleLargeText}
          onResumeRun={() => {
            if (!savedRun) return;
            audioManager.play('victory');
            dispatch({ type: 'RESUME_RUN', savedState: savedRun });
          }}
          onChangeAscension={(lv) => {
            audioManager.play('hover');
            dispatch({ type: 'SET_ASCENSION', level: lv });
          }}
          onOpenMetaShop={() => {
            audioManager.play('pick');
            setShowMetaShop(true);
          }}
          onOpenCodex={() => {
            audioManager.play('pick');
            setShowCodex(true);
          }}
          onStartRun={(charId, runTutorial) => {
            clearActiveRun();
            setSavedRun(null);
            audioManager.play('pick');
            dispatch({ type: 'START_RUN', characterId: charId, runTutorial });
          }}
          onStartTutorial={() => {
            audioManager.play('pick');
            dispatch({ type: 'START_TUTORIAL' });
          }}
          onOpenYakuGuide={() => setShowYakuGuide(true)}
        />
        {showMetaShop && (
          <MetaShopModal
            meta={state.meta}
            onBuyBlessing={(blessingId) => {
              audioManager.play('coin');
              dispatch({ type: 'BUY_META_BLESSING', blessingId });
            }}
            onClose={() => setShowMetaShop(false)}
          />
        )}
        {showCodex && (
          <CodexModal
            meta={state.meta}
            onPreviewBossIntro={(boss) => setPreviewBoss(boss)}
            onClose={() => setShowCodex(false)}
          />
        )}
        {previewBoss && (
          <BossIntroCutscene
            boss={previewBoss}
            characterId={state.characterId}
            speed2x={state.speed2x}
            isPreview
            onDismiss={() => setPreviewBoss(null)}
          />
        )}
        {showYakuGuide && (
          <YakuGuideModal
            yakuBonuses={state.yakuBonuses}
            onClose={() => setShowYakuGuide(false)}
          />
        )}
      </MobileViewportScaler>
    );
  }

  if (state.screen === 'victory') {
    return (
      <MobileViewportScaler>
        {vfxLayer}
        <VictoryScreen
          state={state}
          onReturnTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
        />
      </MobileViewportScaler>
    );
  }

  const tutorialHighlightCol =
    state.screen === 'tutorial' && state.tutorialStep === 1
      ? 2
      : state.screen === 'tutorial' && state.tutorialStep === 2 && round?.isRiichi
        ? 1
        : null;

  const tutorialHighlightUid =
    state.screen === 'tutorial' && state.tutorialStep === 2 && round?.phase === 'discard'
      ? round.hand.find((t) => t.tileId === 24)?.uid ?? null
      : null;

  return (
    <MobileViewportScaler>
    <div
      className={`obsidian-bg relative flex h-full w-full flex-col gap-2 overflow-hidden p-2.5 transition-shadow duration-500 ${
        round?.isRiichi ? 'riichi-arena-aura' : ''
      }`}
    >
      {vfxLayer}

      {bossGimmickToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 animate-punch rounded-2xl border-2 border-rose-400/80 bg-slate-950/95 px-5 py-2.5 text-sm font-black text-rose-100 shadow-[0_0_28px_rgba(244,63,94,0.6)] backdrop-blur-md">
          {bossGimmickToast}
        </div>
      )}

      <TopHud
        state={state}
        muted={muted}
        bgmEnabled={bgmEnabled}
        largeText={textScale === 'large'}
        onToggleLargeText={handleToggleLargeText}
        onToggleMute={handleToggleMute}
        onToggleBgm={handleToggleBgm}
        onToggleSpeed={() => dispatch({ type: 'TOGGLE_SPEED' })}
        onOpenYakuGuide={() => setShowYakuGuide(true)}
        onOpenCodex={() => setShowCodex(true)}
        onReturnTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
        onSkipTutorial={
          state.screen === 'tutorial' ? () => dispatch({ type: 'SKIP_TUTORIAL' }) : undefined
        }
      />

      {state.screen === 'map' && state.actMap && (
        <MapView
          state={state}
          actMap={state.actMap}
          onSelectNode={(nodeId) => {
            audioManager.play('pick');
            dispatch({ type: 'SELECT_MAP_NODE', nodeId });
          }}
        />
      )}

      {state.screen === 'shop' && (
        <ShopModal
          state={state}
          onBuyItem={(itemId) => {
            audioManager.play('coin');
            dispatch({ type: 'BUY_SHOP_ITEM', itemId });
          }}
          onReroll={() => {
            audioManager.play('reroll');
            dispatch({ type: 'REROLL_SHOP' });
          }}
          onLeave={() => dispatch({ type: 'LEAVE_SHOP' })}
        />
      )}

      {state.screen === 'sanctuary' && (
        <SanctuaryModal
          onApply={(optionId, targetSuit, targetTileId, targetYakuId) => {
            audioManager.play('victory');
            dispatch({
              type: 'APPLY_SANCTUARY',
              optionId,
              targetSuit,
              targetTileId,
              targetYakuId,
            });
          }}
        />
      )}

      {state.screen === 'event' && (
        <EventModal
          state={state}
          onChoose={(choiceId) => {
            audioManager.play('pick');
            dispatch({ type: 'CHOOSE_EVENT_OPTION', choiceId });
          }}
          onLeave={() => dispatch({ type: 'LEAVE_EVENT' })}
        />
      )}

      {(state.screen === 'battle' || state.screen === 'tutorial') && round && (
        <div className="flex flex-1 min-h-0 flex-col gap-2">
          {/* Middle 3-Column Arena */}
          <div className="flex flex-1 min-h-0 gap-2">
            <LeftSidebar
              characterId={state.characterId}
              round={round}
              isTenpai={waits.length > 0}
              hasShiftUpgrade={state.relicIds.includes('RL05')}
              hoveredAdvice={hoveredAdvice}
              onUseReroll={() => {
                audioManager.play('reroll');
                vfxEngine.spawnSkillEffect('reroll_rail');
                dispatch({ type: 'USE_SKILL_REROLL' });
              }}
              onUseAddDora={() => {
                audioManager.play('ura_hit');
                vfxEngine.spawnSkillEffect('add_dora');
                dispatch({ type: 'USE_SKILL_ADD_DORA' });
              }}
              onToggleSkillMode={(mode) => {
                audioManager.play('pick');
                dispatch({ type: 'SET_SKILL_MODE', mode });
              }}
            />

            {/* Center Dual Board */}
            <main className="flex flex-1 min-w-0 min-h-0 flex-col gap-2">
              {(bossTelegraph.imminent && bossTelegraph.message) ? (
                <div className="shrink-0 animate-pulse rounded-lg border border-amber-400/75 bg-amber-500/20 px-3 py-1 text-center text-xs font-black text-amber-100">
                  {bossTelegraph.message}
                </div>
              ) : round.bossWarningBanner ? (
                <div className="shrink-0 rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1 text-center text-xs font-bold text-rose-200">
                  {round.bossWarningBanner}
                </div>
              ) : null}

              <OrbitStream
                round={round}
                callOptions={callOptions}
                waits={waits}
                onCallOrbit={(callId) => dispatch({ type: 'CALL_ORBIT', callId })}
                onFoxfireSnatch={(orbitIndex) => {
                  audioManager.play('call');
                  vfxEngine.spawnSkillEffect('foxfire_snatch');
                  dispatch({ type: 'APPLY_FOXFIRE_SNATCH', orbitIndex });
                }}
                onOpenDrawer={() => {
                  audioManager.play('pick');
                  setShowInfoDrawer(true);
                }}
                onHoverTile={() => audioManager.play('hover')}
              />

              <RailDraft
                round={round}
                frontSynergies={frontSynergies}
                tutorialHighlightCol={tutorialHighlightCol}
                telegraphWarning={bossTelegraph.affectsRails}
                onDrawRail={(colIndex) => {
                  audioManager.play('pick');
                  dispatch({ type: 'DRAW_RAIL', colIndex });
                }}
                onStarlightPull={(colIndex, rowIndex) => {
                  audioManager.play('shift');
                  vfxEngine.spawnSkillEffect('starlight_peek');
                  dispatch({ type: 'APPLY_STARLIGHT_PEEK', colIndex, rowIndex });
                }}
                onHoverTile={() => audioManager.play('hover')}
              />
            </main>
          </div>

          <InfoDrawer
            open={showInfoDrawer}
            round={round}
            radarItems={radarItems}
            waits={waits}
            onClose={() => setShowInfoDrawer(false)}
          />

          {/* Bottom Hand Tray */}
          <HandTray
            round={round}
            waits={waits}
            tsumoPreview={tsumoPreview}
            canDeclareRiichi={canDeclareRiichi}
            riichiWager={riichiWager}
            hasShiftUpgrade={state.relicIds.includes('RL05')}
            hoveredAdvice={hoveredAdvice}
            tutorialHighlightUid={tutorialHighlightUid}
            onHoverTile={(uid) => {
              if (uid) audioManager.play('hover');
              setHoveredTileUid(uid);
            }}
            onDiscardTile={(tileUid) => {
              const discarded = round.hand.find((t) => t.uid === tileUid);
              audioManager.play('discard');
              if (discarded) {
                vfxEngine.spawnMicroAction('discard', getTileDisplay(discarded.tileId).color);
              }
              setHoveredTileUid(null);
              dispatch({ type: 'DISCARD_TILE', tileUid });
            }}
            onDeclareTsumo={() => dispatch({ type: 'DECLARE_TSUMO' })}
            onDeclareRiichi={() => {
              vfxEngine.spawnSkillEffect('riichi');
              dispatch({ type: 'DECLARE_RIICHI' });
            }}
            onDeclareAnkan={(tileId) => {
              audioManager.play('call');
              vfxEngine.spawnSkillEffect('kan');
              dispatch({ type: 'DECLARE_ANKAN', tileId });
            }}
            onDeclareKakan={(tileUid) => {
              audioManager.play('call');
              vfxEngine.spawnSkillEffect('kan');
              dispatch({ type: 'DECLARE_KAKAN', tileUid });
            }}
            onApplyShift={(tileUid, delta) => {
              audioManager.play('shift');
              vfxEngine.spawnSkillEffect('shift_number');
              dispatch({ type: 'APPLY_SHIFT_TILE', tileUid, delta });
            }}
            onApplyTransmute={(tileUid) => {
              audioManager.play('ura_hit');
              vfxEngine.spawnSkillEffect('fate_transmute');
              dispatch({ type: 'APPLY_FATE_TRANSMUTE', tileUid });
            }}
            onApplyVoidScribe={(tileUid) => {
              audioManager.play('ura_hit');
              audioManager.playCharacterSignature('noa');
              vfxEngine.spawnSkillEffect('void_scribe');
              dispatch({ type: 'APPLY_VOID_SCRIBE', tileUid });
            }}
            onCancelSkill={() => dispatch({ type: 'SET_SKILL_MODE', mode: null })}
          />
        </div>
      )}

      {/* Overlays & Modals */}
      {state.cutscene && (
        <CutsceneOverlay
          cutscene={state.cutscene}
          speed2x={state.speed2x}
          onDismiss={() => dispatch({ type: 'DISMISS_CUTSCENE' })}
          onContinueWin={() => dispatch({ type: 'CONTINUE_AFTER_WIN' })}
        />
      )}

      {round?.phase === 'round_clear' && round.eliteRelicChoices.length > 0 && (
        <EliteRelicModal
          choices={round.eliteRelicChoices}
          onPick={(relicId) => {
            audioManager.play('coin');
            dispatch({ type: 'PICK_ELITE_RELIC', relicId });
          }}
        />
      )}

      {round?.phase === 'game_over' && (
        <GameOverModal
          state={state}
          onRestart={() => dispatch({ type: 'RETURN_TO_TITLE' })}
        />
      )}

      {showCodex && (
        <CodexModal
          meta={state.meta}
          onPreviewBossIntro={(boss) => setPreviewBoss(boss)}
          onClose={() => setShowCodex(false)}
        />
      )}

      {previewBoss && (
        <BossIntroCutscene
          boss={previewBoss}
          characterId={state.characterId}
          speed2x={state.speed2x}
          isPreview
          onDismiss={() => setPreviewBoss(null)}
        />
      )}

      {showYakuGuide && (
        <YakuGuideModal
          yakuBonuses={state.yakuBonuses}
          onClose={() => setShowYakuGuide(false)}
        />
      )}

      <CharacterUnlockToast
        unlockedIds={state.newlyUnlockedIds}
        onDismiss={() => dispatch({ type: 'DISMISS_UNLOCK_TOAST' })}
      />
    </div>
    </MobileViewportScaler>
  );
}

export default App;
