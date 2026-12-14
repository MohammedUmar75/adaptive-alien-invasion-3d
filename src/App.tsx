import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AiLabModal } from './components/AiLabModal';
import { CampaignModal } from './components/CampaignModal';
import { ControlsModal } from './components/ControlsModal';
import { GameHud } from './components/GameHud';
import {
  ArmoryModal,
  EndRunModal,
  PauseModal,
  ShipHangarModal,
} from './components/GameModals';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MissionDispatchModal } from './components/MissionDispatchModal';
import { TitleOverlay } from './components/TitleOverlay';
import { auth } from './firebase';
import { AdaptiveInvasionEngine } from './game/engine';
import { sanitizeLeaderboardCallsign, submitPilotLeaderboardScore } from './game/leaderboard';
import { loadLocalProfile, savePilotCallsign } from './game/rules';
import { getShipSpec } from './game/ships';
import type {
  ControlAction,
  HudSnapshot,
  OrdnanceKey,
  RunSummary,
  ShipCustomization,
  ShipId,
  UpgradeLevels,
  WingmanFormation,
} from './game/types';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AdaptiveInvasionEngine | null>(null);

  const initialProfile = loadLocalProfile();
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [hangarOpen, setHangarOpen] = useState(false);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignTab, setCampaignTab] = useState<'levels' | 'story'>('levels');
  const [aiLabOpen, setAiLabOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [bestScore, setBestScore] = useState(initialProfile.bestScore);
  const [bestSurvivalSeconds, setBestSurvivalSeconds] = useState(initialProfile.bestSurvivalSeconds);
  const [pilotCallsign, setPilotCallsign] = useState(initialProfile.pilotCallsign);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [leaderboardSyncStatus, setLeaderboardSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'signed_out'
  >('idle');

  const userRef = useRef<User | null>(null);
  const callsignRef = useRef(pilotCallsign);

  useEffect(() => {
    userRef.current = firebaseUser;
  }, [firebaseUser]);

  useEffect(() => {
    callsignRef.current = pilotCallsign;
  }, [pilotCallsign]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (u && (!callsignRef.current || callsignRef.current === 'VANGUARD PILOT') && u.displayName) {
        const sanitized = sanitizeLeaderboardCallsign(u.displayName);
        savePilotCallsign(sanitized);
        setPilotCallsign(sanitized);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new AdaptiveInvasionEngine(container, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
        setBestScore(snapshot.bestScore);
        setBestSurvivalSeconds(snapshot.bestSurvivalSeconds);
      },
      onRunComplete: (summary) => {
        setRunSummary(summary);
        setBestScore(summary.bestScore);
        const latestProfile = loadLocalProfile();
        setBestSurvivalSeconds(latestProfile.bestSurvivalSeconds);

        const activeUser = userRef.current;
        if (activeUser) {
          setLeaderboardSyncStatus('syncing');
          const ship = getShipSpec(latestProfile.selectedShip);
          void submitPilotLeaderboardScore({
            callsign: sanitizeLeaderboardCallsign(callsignRef.current || activeUser.displayName || 'ORBITAL ACE'),
            campaignScore: Math.max(latestProfile.bestScore, summary.score),
            survivalSeconds: Math.max(latestProfile.bestSurvivalSeconds, summary.survivalTime),
            highestLevel: latestProfile.highestUnlockedLevel,
            pilotLevel: summary.pilotLevel,
            shipId: latestProfile.selectedShip,
            shipName: ship.name,
          })
            .then(() => {
              setLeaderboardSyncStatus('synced');
            })
            .catch(() => {
              setLeaderboardSyncStatus('idle');
            });
        } else {
          setLeaderboardSyncStatus('signed_out');
        }
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const requestedLevel = Number(params.get('level') || 0);
      if (Number.isInteger(requestedLevel) && requestedLevel >= 1 && requestedLevel <= 30) {
        engine.startLevel(requestedLevel);
      } else {
        engine.startNewGame();
      }
      const bossParam = params.get('boss') === '1';
      const laserParam = Number(params.get('laser') || 0);
      const phase2Param = params.get('phase2') === '1';
      const meteorParam = params.get('meteor') === '1';
      const powerupParam = params.get('powerup') === '1';
      const missilesParam = params.get('missiles') === '1';
      const shipParam = params.get('ship') as ShipId | null;
      const rawFormation = params.get('formation')?.toUpperCase();
      const formationParam: WingmanFormation | undefined =
        rawFormation === 'ESCORT' || rawFormation === 'INTERCEPT' || rawFormation === 'DEFENSE'
          ? rawFormation
          : undefined;
      if (bossParam || laserParam > 0 || meteorParam || powerupParam || missilesParam || shipParam || formationParam) {
        engine.configureTestEncounter({
          boss: bossParam,
          laserLevel: laserParam > 0 ? laserParam : undefined,
          phase2: phase2Param,
          meteor: meteorParam,
          powerup: powerupParam,
          missiles: missilesParam,
          shipId: shipParam || undefined,
          formation: formationParam,
        });
      }
      if (params.get('cockpit') === '1') {
        engine.setCameraMode('cockpit');
      }
    }
    if (params.get('bounty') === '1') {
      engine.seedClaimableBountyForTest();
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (document.querySelector('[data-rebinding="true"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Escape') {
          setControlsOpen(false);
          setHangarOpen(false);
          setCampaignOpen(false);
          setAiLabOpen(false);
          setDispatchOpen(false);
          setLeaderboardOpen(false);
        }
        return;
      }

      if (e.code === 'Escape') {
        if (controlsOpen) {
          e.preventDefault();
          setControlsOpen(false);
        } else if (leaderboardOpen) {
          e.preventDefault();
          setLeaderboardOpen(false);
        } else if (hangarOpen) {
          e.preventDefault();
          setHangarOpen(false);
        } else if (campaignOpen) {
          e.preventDefault();
          setCampaignOpen(false);
        } else if (aiLabOpen) {
          e.preventDefault();
          setAiLabOpen(false);
        } else if (dispatchOpen) {
          e.preventDefault();
          setDispatchOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [controlsOpen, hangarOpen, campaignOpen, aiLabOpen, dispatchOpen, leaderboardOpen]);

  const handleStartCampaign = useCallback(() => {
    setRunSummary(null);
    setLeaderboardSyncStatus('idle');
    setControlsOpen(false);
    setHangarOpen(false);
    setCampaignOpen(false);
    setAiLabOpen(false);
    setDispatchOpen(false);
    setLeaderboardOpen(false);
    engineRef.current?.startNewGame();
  }, []);

  const handleLaunchLevel = useCallback((levelNumber: number) => {
    setRunSummary(null);
    setLeaderboardSyncStatus('idle');
    setControlsOpen(false);
    setHangarOpen(false);
    setCampaignOpen(false);
    setAiLabOpen(false);
    setDispatchOpen(false);
    setLeaderboardOpen(false);
    engineRef.current?.startLevel(levelNumber);
  }, []);

  const handleBuyUpgrade = useCallback((key: keyof UpgradeLevels) => {
    engineRef.current?.purchaseUpgrade(key);
  }, []);

  const handleBuyOrdnance = useCallback((key: OrdnanceKey) => {
    engineRef.current?.purchaseOrdnance(key);
  }, []);

  const handleSelectOrBuyShip = useCallback((shipId: ShipId) => {
    engineRef.current?.selectOrBuyShip(shipId);
  }, []);

  const handleUpdateShipCustomization = useCallback(
    (shipId: ShipId, custom: ShipCustomization) => {
      engineRef.current?.updateShipCustomization(shipId, custom);
    },
    [],
  );

  const handleResetShipCustomization = useCallback((shipId: ShipId) => {
    engineRef.current?.resetShipCustomization(shipId);
  }, []);

  const handleResetAiMemory = useCallback(() => {
    engineRef.current?.resetAiMemory();
  }, []);

  const handleClaimBounty = useCallback((contractId: string) => {
    return (
      engineRef.current?.claimBounty(contractId) ?? {
        success: false,
        creditsAwarded: 0,
        xpAwarded: 0,
        claimedTitle: null,
      }
    );
  }, []);

  const handleRerollBounty = useCallback((contractId: string) => {
    return engineRef.current?.rerollBounty(contractId) ?? false;
  }, []);

  const handleUpdateKeyBinding = useCallback((action: ControlAction, code: string) => {
    engineRef.current?.updateKeyBinding(action, code);
  }, []);

  const handleResetKeyBindings = useCallback(() => {
    engineRef.current?.resetKeyBindings();
  }, []);

  const handleUpdateCallsign = useCallback((nextCallsign: string) => {
    const clean = sanitizeLeaderboardCallsign(nextCallsign);
    savePilotCallsign(clean);
    setPilotCallsign(clean);
  }, []);

  const activeShip: ShipId = hud?.selectedShip ?? initialProfile.selectedShip;
  const ownedShips: ShipId[] = hud?.ownedShips ?? initialProfile.ownedShips;
  const shipCustomizations = hud?.shipCustomizations ?? initialProfile.shipCustomizations;
  const credits = hud?.credits ?? initialProfile.bankedCredits;
  const pilotXp = hud?.pilotXp ?? initialProfile.pilotXp;
  const highestUnlockedLevel = hud?.highestUnlockedLevel ?? initialProfile.highestUnlockedLevel;
  const levelStars = hud?.levelStars ?? initialProfile.levelStars;
  const bountyBoard = hud?.bountyBoard ?? initialProfile.bountyBoard;
  const keyBindings = hud?.keyBindings ?? initialProfile.keyBindings;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#040712]">
      {/* Isolated Full-Bleed WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="webgl-viewport"
        className="fixed inset-0 w-full h-full"
      />

      {/* Main Menu over Live 3D Space Scene */}
      {(!hud || hud.phase === 'title') && (
        <TitleOverlay
          bestScore={bestScore}
          credits={credits}
          pilotXp={pilotXp}
          highestUnlockedLevel={highestUnlockedLevel}
          levelStars={levelStars}
          selectedShip={activeShip}
          ownedShipCount={ownedShips.length}
          bountyBoard={bountyBoard}
          signedInPilotName={firebaseUser ? pilotCallsign : null}
          muted={hud?.muted ?? false}
          onStartCampaign={handleStartCampaign}
          onOpenCampaignLevels={() => {
            setCampaignTab('levels');
            setCampaignOpen(true);
          }}
          onOpenStoryArchive={() => {
            setCampaignTab('story');
            setCampaignOpen(true);
          }}
          onOpenHangar={() => setHangarOpen(true)}
          onOpenAiLab={() => setAiLabOpen(true)}
          onOpenMissionDispatch={() => setDispatchOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenControls={() => setControlsOpen(true)}
          onClaimBounty={(id) => {
            handleClaimBounty(id);
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {/* Dedicated Complete Controls Panel Modal */}
      {controlsOpen && (
        <ControlsModal
          open={controlsOpen}
          keyBindings={keyBindings}
          onUpdateKeyBinding={handleUpdateKeyBinding}
          onResetKeyBindings={handleResetKeyBindings}
          onClose={() => setControlsOpen(false)}
        />
      )}

      {/* Global Online High-Score & Survival Time Leaderboard Modal */}
      {leaderboardOpen && (
        <LeaderboardModal
          open={leaderboardOpen}
          user={firebaseUser}
          authReady={authReady}
          bestScore={bestScore}
          bestSurvivalSeconds={bestSurvivalSeconds}
          highestUnlockedLevel={highestUnlockedLevel}
          pilotXp={pilotXp}
          selectedShip={activeShip}
          pilotCallsign={pilotCallsign}
          onUpdateCallsign={handleUpdateCallsign}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}

      {/* Daily Bounty & Special Operations Mission Dispatch Modal */}
      {dispatchOpen && (
        <MissionDispatchModal
          open={dispatchOpen}
          bountyBoard={bountyBoard}
          credits={credits}
          pilotXp={pilotXp}
          onClaim={handleClaimBounty}
          onReroll={handleRerollBounty}
          onDeployCampaign={handleStartCampaign}
          onClose={() => setDispatchOpen(false)}
        />
      )}

      {/* 30-Level Campaign Map & 6-Act Story Archive Modal */}
      {campaignOpen && (
        <CampaignModal
          open={campaignOpen}
          highestUnlockedLevel={highestUnlockedLevel}
          levelStars={levelStars}
          initialTab={campaignTab}
          onLaunchLevel={handleLaunchLevel}
          onClose={() => setCampaignOpen(false)}
        />
      )}

      {/* 100-Ship Starfighter Hangar & Emblem/Decal Studio Modal */}
      {hangarOpen && (
        <ShipHangarModal
          open={hangarOpen}
          credits={credits}
          selectedShip={activeShip}
          ownedShips={ownedShips}
          shipCustomizations={shipCustomizations}
          onSelectOrBuyShip={handleSelectOrBuyShip}
          onUpdateShipCustomization={handleUpdateShipCustomization}
          onResetShipCustomization={handleResetShipCustomization}
          onClose={() => setHangarOpen(false)}
        />
      )}

      {/* ALIEN CORE On-Device Neural AI Lab Modal */}
      {aiLabOpen && (
        <AiLabModal
          open={aiLabOpen}
          telemetry={hud?.telemetry ?? null}
          onResetMemory={handleResetAiMemory}
          onClose={() => setAiLabOpen(false)}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.phase !== 'title' && (
        <GameHud
          hud={hud}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onSetMusicEnabled={(enabled) => engineRef.current?.setMusicEnabled(enabled)}
          onSetMusicVolume={(vol) => engineRef.current?.setMusicVolume(vol)}
          onSetSfxVolume={(vol) => engineRef.current?.setSfxVolume(vol)}
          onPause={() => engineRef.current?.setPaused(true)}
          onRestart={() => engineRef.current?.startLevel(hud.level)}
          onToggleCameraMode={() => engineRef.current?.toggleCameraMode()}
          onCycleWingmanFormation={() => engineRef.current?.cycleWingmanFormation()}
          onLaunchMissiles={() => engineRef.current?.fireLockedMissiles()}
          onActivateOverdrive={() => engineRef.current?.activateOverdrive()}
          onTouchMove={(dir) => engineRef.current?.setTouchMove(dir)}
          onTouchFire={(firing) => engineRef.current?.setTouchFire(firing)}
        />
      )}

      {/* Pause Modal */}
      {hud && hud.phase === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.setPaused(false)}
          onOpenControls={() => setControlsOpen(true)}
          onRestart={() => engineRef.current?.startLevel(hud.level)}
          onMainMenu={() => {
            setRunSummary(null);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Between-Wave Orbital Armory, Ordnance & 100-Ship Hangar Modal */}
      {hud && hud.phase === 'armory' && (
        <ArmoryModal
          hud={hud}
          onBuyUpgrade={handleBuyUpgrade}
          onBuyOrdnance={handleBuyOrdnance}
          onSelectOrBuyShip={handleSelectOrBuyShip}
          onNextWave={() => engineRef.current?.proceedFromArmory()}
        />
      )}

      {/* Level Victory / Mission Failed Modal */}
      {hud && (hud.phase === 'victory' || hud.phase === 'gameover') && runSummary && (
        <EndRunModal
          summary={runSummary}
          leaderboardSyncStatus={leaderboardSyncStatus}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onNextLevel={
            hud.phase === 'victory' && runSummary.levelNumber < 30
              ? () => {
                  setRunSummary(null);
                  setLeaderboardSyncStatus('idle');
                  engineRef.current?.startLevel(runSummary.levelNumber + 1);
                }
              : undefined
          }
          onRetryLevel={() => {
            setRunSummary(null);
            setLeaderboardSyncStatus('idle');
            engineRef.current?.startLevel(runSummary.levelNumber);
          }}
          onMainMenu={() => {
            setRunSummary(null);
            setLeaderboardSyncStatus('idle');
            engineRef.current?.returnToTitle();
          }}
        />
      )}
    </div>
  );
}
