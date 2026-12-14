import { PLAYFIELD_HALF_WIDTH, PLAYER_Z } from './types';

export type EnemyDiveState = 'formation' | 'windup' | 'diving' | 'returning';

export interface DiveStrafeInput {
  state: EnemyDiveState;
  timer: number;
  originX: number;
  originZ: number;
  formationX: number;
  formationZ: number;
  targetX: number;
  flankSide: -1 | 1;
  dt: number;
}

export interface DiveStrafeOutput {
  state: EnemyDiveState;
  timer: number;
  x: number;
  y: number;
  z: number;
  bankRoll: number;
  pitchTilt: number;
  shouldFireBurst: boolean;
}

const WINDUP_SEC = 0.46;
const DIVE_SEC = 1.42;
const RETURN_SEC = 1.05;

/**
 * Pure curved flanking dive-strafe kinematics for aggressive Hunter ships.
 * Lifecycle: windup (telegraph flare & climb) -> diving (sweeping flanking arc + mid-dive burst) -> returning (smooth rejoin).
 */
export function computeDiveStrafePose(input: DiveStrafeInput): DiveStrafeOutput {
  const dt = Math.max(0.001, Math.min(0.08, input.dt));
  let state: EnemyDiveState = input.state;
  let timer = input.timer + dt;
  let shouldFireBurst = false;

  if (state === 'windup') {
    const t = Math.min(1, timer / WINDUP_SEC);
    const x = input.originX + input.flankSide * Math.sin(t * Math.PI * 0.5) * 1.45;
    const z = input.originZ - Math.sin(t * Math.PI) * 1.1;
    const y = 0.35 + Math.sin(t * Math.PI) * 1.15;
    if (timer >= WINDUP_SEC) {
      state = 'diving';
      timer = 0;
    }
    return {
      state,
      timer,
      x: Math.max(-PLAYFIELD_HALF_WIDTH + 1.5, Math.min(PLAYFIELD_HALF_WIDTH - 1.5, x)),
      y,
      z,
      bankRoll: -input.flankSide * 0.55 * t,
      pitchTilt: -0.25 * t,
      shouldFireBurst: false,
    };
  }

  if (state === 'diving') {
    const prevT = Math.min(1, input.timer / DIVE_SEC);
    const t = Math.min(1, timer / DIVE_SEC);
    const apexZ = PLAYER_Z - 9.8; // Stays cleanly ahead of player lane so combat is fair & readable

    // Fire predictive burst right near the dive inflection curve
    if (prevT < 0.46 && t >= 0.46) {
      shouldFireBurst = true;
    }

    // Sweeping parabolic flank curve toward targetX then breaking laterally
    const arcX =
      input.originX +
      (input.targetX - input.originX) * Math.sin(t * Math.PI * 0.65) +
      input.flankSide * Math.sin(t * Math.PI) * 3.8;
    const diveDepth = Math.sin(t * Math.PI * 0.52);
    const z = input.originZ + (apexZ - input.originZ) * diveDepth;
    const y = 0.35 + (1 - diveDepth) * 0.7;

    if (timer >= DIVE_SEC) {
      state = 'returning';
      timer = 0;
    }

    return {
      state,
      timer,
      x: Math.max(-PLAYFIELD_HALF_WIDTH + 1.5, Math.min(PLAYFIELD_HALF_WIDTH - 1.5, arcX)),
      y,
      z,
      bankRoll: -input.flankSide * 0.72 * Math.cos(t * Math.PI * 0.5),
      pitchTilt: 0.34 * (1 - t * 0.6),
      shouldFireBurst,
    };
  }

  if (state === 'returning') {
    const t = Math.min(1, timer / RETURN_SEC);
    const ease = t * t * (3 - 2 * t);
    const startX = Math.max(
      -PLAYFIELD_HALF_WIDTH + 1.5,
      Math.min(PLAYFIELD_HALF_WIDTH - 1.5, input.targetX + input.flankSide * 1.4),
    );
    const startZ = PLAYER_Z - 9.8;
    const x = startX + (input.formationX - startX) * ease;
    const z = startZ + (input.formationZ - startZ) * ease;
    const y = 0.35 + Math.sin(t * Math.PI) * 0.9;

    if (timer >= RETURN_SEC) {
      state = 'formation';
      timer = 0;
    }

    return {
      state,
      timer,
      x: Math.max(-PLAYFIELD_HALF_WIDTH + 1.5, Math.min(PLAYFIELD_HALF_WIDTH - 1.5, x)),
      y,
      z,
      bankRoll: input.flankSide * 0.45 * (1 - ease),
      pitchTilt: -0.22 * (1 - ease),
      shouldFireBurst: false,
    };
  }

  return {
    state: 'formation',
    timer: 0,
    x: input.formationX,
    y: 0.35,
    z: input.formationZ,
    bankRoll: 0,
    pitchTilt: 0,
    shouldFireBurst: false,
  };
}

export interface TacticalShotVector {
  vx: number;
  vz: number;
}

/**
 * Commander tactical pincer containment volley:
 * Brackets the player's predicted horizontal strafe corridor with twin converging flank bolts
 * plus a center suppression bolt while leaving a crisp navigable escape gap.
 */
export function computePincerVolleyVectors(params: {
  shooterX: number;
  shooterZ: number;
  playerX: number;
  playerVx: number;
  projectileSpeed: number;
}): TacticalShotVector[] {
  const dz = Math.max(4, PLAYER_Z - params.shooterZ);
  const flightTime = dz / Math.max(10, params.projectileSpeed);
  const predictedX = Math.max(
    -PLAYFIELD_HALF_WIDTH + 1.2,
    Math.min(PLAYFIELD_HALF_WIDTH - 1.2, params.playerX + params.playerVx * Math.min(0.85, flightTime * 0.58)),
  );

  // Twin flanking pincer points spaced +-3.6 units around predicted lane + direct center threat
  const targets = [predictedX - 3.6, predictedX, predictedX + 3.6];
  return targets.map((tx) => {
    const dx = tx - params.shooterX;
    const len = Math.hypot(dx, dz) || 1;
    return {
      vx: Number(((dx / len) * params.projectileSpeed).toFixed(3)),
      vz: Number(((dz / len) * params.projectileSpeed).toFixed(3)),
    };
  });
}

/**
 * Dodger reactive counter-shot launched right after executing a sidestep evade.
 * Leads the player's current horizontal velocity slightly so evasions feel intelligently dangerous.
 */
export function computeDodgerCounterShot(params: {
  shooterX: number;
  shooterZ: number;
  playerX: number;
  playerVx: number;
  projectileSpeed: number;
}): TacticalShotVector {
  const dz = Math.max(4, PLAYER_Z - params.shooterZ);
  const flightTime = dz / Math.max(10, params.projectileSpeed);
  const aimX = Math.max(
    -PLAYFIELD_HALF_WIDTH + 1.2,
    Math.min(PLAYFIELD_HALF_WIDTH - 1.2, params.playerX + params.playerVx * Math.min(0.7, flightTime * 0.52)),
  );
  const dx = aimX - params.shooterX;
  const len = Math.hypot(dx, dz) || 1;
  return {
    vx: Number(((dx / len) * params.projectileSpeed).toFixed(3)),
    vz: Number(((dz / len) * params.projectileSpeed).toFixed(3)),
  };
}

/**
 * Evaluates whether a moving radar contact (meteor or diving enemy) has a projected
 * trajectory that threatens the player's corridor within the next ~2.4 seconds.
 */
export function projectRadarTrajectoryThreat(params: {
  contactX: number;
  contactZ: number;
  vx: number;
  vz: number;
  playerX: number;
  playerZ?: number;
  corridorHalfWidth?: number;
}): {
  threat: boolean;
  timeToImpactSec: number | null;
  projectedInterceptX: number;
} {
  const playerZ = params.playerZ ?? PLAYER_Z;
  const corridor = params.corridorHalfWidth ?? 4.2;

  // Must be ahead of player and closing (+vz moves toward PLAYER_Z)
  if (params.contactZ >= playerZ + 1.5 || params.vz <= 1.2) {
    return {
      threat: false,
      timeToImpactSec: null,
      projectedInterceptX: params.contactX,
    };
  }

  const timeToPlane = (playerZ - params.contactZ) / params.vz;
  const projectedX = params.contactX + params.vx * timeToPlane;
  const lateralMiss = Math.abs(projectedX - params.playerX);
  const threat = timeToPlane > 0 && timeToPlane <= 2.6 && lateralMiss <= corridor;

  return {
    threat,
    timeToImpactSec: Number(timeToPlane.toFixed(2)),
    projectedInterceptX: Number(projectedX.toFixed(2)),
  };
}
