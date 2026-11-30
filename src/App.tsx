import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { audioManager } from './audio/audioManager';
import { CharacterSelect } from './components/CharacterSelect';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { EventModal } from './components/EventModal';
import { HandTray } from './components/HandTray';
import { LeftSidebar } from './components/LeftSidebar';
import { MapView } from './components/MapView';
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
import { YakuRadar } from './components/YakuRadar';
import {
  computeYakuRadar,
  evaluateDiscardCoach,
  evaluateOrbitCalls,
  evaluateRailSynergy,
} from './engine/discardCoach';
import { findTenpaiWaits } from './engine/handEvaluator';
import { createInitialGameState, gameReducer } from './engine/gameReducer';
import { getRiichiWager } from './engine/roundHelpers';
import { tilesToCounts } from './engine/tileUtils';
import { emptyInvalidBreakdown, scoreHand } from './engine/yakuScorer';
import { loadMetaProgress, saveMetaProgress } from './utils/storage';
import { vfxEngine } from './vfx/vfxCanvas';

export function App() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialGameState(loadMetaProgress()),
  );
  const [hoveredTileUid, setHoveredTileUid] = useState<string | null>(null);
  const [showYakuGuide, setShowYakuGuide] = useState(false);
  const [muted, setMuted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Persist meta progress on changes
  useEffect(() => {
    saveMetaProgress(state.meta);
  }, [state.meta]);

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

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioManager.setMuted(next);
  };

  const vfxLayer = (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );

  if (state.screen === 'character_select') {
    return (
      <MobileViewportScaler>
        {vfxLayer}
        <CharacterSelect
          meta={state.meta}
          onStartRun={(charId, runTutorial) => {
            audioManager.play('pick');
            dispatch({ type: 'START_RUN', characterId: charId, runTutorial });
          }}
          onStartTutorial={() => {
            audioManager.play('pick');
            dispatch({ type: 'START_TUTORIAL' });
          }}
          onOpenYakuGuide={() => setShowYakuGuide(true)}
        />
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
      ? round.hand.find((t) => t.tileId === 26)?.uid ?? null
      : null;

  return (
    <MobileViewportScaler>
    <div className="obsidian-bg flex h-full w-full flex-col gap-2 overflow-hidden p-2.5">
      {vfxLayer}

      <TopHud
        state={state}
        muted={muted}
        onToggleMute={handleToggleMute}
        onToggleSpeed={() => dispatch({ type: 'TOGGLE_SPEED' })}
        onOpenYakuGuide={() => setShowYakuGuide(true)}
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
              onUseReroll={() => {
                audioManager.play('reroll');
                dispatch({ type: 'USE_SKILL_REROLL' });
              }}
              onUseAddDora={() => {
                audioManager.play('ura_hit');
                dispatch({ type: 'USE_SKILL_ADD_DORA' });
              }}
              onToggleSkillMode={(mode) => {
                audioManager.play('pick');
                dispatch({ type: 'SET_SKILL_MODE', mode });
              }}
            />

            {/* Center Dual Board */}
            <main className="flex flex-1 min-w-0 min-h-0 flex-col gap-2">
              {round.bossWarningBanner && (
                <div className="shrink-0 rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1 text-center text-xs font-bold text-rose-200">
                  {round.bossWarningBanner}
                </div>
              )}

              <OrbitStream
                round={round}
                callOptions={callOptions}
                onCallOrbit={(callId) => dispatch({ type: 'CALL_ORBIT', callId })}
                onFoxfireSnatch={(orbitIndex) => {
                  audioManager.play('call');
                  dispatch({ type: 'APPLY_FOXFIRE_SNATCH', orbitIndex });
                }}
                onHoverTile={() => audioManager.play('hover')}
              />

              <RailDraft
                round={round}
                frontSynergies={frontSynergies}
                tutorialHighlightCol={tutorialHighlightCol}
                onDrawRail={(colIndex) => {
                  audioManager.play('pick');
                  dispatch({ type: 'DRAW_RAIL', colIndex });
                }}
                onStarlightPull={(colIndex, rowIndex) => {
                  audioManager.play('shift');
                  dispatch({ type: 'APPLY_STARLIGHT_PEEK', colIndex, rowIndex });
                }}
                onHoverTile={() => audioManager.play('hover')}
              />
            </main>

            <YakuRadar
              round={round}
              radarItems={radarItems}
              waits={waits}
              doraHanPerTile={state.relicIds.includes('RL02') ? 2 : 1}
            />
          </div>

          {/* Bottom Hand Tray */}
          <HandTray
            round={round}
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
              audioManager.play('discard');
              setHoveredTileUid(null);
              dispatch({ type: 'DISCARD_TILE', tileUid });
            }}
            onDeclareTsumo={() => dispatch({ type: 'DECLARE_TSUMO' })}
            onDeclareRiichi={() => dispatch({ type: 'DECLARE_RIICHI' })}
            onDeclareAnkan={(tileId) => {
              audioManager.play('call');
              dispatch({ type: 'DECLARE_ANKAN', tileId });
            }}
            onDeclareKakan={(tileUid) => {
              audioManager.play('call');
              dispatch({ type: 'DECLARE_KAKAN', tileUid });
            }}
            onApplyShift={(tileUid, delta) => {
              audioManager.play('shift');
              dispatch({ type: 'APPLY_SHIFT_TILE', tileUid, delta });
            }}
            onApplyTransmute={(tileUid) => {
              audioManager.play('ura_hit');
              dispatch({ type: 'APPLY_FATE_TRANSMUTE', tileUid });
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
