import { PLAYER_Z } from './types';

export interface MissileLockCandidate {
  id: string;
  kind: 'enemy' | 'meteor';
  label: string;
  x: number;
  y: number;
  z: number;
  isBoss?: boolean;
  priorityBoost?: number;
}

export interface MissileLockEntry {
  id: string;
  kind: 'enemy' | 'meteor';
  label: string;
  x: number;
  y: number;
  z: number;
  progress: number; // 0..1 (1 = solid lock)
  locked: boolean;
  isBoss: boolean;
}

export interface MissileLockUpdateResult {
  locks: MissileLockEntry[];
  newlyLockedCount: number;
}

/**
 * Pure homing missile fire-control lock acquisition solver.
 * Tracks up to `maxLocks` (defaulting to a single high-priority target) forward threats
 * (enemies, bosses, and incoming meteors) with faster lock-on when holding Lock-Paint mode.
 */
export function acquireMissileLocks(params: {
  playerX: number;
  playerZ?: number;
  candidates: MissileLockCandidate[];
  previousLocks: Map<string, number>;
  maxLocks: number;
  painting: boolean;
  dt: number;
  instantLock?: boolean;
}): MissileLockUpdateResult {
  const playerZ = params.playerZ ?? PLAYER_Z;
  const maxLocks = Math.max(1, params.maxLocks);
  const dt = Math.max(0, Math.min(0.1, params.dt));
  const coneSlope = params.painting ? 1.65 : 1.08;
  const maxRange = params.painting ? 56 : 48;
  const lockChargeRate = params.painting ? 3.8 : 1.85;

  const scored: Array<{ c: MissileLockCandidate; score: number }> = [];

  for (let i = 0; i < params.candidates.length; i++) {
    const c = params.candidates[i];
    const forwardDist = playerZ - c.z;
    if (forwardDist < 2.2 || forwardDist > maxRange) continue;

    const lateralOffset = Math.abs(c.x - params.playerX);
    const maxLateralAtRange = 6.2 + forwardDist * coneSlope;
    if (lateralOffset > maxLateralAtRange) continue;

    const prevProgress = params.previousLocks.get(c.id) ?? 0;
    let score = lateralOffset * 1.45 + forwardDist * 0.42;

    if (c.isBoss) score -= 22;
    if (c.kind === 'meteor') {
      // Prioritize close meteors threatening the player corridor
      score -= lateralOffset < 6.5 ? 16 : 6;
    }
    if (c.priorityBoost) score -= c.priorityBoost;
    // Slight hysteresis so already-acquired locks don't jitter off target
    if (prevProgress >= 1) score -= 7.5;
    else if (prevProgress > 0.2) score -= 3.2;

    scored.push({ c, score });
  }

  scored.sort((a, b) => a.score - b.score);

  const selected = scored.slice(0, maxLocks);
  const locks: MissileLockEntry[] = [];
  let newlyLockedCount = 0;

  for (let i = 0; i < selected.length; i++) {
    const c = selected[i].c;
    const prev = params.previousLocks.get(c.id) ?? 0;
    // Slight stagger per slot so multi-locks chime sequentially
    const slotRate = lockChargeRate * (1 - i * 0.08);
    const nextProgress = params.instantLock ? 1 : Math.min(1, prev + dt * Math.max(0.9, slotRate));
    const wasLocked = prev >= 1;
    const locked = nextProgress >= 1;
    if (!wasLocked && locked) newlyLockedCount += 1;

    locks.push({
      id: c.id,
      kind: c.kind,
      label: c.label,
      x: c.x,
      y: c.y,
      z: c.z,
      progress: Number(nextProgress.toFixed(3)),
      locked,
      isBoss: Boolean(c.isBoss),
    });
  }

  return { locks, newlyLockedCount };
}

export interface HomingMissileKinematics {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  speed: number;
  targetId: string | null;
}

export interface HomingSteeringResult {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  yaw: number;
  pitch: number;
  targetId: string | null;
}

/**
 * Pure proportional-navigation homing missile steering step.
 * Launch phase (first 0.14s) flares cleanly off the wing pylon before snapping smoothly
 * onto its locked target (or re-acquiring the nearest valid threat if its target died mid-flight).
 */
export function steerHomingMissile(params: {
  missile: HomingMissileKinematics;
  targets: MissileLockCandidate[];
  dt: number;
  maxSpeed?: number;
  accel?: number;
  turnRateRadPerSec?: number;
}): HomingSteeringResult {
  const dt = Math.max(0.001, Math.min(0.08, params.dt));
  const maxSpeed = params.maxSpeed ?? 44;
  const accel = params.accel ?? 48;
  const turnRate = params.turnRateRadPerSec ?? 7.4;

  const m = params.missile;
  let target: MissileLockCandidate | null = null;

  if (m.targetId) {
    for (let i = 0; i < params.targets.length; i++) {
      if (params.targets[i].id === m.targetId) {
        target = params.targets[i];
        break;
      }
    }
  }

  // Automatic mid-flight re-acquisition if the primary locked target was destroyed
  if (!target && params.targets.length > 0) {
    let bestDistSq = Infinity;
    for (let i = 0; i < params.targets.length; i++) {
      const cand = params.targets[i];
      // Prefer targets ahead of or near the missile
      if (cand.z > m.z + 6) continue;
      const dx = cand.x - m.x;
      const dy = cand.y - m.y;
      const dz = cand.z - m.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        target = cand;
      }
    }
  }

  const nextSpeed = Math.min(maxSpeed, Math.max(14, m.speed + accel * dt));
  const curMag = Math.hypot(m.vx, m.vy, m.vz) || 1;
  let dirX = m.vx / curMag;
  let dirY = m.vy / curMag;
  let dirZ = m.vz / curMag;

  // After short 0.12s wing-separation flare, engage aggressive proportional homing
  if (target && m.age >= 0.12) {
    const dx = target.x - m.x;
    const dy = target.y - m.y;
    const dz = target.z - m.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    const desX = dx / dist;
    const desY = dy / dist;
    const desZ = dz / dist;

    // Tighten guidance authority as the missile closes in for crisp terminal impact
    const terminalBoost = dist < 10 ? 1.55 : 1.0;
    const blend = Math.min(1, turnRate * terminalBoost * dt);
    dirX += (desX - dirX) * blend;
    dirY += (desY - dirY) * blend;
    dirZ += (desZ - dirZ) * blend;

    const norm = Math.hypot(dirX, dirY, dirZ) || 1;
    dirX /= norm;
    dirY /= norm;
    dirZ /= norm;
  }

  const vx = dirX * nextSpeed;
  const vy = dirY * nextSpeed;
  const vz = dirZ * nextSpeed;
  const x = m.x + vx * dt;
  const y = m.y + vy * dt;
  const z = m.z + vz * dt;

  const horiz = Math.hypot(dirX, dirZ) || 0.001;
  const yaw = Math.atan2(-dirX, -dirZ);
  const pitch = Math.atan2(dirY, horiz);

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    speed: nextSpeed,
    yaw,
    pitch,
    targetId: target ? target.id : null,
  };
}

export interface SplashTarget {
  id: string;
  x: number;
  z: number;
}

export interface SplashHit {
  id: string;
  damage: number;
  dist: number;
}

/**
 * Pure AoE blast splash damage solver when a homing missile detonates.
 * Direct-hit target receives 100% damage; surrounding targets within `radius` receive radial falloff (55%..95%).
 */
export function computeMissileSplashHits(params: {
  impactX: number;
  impactZ: number;
  baseDamage: number;
  splashRadius: number;
  primaryTargetId: string | null;
  targets: SplashTarget[];
}): SplashHit[] {
  const hits: SplashHit[] = [];
  const r = Math.max(0.5, params.splashRadius);

  for (let i = 0; i < params.targets.length; i++) {
    const t = params.targets[i];
    const dist = Math.hypot(t.x - params.impactX, t.z - params.impactZ);
    if (t.id === params.primaryTargetId) {
      hits.push({
        id: t.id,
        damage: Number(params.baseDamage.toFixed(2)),
        dist: Number(dist.toFixed(2)),
      });
    } else if (dist <= r) {
      const falloff = 0.55 + 0.4 * (1 - dist / r);
      hits.push({
        id: t.id,
        damage: Number((params.baseDamage * falloff).toFixed(2)),
        dist: Number(dist.toFixed(2)),
      });
    }
  }

  return hits;
}
