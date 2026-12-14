import type { EnemyClass, WingmanFormation } from './types';

export type WingmanSide = 'port' | 'starboard';

export interface WingmanTargetCandidate {
  id: string;
  x: number;
  z: number;
  vx?: number;
  hp: number;
  isBoss: boolean;
  enemyClass: EnemyClass;
}

export interface WingmanMeteorCandidate {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
}

export interface WingmanThreatShot {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export interface WingmanSelectedTarget {
  kind: 'enemy' | 'meteor';
  id: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export interface WingmanFormationMeta {
  id: WingmanFormation;
  label: string;
  shortTag: string;
  description: string;
  accentHex: string;
}

export const WINGMAN_FORMATION_ORDER: readonly WingmanFormation[] = [
  'ESCORT',
  'INTERCEPT',
  'DEFENSE',
];

export const WINGMAN_FORMATION_META: Record<WingmanFormation, WingmanFormationMeta> = {
  ESCORT: {
    id: 'ESCORT',
    label: 'ESCORT',
    shortTag: 'FLANK',
    description: 'Tight chevron wing formation providing balanced lane cover and meteor screening.',
    accentHex: '#34d399',
  },
  INTERCEPT: {
    id: 'INTERCEPT',
    label: 'INTERCEPT',
    shortTag: 'HUNTER',
    description: 'Forward spearhead formation breaking off to hunt bosses, commanders, and hunters.',
    accentHex: '#fbbf24',
  },
  DEFENSE: {
    id: 'DEFENSE',
    label: 'DEFENSE',
    shortTag: 'POINT-DEF',
    description: 'Forward protective screen prioritizing incoming flaming asteroids and close attackers.',
    accentHex: '#38bdf8',
  },
};

export const WINGMAN_ROSTER: readonly {
  side: WingmanSide;
  callsign: string;
  shortCode: string;
  accentHex: string;
  boltColorHex: number;
}[] = [
  {
    side: 'port',
    callsign: 'VIPER-2',
    shortCode: 'V-2',
    accentHex: '#34d399',
    boltColorHex: 0x34d399,
  },
  {
    side: 'starboard',
    callsign: 'SPECTRE-3',
    shortCode: 'S-3',
    accentHex: '#38bdf8',
    boltColorHex: 0x38bdf8,
  },
];

export function cycleWingmanFormation(current: WingmanFormation): WingmanFormation {
  const idx = WINGMAN_FORMATION_ORDER.indexOf(current);
  if (idx === -1) return 'ESCORT';
  return WINGMAN_FORMATION_ORDER[(idx + 1) % WINGMAN_FORMATION_ORDER.length];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes the desired world-space tactical anchor slot for a wingman given the
 * active squadron formation, player lane position, and current locked target.
 */
export function computeWingmanDesiredSlot(
  side: WingmanSide,
  formation: WingmanFormation,
  playerX: number,
  playerZ: number,
  targetX: number | null,
  playfieldHalfWidth: number,
): { x: number; z: number } {
  const sign = side === 'port' ? -1 : 1;
  const maxBound = Math.max(4, playfieldHalfWidth - 1.65);

  let desiredX = playerX + sign * 4.35;
  let desiredZ = playerZ + 1.1;

  if (formation === 'ESCORT') {
    desiredX = playerX + sign * 4.35;
    desiredZ = playerZ + 1.1;
    // Slight lean toward target without breaking clean chevron symmetry
    if (targetX !== null) {
      desiredX += clamp((targetX - desiredX) * 0.16, -1.15, 1.15);
    }
  } else if (formation === 'INTERCEPT') {
    desiredX = playerX + sign * 5.6;
    desiredZ = playerZ - 5.8;
    if (targetX !== null) {
      desiredX += clamp((targetX - desiredX) * 0.56, -4.4, 4.4);
    }
  } else {
    // DEFENSE: forward point-defense screen shielding the player's corridor
    desiredX = playerX + sign * 3.35;
    desiredZ = playerZ - 2.4;
    if (targetX !== null) {
      desiredX += clamp((targetX - desiredX) * 0.32, -2.0, 2.0);
    }
  }

  desiredX = clamp(desiredX, -maxBound, maxBound);

  // Prevent wingman from stacking directly on top of the player starfighter when hugging a wall
  if (Math.abs(desiredX - playerX) < 2.25 && Math.abs(desiredZ - playerZ) < 2.2) {
    const pushDir = playerX > 0 ? -1 : 1;
    desiredX = clamp(playerX + pushDir * 3.1, -maxBound, maxBound);
  }

  return {
    x: Number(desiredX.toFixed(3)),
    z: Number(desiredZ.toFixed(3)),
  };
}

/**
 * Selects the highest-priority hostile target (alien craft or incoming flaming asteroid meteor)
 * according to the active squadron formation policy and the wingman's flank assignment.
 */
export function selectWingmanTarget(
  wingmanX: number,
  wingmanZ: number,
  side: WingmanSide,
  formation: WingmanFormation,
  playerX: number,
  enemies: readonly WingmanTargetCandidate[],
  meteors: readonly WingmanMeteorCandidate[],
): WingmanSelectedTarget | null {
  const sign = side === 'port' ? -1 : 1;
  let best: WingmanSelectedTarget | null = null;
  let bestScore = Infinity;

  // Evaluate incoming asteroid meteors
  for (let i = 0; i < meteors.length; i++) {
    const m = meteors[i];
    if (m.z >= wingmanZ - 1.2 || m.z < -33) continue;

    const dz = Math.max(1, wingmanZ - m.z);
    const dxPlayer = Math.abs(m.x - playerX);
    const dxSelf = Math.abs(m.x - wingmanX);

    // Predict approximate impact X near player line
    const timeToPlayer = Math.max(0.05, dz / Math.max(8, m.vz));
    const impactX = m.x + m.vx * timeToPlayer;
    const playerThreatDist = Math.abs(impactX - playerX);

    let score = Infinity;
    if (formation === 'DEFENSE') {
      // Top priority: intercept any asteroid heading near player or wingmen
      score = -180 + dz * 1.6 + Math.min(playerThreatDist, dxSelf) * 2.2;
    } else if (formation === 'ESCORT') {
      // High priority when asteroid is close or threatening player's lane
      if (playerThreatDist < 7.5 || dxSelf < 5.5 || dz < 19) {
        score = -95 + dz * 2.1 + Math.min(playerThreatDist, dxSelf) * 2.4;
      } else {
        score = 22 + dz * 1.9 + dxSelf * 1.5;
      }
    } else {
      // INTERCEPT: only break off for meteors directly endangering the wingman or immediate player lane
      if (playerThreatDist < 4.8 && dz < 21) {
        score = -40 + dz * 2.4 + playerThreatDist * 2.5;
      }
    }

    if (score < bestScore) {
      bestScore = score;
      best = {
        kind: 'meteor',
        id: `meteor_${m.id}`,
        x: m.x,
        z: m.z,
        vx: m.vx,
        vz: m.vz,
      };
    }
  }

  // Evaluate active alien hostiles
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.hp <= 0 || e.z >= wingmanZ - 1.2) continue;

    const dz = Math.max(1, wingmanZ - e.z);
    const dxSelf = Math.abs(e.x - wingmanX);
    const dxPlayer = Math.abs(e.x - playerX);

    // Flank preference encourages port wingman to engage port-side hostiles and starboard to cover starboard
    const onPreferredFlank = (e.x - playerX) * sign >= -1.5;
    const flankBonus = onPreferredFlank ? -6.5 : 4.5;

    let priorityWeight = 0;
    if (formation === 'INTERCEPT') {
      if (e.isBoss) priorityWeight = -115;
      else if (e.enemyClass === 'commander') priorityWeight = -72;
      else if (e.enemyClass === 'hunter') priorityWeight = -46;
      else priorityWeight = -22;
    } else if (formation === 'DEFENSE') {
      // Prioritize lowest-Z enemies closest to breaching the player line
      priorityWeight = (e.isBoss ? -28 : -10) - Math.max(0, 20 - dz) * 3.2;
    } else {
      // ESCORT: balanced threat neutralization
      priorityWeight = e.isBoss ? -52 : e.enemyClass === 'commander' ? -30 : -14;
    }

    const score =
      priorityWeight +
      dz * (formation === 'DEFENSE' ? 2.4 : 1.15) +
      dxSelf * (formation === 'INTERCEPT' ? 1.1 : 1.75) +
      dxPlayer * 0.45 +
      flankBonus;

    if (score < bestScore) {
      bestScore = score;
      best = {
        kind: 'enemy',
        id: e.id,
        x: e.x,
        z: e.z,
        vx: e.vx ?? 0,
        vz: 0,
      };
    }
  }

  return best;
}

/**
 * Evaluates immediate lethal hazards (flaming asteroids & enemy projectiles) approaching the
 * wingman and computes a smooth lateral evasion impulse to steer clear.
 */
export function computeWingmanEvasionOffset(
  wingmanX: number,
  wingmanZ: number,
  meteors: readonly WingmanMeteorCandidate[],
  enemyShots: readonly WingmanThreatShot[],
  playfieldHalfWidth: number,
): { evadeOffsetX: number; isEvading: boolean } {
  let pushX = 0;
  let urgencyMax = 0;
  const maxBound = Math.max(4, playfieldHalfWidth - 1.65);

  const evaluateHazard = (
    hx: number,
    hz: number,
    hvx: number,
    hvz: number,
    clearanceRadius: number,
    weight: number,
  ): void => {
    if (hvz <= 0.5) return;
    const dz = wingmanZ - hz;
    if (dz < -1.8 || dz > 22) return;

    const tti = clamp(dz / hvz, 0, 1.05);
    const futureX = hx + hvx * tti;
    const dx = wingmanX - futureX;
    const absDx = Math.abs(dx);
    if (absDx >= clearanceRadius) return;

    const urgency = (1 - absDx / clearanceRadius) * (1 - clamp(dz / 24, 0, 0.72));
    if (urgency <= 0.05) return;

    // Pick evasion direction away from hazard, flipping if near playfield wall
    let dir = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) < 0.25) {
      dir = wingmanX > 0 ? -1 : 1;
    }
    if (wingmanX + dir * 3.4 > maxBound) dir = -1;
    if (wingmanX + dir * 3.4 < -maxBound) dir = 1;

    pushX += dir * urgency * weight;
    if (urgency > urgencyMax) urgencyMax = urgency;
  };

  for (let i = 0; i < meteors.length; i++) {
    const m = meteors[i];
    evaluateHazard(m.x, m.z, m.vx, m.vz, m.radius + 2.45, 5.2);
  }

  for (let i = 0; i < enemyShots.length; i++) {
    const s = enemyShots[i];
    evaluateHazard(s.x, s.z, s.vx, s.vz, 2.05, 3.1);
  }

  if (urgencyMax <= 0.08) {
    return { evadeOffsetX: 0, isEvading: false };
  }

  return {
    evadeOffsetX: Number(clamp(pushX, -5.2, 5.2).toFixed(3)),
    isEvading: true,
  };
}

/**
 * Computes first-order predictive lead velocity for a wingman plasma bolt fired toward
 * a moving enemy or high-velocity asteroid meteor.
 */
export function computeWingmanAimVelocity(
  wingmanX: number,
  wingmanZ: number,
  targetX: number,
  targetZ: number,
  targetVx: number,
  targetVz: number,
  boltSpeed = 48,
  maxLateralSpeed = 16,
): { vx: number; vz: number } {
  const dz = Math.max(2.5, wingmanZ - targetZ);
  const closingSpeed = Math.max(12, boltSpeed + Math.max(0, targetVz));
  const flightTime = clamp(dz / closingSpeed, 0.05, 1.2);
  const predictedX = targetX + targetVx * flightTime * 0.78;
  const dx = predictedX - wingmanX;

  const rawVx = dx / Math.max(0.12, dz / boltSpeed);
  const vx = clamp(rawVx, -maxLateralSpeed, maxLateralSpeed);
  const vzMag = Math.sqrt(Math.max(boltSpeed * boltSpeed * 0.65, boltSpeed * boltSpeed - vx * vx));

  return {
    vx: Number(vx.toFixed(3)),
    vz: Number((-vzMag).toFixed(3)),
  };
}
