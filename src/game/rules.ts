import { TOTAL_CAMPAIGN_LEVELS } from './types';
import type {
  BountyBoardState,
  BountyProgressDelta,
  ControlAction,
  KeyBindings,
  LocalProfile,
  MoveBias,
  OrdnanceKey,
  PlayerZone,
  ShipCustomization,
  ShipId,
  ShipSpec,
  StoredTelemetryHistory,
  UpgradeLevels,
} from './types';
import {
  applyBountyProgress,
  claimBountyReward,
  createInitialBountyBoard,
  ensureBountyBoardForDate,
  getLocalDateKey,
  rerollDailyBounty,
} from './bounties';
import { getPilotLevelFromXp } from './campaign';
import { isDefaultCustomization, sanitizeShipCustomization } from './customization';
import { getShipSpec, isValidShipId, SHIP_CATALOG, STARTER_SHIP_ID } from './ships';

export { getShipSpec, isValidShipId, SHIP_CATALOG, STARTER_SHIP_ID };

export const UPGRADE_MAX_LEVEL: Record<keyof UpgradeLevels, number> = {
  fireRate: 5,
  weaponPower: 5,
  laserBeam: 4,
  missilePod: 4,
  wingmen: 4,
  thrusters: 5,
  hull: 5,
  shieldCore: 4,
  overdriveAmp: 4,
};

// High-stakes Armory pricing so every upgrade & ordnance purchase is a strategic milestone
export const UPGRADE_BASE_COST: Record<keyof UpgradeLevels, number> = {
  fireRate: 680,
  weaponPower: 920,
  laserBeam: 1200,
  missilePod: 1040,
  wingmen: 960,
  thrusters: 600,
  hull: 780,
  shieldCore: 1080,
  overdriveAmp: 880,
};

export const ORDNANCE_COSTS: Record<OrdnanceKey, number> = {
  hull_patch: 480,
  shield_cell: 640,
  overdrive_core: 780,
};

export function getUpgradeCost(key: keyof UpgradeLevels, currentLevel: number): number {
  if (currentLevel >= UPGRADE_MAX_LEVEL[key]) return 0;
  return Math.round((UPGRADE_BASE_COST[key] * Math.pow(1.82, currentLevel)) / 10) * 10;
}

export function createEmptyUpgrades(): UpgradeLevels {
  return {
    fireRate: 0,
    weaponPower: 0,
    laserBeam: 0,
    missilePod: 0,
    wingmen: 0,
    thrusters: 0,
    hull: 0,
    shieldCore: 0,
    overdriveAmp: 0,
  };
}

export function getPlayerFireCooldown(
  upgrades: UpgradeLevels,
  ship: ShipSpec,
  rapidFireActive: boolean,
): number {
  const base = (0.26 - upgrades.fireRate * 0.028) / ship.fireRateMult;
  return Math.max(0.068, rapidFireActive ? base * 0.54 : base);
}

export function getPlayerBoltDamage(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return 1 + ship.damageBonus + Math.floor((upgrades.weaponPower + 1) / 2);
}

/**
 * Continuous Hyper-Ion Laser Beam damage per second when laserBeam >= 1.
 * Scales aggressively with beam tier, railgun overcharge, ship firepower, and Overdrive.
 */
export function getLaserBeamDps(
  upgrades: UpgradeLevels,
  ship: ShipSpec,
  overdriveActive: boolean,
  rapidFireActive: boolean,
): number {
  if (upgrades.laserBeam <= 0) return 0;
  const tierBase = 10.5 + (upgrades.laserBeam - 1) * 5.8;
  const synergyBonus = upgrades.weaponPower * 2.1 + ship.damageBonus * 2.4;
  const rapidMult = rapidFireActive ? 1.25 : 1.0;
  const overdriveMult = overdriveActive ? 1.6 : 1.0;
  return Number(((tierBase + synergyBonus) * rapidMult * overdriveMult).toFixed(2));
}

/**
 * Half-width (in world units) of the piercing continuous laser beam corridor.
 */
export function getLaserBeamHalfWidth(upgrades: UpgradeLevels, overdriveActive: boolean): number {
  if (upgrades.laserBeam <= 0) return 0;
  const base = 0.72 + (upgrades.laserBeam - 1) * 0.24;
  return Number((overdriveActive ? base * 1.38 : base).toFixed(3));
}

export function getPlayerMoveSpeed(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return (19.5 + upgrades.thrusters * 2.3) * ship.speedMult;
}

export function getPlayerMaxHp(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return ship.baseHp + upgrades.hull;
}

export function getOverdriveDuration(upgrades: UpgradeLevels): number {
  return 4.4 + upgrades.overdriveAmp * 1.05;
}

export function getOverdriveGainPerKill(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return Math.round((8.5 + upgrades.overdriveAmp * 3.0) * ship.overdriveChargeMult);
}

/**
 * Autonomous AI Wingmen tactical combat scaling (both wingmen deploy at Lv 0 and upgrade to Lv 4).
 */
export function getWingmanFireCooldown(upgrades: UpgradeLevels, overdriveActive: boolean): number {
  const base = Math.max(0.28, 0.62 - upgrades.wingmen * 0.08);
  return Number((overdriveActive ? base * 0.72 : base).toFixed(3));
}

export function getWingmanBoltDamage(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return Number((1.0 + upgrades.wingmen * 0.45 + ship.damageBonus * 0.25).toFixed(2));
}

export function getWingmanMaxHp(upgrades: UpgradeLevels): number {
  return 4 + upgrades.wingmen * 2;
}

export function getWingmanShotsPerSalvo(upgrades: UpgradeLevels): 1 | 2 {
  return upgrades.wingmen >= 2 ? 2 : 1;
}

/**
 * Seeker Homing Missile Pod scaling (always equipped with base lock-on missiles, upgrades Lv 0..4).
 */
export function getMissileMaxAmmo(upgrades: UpgradeLevels): number {
  return 6 + upgrades.missilePod * 2;
}

export function getMissileMaxLocks(_upgrades: UpgradeLevels): number {
  return 1;
}

export function getMissileDamage(upgrades: UpgradeLevels, ship: ShipSpec): number {
  return Number((5.5 + upgrades.missilePod * 2.2 + upgrades.weaponPower * 0.65 + ship.damageBonus * 0.85).toFixed(2));
}

export function getMissileSplashRadius(upgrades: UpgradeLevels): number {
  return Number((3.4 + upgrades.missilePod * 0.45).toFixed(2));
}

export function getMissileRechargeSeconds(upgrades: UpgradeLevels): number {
  return Number(Math.max(1.9, 3.8 - upgrades.missilePod * 0.42).toFixed(2));
}

export function calculateKillScore(baseValue: number, combo: number): { points: number; nextCombo: number } {
  const nextCombo = Math.min(18, combo + 1);
  const multiplier = 1 + (nextCombo - 1) * 0.14;
  return {
    points: Math.round(baseValue * multiplier),
    nextCombo,
  };
}

export function computeLevelStars(damageTaken: number, accuracy: number): number {
  if (damageTaken === 0 && accuracy >= 0.35) return 3;
  if (damageTaken <= 2) return 2;
  return 1;
}

export function checkCircleCollision2D(
  ax: number,
  az: number,
  ar: number,
  bx: number,
  bz: number,
  br: number,
): boolean {
  const dx = ax - bx;
  const dz = az - bz;
  const sumR = ar + br;
  return dx * dx + dz * dz <= sumR * sumR;
}

/**
 * Direct asteroid meteor collision inflicts 100% catastrophic hull loss.
 */
export const METEOR_IMPACT_DAMAGE_PCT = 100;

/**
 * Asteroids launch at maximum orbital impact velocity right from Level 1 Wave 1.
 */
export const METEOR_MAX_SPEED_Z = 24.5;
export const METEOR_MAX_LATERAL_SPEED = 4.6;

/**
 * Seconds between frequent flaming asteroid meteor hazards; tightens across the 30-level campaign.
 */
export function getMeteorSpawnInterval(levelNumber: number): number {
  const lvl = Math.max(1, Math.round(levelNumber));
  return Number(Math.max(1.15, 2.45 - (lvl - 1) * 0.048).toFixed(2));
}

/**
 * Hit points required for railguns or laser beams to shatter an incoming asteroid meteor.
 */
export function getMeteorMaxHp(radius: number, levelNumber: number): number {
  const lvl = Math.max(1, Math.round(levelNumber));
  return Math.max(3, Math.round(radius * 2.4 + (lvl - 1) * 0.14));
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  fire: 'Space',
  missileLock: 'KeyE',
  overdrive: 'KeyQ',
  cockpit: 'KeyV',
  wingmanOrder: 'KeyG',
  pause: 'KeyP',
  mute: 'KeyM',
};

const CONTROL_ACTIONS: readonly ControlAction[] = [
  'moveLeft',
  'moveRight',
  'fire',
  'missileLock',
  'overdrive',
  'cockpit',
  'wingmanOrder',
  'pause',
  'mute',
];

export function sanitizeKeyBindings(raw?: Partial<KeyBindings> | null): KeyBindings {
  const next: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  if (!raw || typeof raw !== 'object') return next;
  for (const action of CONTROL_ACTIONS) {
    const val = raw[action];
    if (typeof val === 'string' && val.length >= 1 && val.length <= 24 && /^[A-Za-z0-9]+$/.test(val)) {
      next[action] = val;
    }
  }
  return next;
}

export function formatKeyCodeLabel(code: string): string {
  if (code === 'Space') return 'SPACE';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'CTRL';
  if (code === 'Enter') return 'ENTER';
  if (code === 'Tab') return 'TAB';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  return code.toUpperCase();
}

const PROFILE_STORAGE_KEY = 'adaptive_alien_invasion_profile_v3';

const DEFAULT_TELEMETRY_HISTORY: StoredTelemetryHistory = {
  samplesRecorded: 0,
  lifetimeShotsFired: 0,
  lifetimeShotsHit: 0,
  lifetimeAvgAccuracy: 0,
  lifetimeAvgFireRate: 0,
  lifetimeFavoredZone: 'center',
  lifetimeFavoredDirection: 'balanced',
  lastUpdatedIso: '',
};

function createFreshProfile(): LocalProfile {
  return {
    bestScore: 0,
    bestSurvivalSeconds: 0,
    pilotCallsign: '',
    bankedCredits: 0,
    pilotXp: 0,
    highestUnlockedLevel: 1,
    levelStars: {},
    ownedShips: [STARTER_SHIP_ID],
    selectedShip: STARTER_SHIP_ID,
    shipCustomizations: {},
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
    totalRuns: 0,
    highestWave: 1,
    totalKills: 0,
    lastPlayedIso: '',
    telemetryHistory: { ...DEFAULT_TELEMETRY_HISTORY },
    bountyBoard: createInitialBountyBoard(getLocalDateKey(), 1),
  };
}

export function loadLocalProfile(): LocalProfile {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createFreshProfile();
    }
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) {
      return createFreshProfile();
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    const owned: ShipId[] = Array.isArray(parsed.ownedShips)
      ? Array.from(new Set(parsed.ownedShips.filter(isValidShipId)))
      : [STARTER_SHIP_ID];
    if (!owned.includes(STARTER_SHIP_ID)) owned.unshift(STARTER_SHIP_ID);

    const selected =
      isValidShipId(parsed.selectedShip) && owned.includes(parsed.selectedShip)
        ? parsed.selectedShip
        : STARTER_SHIP_ID;

    const highestUnlockedLevel =
      typeof parsed.highestUnlockedLevel === 'number'
        ? Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.round(parsed.highestUnlockedLevel)))
        : 1;

    const levelStars: Record<number, number> = {};
    if (parsed.levelStars && typeof parsed.levelStars === 'object') {
      for (const [k, v] of Object.entries(parsed.levelStars)) {
        const lvl = Number(k);
        if (Number.isInteger(lvl) && lvl >= 1 && lvl <= TOTAL_CAMPAIGN_LEVELS && typeof v === 'number') {
          levelStars[lvl] = Math.max(1, Math.min(3, Math.round(v)));
        }
      }
    }

    const th = parsed.telemetryHistory;
    const telemetryHistory: StoredTelemetryHistory = {
      samplesRecorded: typeof th?.samplesRecorded === 'number' ? th.samplesRecorded : 0,
      lifetimeShotsFired: typeof th?.lifetimeShotsFired === 'number' ? th.lifetimeShotsFired : 0,
      lifetimeShotsHit: typeof th?.lifetimeShotsHit === 'number' ? th.lifetimeShotsHit : 0,
      lifetimeAvgAccuracy: typeof th?.lifetimeAvgAccuracy === 'number' ? th.lifetimeAvgAccuracy : 0,
      lifetimeAvgFireRate: typeof th?.lifetimeAvgFireRate === 'number' ? th.lifetimeAvgFireRate : 0,
      lifetimeFavoredZone:
        th?.lifetimeFavoredZone === 'left' || th?.lifetimeFavoredZone === 'right' || th?.lifetimeFavoredZone === 'center'
          ? th.lifetimeFavoredZone
          : 'center',
      lifetimeFavoredDirection:
        th?.lifetimeFavoredDirection === 'left' ||
        th?.lifetimeFavoredDirection === 'right' ||
        th?.lifetimeFavoredDirection === 'balanced'
          ? th.lifetimeFavoredDirection
          : 'balanced',
      lastUpdatedIso: typeof th?.lastUpdatedIso === 'string' ? th.lastUpdatedIso : '',
    };

    const shipCustomizations: Record<ShipId, ShipCustomization> = {};
    if (parsed.shipCustomizations && typeof parsed.shipCustomizations === 'object') {
      for (const [sid, rawCustom] of Object.entries(parsed.shipCustomizations)) {
        if (isValidShipId(sid) && rawCustom && typeof rawCustom === 'object') {
          const clean = sanitizeShipCustomization(rawCustom as Partial<ShipCustomization>);
          if (!isDefaultCustomization(clean)) {
            shipCustomizations[sid] = clean;
          }
        }
      }
    }

    const pilotXp = typeof parsed.pilotXp === 'number' ? Math.max(0, Math.round(parsed.pilotXp)) : 0;
    const pilotLevel = getPilotLevelFromXp(pilotXp).pilotLevel;
    const bountyBoard = ensureBountyBoardForDate(parsed.bountyBoard, getLocalDateKey(), pilotLevel);

    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      bestSurvivalSeconds:
        typeof parsed.bestSurvivalSeconds === 'number' ? Math.max(0, Math.round(parsed.bestSurvivalSeconds)) : 0,
      pilotCallsign: typeof parsed.pilotCallsign === 'string' ? parsed.pilotCallsign.slice(0, 24) : '',
      bankedCredits: typeof parsed.bankedCredits === 'number' ? Math.max(0, Math.round(parsed.bankedCredits)) : 0,
      pilotXp,
      highestUnlockedLevel,
      levelStars,
      ownedShips: owned,
      selectedShip: selected,
      shipCustomizations,
      keyBindings: sanitizeKeyBindings(parsed.keyBindings),
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      highestWave: typeof parsed.highestWave === 'number' ? parsed.highestWave : 1,
      totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
      lastPlayedIso: typeof parsed.lastPlayedIso === 'string' ? parsed.lastPlayedIso : '',
      telemetryHistory,
      bountyBoard,
    };
  } catch {
    return createFreshProfile();
  }
}

export function persistLocalProfile(profile: LocalProfile): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    }
  } catch {
    // Ignore storage quota restrictions
  }
}

export function resetLocalAiTelemetry(): LocalProfile {
  const profile = loadLocalProfile();
  profile.telemetryHistory = { ...DEFAULT_TELEMETRY_HISTORY };
  persistLocalProfile(profile);
  return profile;
}

export function saveLocalTelemetrySample(sample: {
  shotsFired: number;
  shotsHit: number;
  fireRatePerSec: number;
  favoredZone: PlayerZone;
  favoredDirection: MoveBias;
}): StoredTelemetryHistory {
  const profile = loadLocalProfile();
  const prev = profile.telemetryHistory;
  const totalShots = prev.lifetimeShotsFired + Math.max(0, sample.shotsFired);
  const totalHits = prev.lifetimeShotsHit + Math.max(0, sample.shotsHit);
  const nextSamples = prev.samplesRecorded + 1;
  const blendedFireRate =
    prev.samplesRecorded === 0
      ? sample.fireRatePerSec
      : prev.lifetimeAvgFireRate * 0.72 + sample.fireRatePerSec * 0.28;

  const updatedHistory: StoredTelemetryHistory = {
    samplesRecorded: nextSamples,
    lifetimeShotsFired: totalShots,
    lifetimeShotsHit: totalHits,
    lifetimeAvgAccuracy: totalShots > 0 ? Number((totalHits / totalShots).toFixed(3)) : 0,
    lifetimeAvgFireRate: Number(blendedFireRate.toFixed(2)),
    lifetimeFavoredZone: sample.favoredZone,
    lifetimeFavoredDirection: sample.favoredDirection,
    lastUpdatedIso: new Date().toISOString(),
  };

  profile.telemetryHistory = updatedHistory;
  persistLocalProfile(profile);
  return updatedHistory;
}

export function saveLocalProfileRun(params: {
  score: number;
  survivalTime?: number;
  creditsEarned: number;
  xpEarned: number;
  levelNumber: number;
  clearedLevel: boolean;
  starsEarned: number;
  waveReached: number;
  kills: number;
  telemetrySample?: {
    shotsFired: number;
    shotsHit: number;
    fireRatePerSec: number;
    favoredZone: PlayerZone;
    favoredDirection: MoveBias;
  };
}): LocalProfile {
  const current = loadLocalProfile();
  const nextUnlocked = params.clearedLevel
    ? Math.min(TOTAL_CAMPAIGN_LEVELS, Math.max(current.highestUnlockedLevel, params.levelNumber + 1))
    : current.highestUnlockedLevel;

  const nextStars = { ...current.levelStars };
  if (params.clearedLevel) {
    nextStars[params.levelNumber] = Math.max(nextStars[params.levelNumber] ?? 0, params.starsEarned);
  }

  const updated: LocalProfile = {
    ...current,
    bestScore: Math.max(current.bestScore, Math.round(params.score)),
    bestSurvivalSeconds: Math.max(
      current.bestSurvivalSeconds,
      Math.round(params.survivalTime ?? 0),
    ),
    bankedCredits: Math.max(0, Math.round(current.bankedCredits + params.creditsEarned)),
    pilotXp: Math.max(0, Math.round(current.pilotXp + params.xpEarned)),
    highestUnlockedLevel: nextUnlocked,
    levelStars: nextStars,
    totalRuns: current.totalRuns + 1,
    highestWave: Math.max(current.highestWave, params.waveReached),
    totalKills: current.totalKills + params.kills,
    lastPlayedIso: new Date().toISOString(),
  };
  persistLocalProfile(updated);

  if (params.telemetrySample) {
    updated.telemetryHistory = saveLocalTelemetrySample(params.telemetrySample);
  }
  return updated;
}

export function saveKeyBindings(bindings: Partial<KeyBindings>): LocalProfile {
  const profile = loadLocalProfile();
  profile.keyBindings = sanitizeKeyBindings({ ...profile.keyBindings, ...bindings });
  persistLocalProfile(profile);
  return profile;
}

export function resetKeyBindings(): LocalProfile {
  const profile = loadLocalProfile();
  profile.keyBindings = { ...DEFAULT_KEY_BINDINGS };
  persistLocalProfile(profile);
  return profile;
}

export function savePilotCallsign(callsign: string): LocalProfile {
  const profile = loadLocalProfile();
  profile.pilotCallsign = callsign.trim().slice(0, 24);
  persistLocalProfile(profile);
  return profile;
}

export function purchaseAndSelectShip(shipId: ShipId, extraRunCredits = 0): {
  success: boolean;
  profile: LocalProfile;
  creditsSpentFromRun: number;
} {
  const spec = getShipSpec(shipId);
  const profile = loadLocalProfile();

  if (profile.ownedShips.includes(shipId)) {
    profile.selectedShip = shipId;
    persistLocalProfile(profile);
    return { success: true, profile, creditsSpentFromRun: 0 };
  }

  const totalAvailable = profile.bankedCredits + extraRunCredits;
  if (totalAvailable < spec.cost) {
    return { success: false, profile, creditsSpentFromRun: 0 };
  }

  let remainingCost = spec.cost;
  const fromBank = Math.min(profile.bankedCredits, remainingCost);
  profile.bankedCredits -= fromBank;
  remainingCost -= fromBank;

  profile.ownedShips = [...profile.ownedShips, shipId];
  profile.selectedShip = shipId;
  persistLocalProfile(profile);

  return {
    success: true,
    profile,
    creditsSpentFromRun: remainingCost,
  };
}

export function saveBountyBoardState(board: BountyBoardState): LocalProfile {
  const profile = loadLocalProfile();
  profile.bountyBoard = board;
  persistLocalProfile(profile);
  return profile;
}

export function recordBountyProgress(delta: BountyProgressDelta): {
  profile: LocalProfile;
  newlyCompleted: Array<{ title: string; creditReward: number; xpReward: number; kind: 'daily' | 'dispatch' }>;
} {
  const profile = loadLocalProfile();
  const { board, newlyCompleted } = applyBountyProgress(profile.bountyBoard, delta);
  profile.bountyBoard = board;
  persistLocalProfile(profile);
  return { profile, newlyCompleted };
}

export function claimBountyContract(contractId: string): {
  success: boolean;
  profile: LocalProfile;
  creditsAwarded: number;
  xpAwarded: number;
  claimedTitle: string | null;
} {
  const profile = loadLocalProfile();
  const res = claimBountyReward(profile.bountyBoard, contractId);
  if (!res.claimedTitle) {
    return {
      success: false,
      profile,
      creditsAwarded: 0,
      xpAwarded: 0,
      claimedTitle: null,
    };
  }
  profile.bountyBoard = res.board;
  profile.bankedCredits = Math.max(0, Math.round(profile.bankedCredits + res.creditsAwarded));
  profile.pilotXp = Math.max(0, Math.round(profile.pilotXp + res.xpAwarded));
  persistLocalProfile(profile);
  return {
    success: true,
    profile,
    creditsAwarded: res.creditsAwarded,
    xpAwarded: res.xpAwarded,
    claimedTitle: res.claimedTitle,
  };
}

export function rerollDailyBountyContract(contractId: string): {
  success: boolean;
  profile: LocalProfile;
} {
  const profile = loadLocalProfile();
  const pilotLevel = getPilotLevelFromXp(profile.pilotXp).pilotLevel;
  const res = rerollDailyBounty(profile.bountyBoard, contractId, pilotLevel);
  if (!res.rerolled) {
    return { success: false, profile };
  }
  profile.bountyBoard = res.board;
  persistLocalProfile(profile);
  return { success: true, profile };
}

export function saveShipCustomization(
  shipId: ShipId,
  customization: Partial<ShipCustomization>,
): { success: boolean; profile: LocalProfile } {
  const profile = loadLocalProfile();
  if (!isValidShipId(shipId) || !profile.ownedShips.includes(shipId)) {
    return { success: false, profile };
  }
  const clean = sanitizeShipCustomization(customization);
  const nextCustomizations = { ...profile.shipCustomizations };
  if (isDefaultCustomization(clean)) {
    delete nextCustomizations[shipId];
  } else {
    nextCustomizations[shipId] = clean;
  }
  profile.shipCustomizations = nextCustomizations;
  persistLocalProfile(profile);
  return { success: true, profile };
}

export function resetShipCustomization(shipId: ShipId): {
  success: boolean;
  profile: LocalProfile;
} {
  const profile = loadLocalProfile();
  if (!isValidShipId(shipId)) {
    return { success: false, profile };
  }
  if (profile.shipCustomizations[shipId]) {
    const nextCustomizations = { ...profile.shipCustomizations };
    delete nextCustomizations[shipId];
    profile.shipCustomizations = nextCustomizations;
    persistLocalProfile(profile);
  }
  return { success: true, profile };
}
