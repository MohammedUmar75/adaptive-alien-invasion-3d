import {
  PLAYFIELD_HALF_WIDTH,
  type AdaptationStage,
  type AlienStrategy,
  type HunterFormationMode,
  type MoveBias,
  type NeuralWeights,
  type PlayerZone,
  type StoredTelemetryHistory,
  type StrategyModifiers,
  type TelemetrySnapshot,
} from './types';

export interface IncomingShotInfo {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

interface PositionSample {
  t: number;
  x: number;
  vx: number;
}

const STAGE_LABELS: Record<AdaptationStage, string> = {
  1: 'STAGE 1 · OBSERVING',
  2: 'STAGE 2 · PREDICTING',
  3: 'STAGE 3 · NEURAL SYNC',
};

const STRATEGY_META: Record<AlienStrategy, { label: string; defaultReason: string }> = {
  CLASSIC_MARCH: {
    label: 'Baseline Orbital Sweep',
    defaultReason: 'ALIEN CORE sampling initial pilot trajectories, lane preference, and railgun fire cadence.',
  },
  DIRECTION_TRAP: {
    label: 'Hunter Flank Trap',
    defaultReason: 'Directional drift habit logged. Hunters shifting formation ahead of your predicted travel flank.',
  },
  ANTI_CAMP_PRESSURE: {
    label: 'Convergent Zone Flush',
    defaultReason: 'Prolonged lane dwell detected. Hunters and Commanders concentrating fire onto your favored corridor.',
  },
  EVASIVE_SCATTER: {
    label: 'Phase-Weave Evasion',
    defaultReason: 'Rapid weapon cadence logged. Dodgers priming reactive phase-dashes while Hunters split formation.',
  },
  PINCER_ENVELOPMENT: {
    label: 'Twin Pincer Envelopment',
    defaultReason: 'Oscillating strafe rhythm decoded. Outer Hunter wings sealing both flanks to compress your center lane.',
  },
  PREDICTIVE_SYNC: {
    label: 'Commander Predictive Sync',
    defaultReason: 'Commanders broadcasting second-order kinematic intercepts to every Hunter across the formation.',
  },
  MERCY_CALIBRATION: {
    label: 'Adaptive Relief Calibration',
    defaultReason: 'Sustained hull stress detected. Opening formation corridors, easing volley speed, and boosting power-up drops.',
  },
  APEX_OVERCLOCK: {
    label: 'Apex Neural Overclock',
    defaultReason: 'Elite pilot telemetry confirmed. Full acceleration-weighted lead interception and synchronized dodger waves online.',
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class AlienCoreAI {
  private adaptationStage: AdaptationStage = 1;
  private strategy: AlienStrategy = 'CLASSIC_MARCH';
  private strategyReason = STRATEGY_META.CLASSIC_MARCH.defaultReason;

  // Rolling local player position & kinematic history (last 32 samples for Hunter prediction)
  private positionHistory: PositionSample[] = [];
  private lastSampleTime = -1;
  private emaPlayerVx = 0;
  private emaPlayerAx = 0;
  private prevPlayerVx = 0;
  private predictedPlayerX = 0;

  // Local zone & movement telemetry accumulators (on-device only)
  private leftTime = 0;
  private centerTime = 0;
  private rightTime = 0;
  private currentZone: PlayerZone = 'center';
  private zoneDwellSec = 0;
  private lastPlayerX = 0;

  private leftMoveTime = 0;
  private rightMoveTime = 0;
  private lastMoveSign = 0;
  private directionSwitches = 0;
  private recentSwitchTimestamps: number[] = [];

  private shotsFired = 0;
  private shotsHit = 0;
  private recentShotTimestamps: number[] = [];

  private survivalTime = 0;
  private avoidanceTime = 0;
  private timeSinceLastHit = 0;
  private enemiesDefeated = 0;
  private damageTaken = 0;
  private recentDamageWindow = 0;

  private currentLevel = 1;
  private levelBaseDifficulty = 0.88;
  private currentWave = 1;
  private currentHp = 5;
  private maxHp = 5;
  private currentScore = 0;

  private difficultyMultiplier = 1.0;
  private lastEvalTime = 0;
  private lastPersistTime = 0;
  private priorProfileBias: { zone: PlayerZone; dir: MoveBias } | null = null;
  private cachedModifiers: StrategyModifiers | null = null;

  public reset(priorHistory?: StoredTelemetryHistory, levelNumber = 1, levelBaseDifficulty = 0.88): void {
    this.adaptationStage = levelNumber >= 16 ? 2 : 1;
    this.strategy = 'CLASSIC_MARCH';
    this.strategyReason = STRATEGY_META.CLASSIC_MARCH.defaultReason;

    this.positionHistory = [];
    this.lastSampleTime = -1;
    this.emaPlayerVx = 0;
    this.emaPlayerAx = 0;
    this.prevPlayerVx = 0;
    this.predictedPlayerX = 0;

    this.leftTime = 0;
    this.centerTime = 0;
    this.rightTime = 0;
    this.currentZone = 'center';
    this.zoneDwellSec = 0;
    this.lastPlayerX = 0;

    this.leftMoveTime = 0;
    this.rightMoveTime = 0;
    this.lastMoveSign = 0;
    this.directionSwitches = 0;
    this.recentSwitchTimestamps = [];

    this.shotsFired = 0;
    this.shotsHit = 0;
    this.recentShotTimestamps = [];

    this.survivalTime = 0;
    this.avoidanceTime = 0;
    this.timeSinceLastHit = 0;
    this.enemiesDefeated = 0;
    this.damageTaken = 0;
    this.recentDamageWindow = 0;

    this.currentLevel = levelNumber;
    this.levelBaseDifficulty = levelBaseDifficulty;
    this.currentWave = 1;
    this.currentHp = 5;
    this.maxHp = 5;
    this.currentScore = 0;
    this.difficultyMultiplier = clamp(levelBaseDifficulty, 0.72, 1.55);
    this.lastEvalTime = 0;
    this.lastPersistTime = 0;
    this.cachedModifiers = null;

    if (priorHistory && priorHistory.samplesRecorded > 0) {
      this.priorProfileBias = {
        zone: priorHistory.lifetimeFavoredZone,
        dir: priorHistory.lifetimeFavoredDirection,
      };
    } else {
      this.priorProfileBias = null;
    }
  }

  public setWave(wave: number): void {
    this.currentWave = wave;
    this.evaluateAdaptation(true);
  }

  public recordShotFired(boltCount = 1): void {
    this.shotsFired += Math.max(1, boltCount);
    this.recentShotTimestamps.push(this.survivalTime);
  }

  public recordShotHit(): void {
    this.shotsHit += 1;
  }

  public recordEnemyDefeated(): void {
    this.enemiesDefeated += 1;
  }

  public recordPlayerDamaged(hp: number, maxHp: number): void {
    this.damageTaken += 1;
    this.recentDamageWindow = Math.min(4, this.recentDamageWindow + 1.25);
    this.timeSinceLastHit = 0;
    this.currentHp = hp;
    this.maxHp = maxHp;
    this.evaluateAdaptation(true);
  }

  public recordNearMissAvoidance(dt: number): void {
    this.avoidanceTime += dt;
  }

  public update(
    dt: number,
    playerX: number,
    playerVx: number,
    hp: number,
    maxHp: number,
    score: number,
  ): { strategyChanged: boolean; stageChanged: boolean; shouldPersistTelemetry: boolean } {
    const prevStrategy = this.strategy;
    const prevStage = this.adaptationStage;

    this.survivalTime += dt;
    this.timeSinceLastHit += dt;
    this.recentDamageWindow = Math.max(0, this.recentDamageWindow - dt * 0.14);
    this.currentHp = hp;
    this.maxHp = maxHp;
    this.currentScore = score;
    this.lastPlayerX = playerX;

    // Kinematic smoothing for Hunter velocity & acceleration lead prediction
    const alphaV = 1 - Math.exp(-6.2 * dt);
    const instantAx = dt > 0.001 ? clamp((playerVx - this.prevPlayerVx) / dt, -42, 42) : 0;
    this.prevPlayerVx = playerVx;
    this.emaPlayerVx = this.emaPlayerVx + (playerVx - this.emaPlayerVx) * alphaV;
    this.emaPlayerAx = this.emaPlayerAx + (instantAx - this.emaPlayerAx) * (1 - Math.exp(-3.4 * dt));

    // Record rolling position samples every ~0.16s for Hunter trend analysis
    if (this.survivalTime - this.lastSampleTime >= 0.16) {
      this.lastSampleTime = this.survivalTime;
      this.positionHistory.push({ t: this.survivalTime, x: playerX, vx: playerVx });
      if (this.positionHistory.length > 32) {
        this.positionHistory.shift();
      }
    }

    // Zone occupancy tracking (Left / Center / Right thirds)
    const third = PLAYFIELD_HALF_WIDTH * 0.36;
    const zone: PlayerZone = playerX < -third ? 'left' : playerX > third ? 'right' : 'center';
    if (zone === 'left') this.leftTime += dt;
    else if (zone === 'right') this.rightTime += dt;
    else this.centerTime += dt;

    if (zone === this.currentZone) {
      if (Math.abs(playerVx) < 3.0) {
        this.zoneDwellSec += dt;
      } else {
        this.zoneDwellSec = Math.max(0, this.zoneDwellSec - dt * 0.45);
      }
    } else {
      this.currentZone = zone;
      this.zoneDwellSec = 0;
    }

    // Movement direction & strafe cadence tracking
    const moveSign = playerVx > 1.2 ? 1 : playerVx < -1.2 ? -1 : 0;
    if (moveSign < 0) this.leftMoveTime += dt;
    else if (moveSign > 0) this.rightMoveTime += dt;

    if (moveSign !== 0 && this.lastMoveSign !== 0 && moveSign !== this.lastMoveSign) {
      this.directionSwitches += 1;
      this.recentSwitchTimestamps.push(this.survivalTime);
    }
    if (moveSign !== 0) {
      this.lastMoveSign = moveSign;
    }

    // Prune rolling 5s shot & strafe switch windows
    const cutoff = this.survivalTime - 5;
    while (this.recentShotTimestamps.length > 0 && this.recentShotTimestamps[0] < cutoff) {
      this.recentShotTimestamps.shift();
    }
    while (this.recentSwitchTimestamps.length > 0 && this.recentSwitchTimestamps[0] < cutoff) {
      this.recentSwitchTimestamps.shift();
    }

    // Update live Hunter lookahead prediction coordinate
    this.predictedPlayerX = this.predictHunterTargetX(playerX, 16, 19);

    // Periodically evaluate adaptation stage, strategy & difficulty
    if (this.survivalTime - this.lastEvalTime >= 0.75) {
      this.lastEvalTime = this.survivalTime;
      this.evaluateAdaptation(false);
    }

    let shouldPersistTelemetry = false;
    if (this.survivalTime - this.lastPersistTime >= 6.0) {
      this.lastPersistTime = this.survivalTime;
      shouldPersistTelemetry = true;
    }
    this.cachedModifiers = null;

    return {
      strategyChanged: this.strategy !== prevStrategy,
      stageChanged: this.adaptationStage !== prevStage,
      shouldPersistTelemetry,
    };
  }

  public getAccuracy(): number {
    if (this.shotsFired === 0) return 0;
    return clamp(this.shotsHit / this.shotsFired, 0, 1);
  }

  public getFireRatePerSec(): number {
    const windowSpan = Math.max(1.5, Math.min(5, this.survivalTime || 1.5));
    return this.recentShotTimestamps.length / windowSpan;
  }

  public getStrafeCadenceHz(): number {
    const windowSpan = Math.max(2.0, Math.min(5, this.survivalTime || 2.0));
    return this.recentSwitchTimestamps.length / windowSpan;
  }

  public getZoneShares(): { left: number; center: number; right: number } {
    const total = this.leftTime + this.centerTime + this.rightTime;
    if (total <= 0.01) return { left: 0.33, center: 0.34, right: 0.33 };
    return {
      left: Number((this.leftTime / total).toFixed(2)),
      center: Number((this.centerTime / total).toFixed(2)),
      right: Number((this.rightTime / total).toFixed(2)),
    };
  }

  public getFavoredZone(): PlayerZone {
    const total = this.leftTime + this.centerTime + this.rightTime;
    if (total < 1.5 && this.priorProfileBias) {
      return this.priorProfileBias.zone;
    }
    if (this.leftTime >= this.centerTime && this.leftTime >= this.rightTime) return 'left';
    if (this.rightTime >= this.centerTime && this.rightTime >= this.leftTime) return 'right';
    return 'center';
  }

  public getFavoredDirection(): MoveBias {
    const totalMove = this.leftMoveTime + this.rightMoveTime;
    if (totalMove < 1.0) {
      return this.priorProfileBias ? this.priorProfileBias.dir : 'balanced';
    }
    const ratio = (this.rightMoveTime - this.leftMoveTime) / totalMove;
    if (ratio > 0.25) return 'right';
    if (ratio < -0.25) return 'left';
    return 'balanced';
  }

  public getRecentTrendVelocity(): number {
    const len = this.positionHistory.length;
    if (len < 3) return this.emaPlayerVx;
    const oldest = this.positionHistory[Math.max(0, len - 8)];
    const newest = this.positionHistory[len - 1];
    const dt = newest.t - oldest.t;
    if (dt < 0.15) return this.emaPlayerVx;
    const regressionVx = (newest.x - oldest.x) / dt;
    return this.emaPlayerVx * 0.65 + regressionVx * 0.35;
  }

  public getPredictabilityIndex(): number {
    const totalTime = Math.max(1, this.leftTime + this.centerTime + this.rightTime);
    const maxZoneShare = Math.max(this.leftTime, this.centerTime, this.rightTime) / totalTime;
    const totalMove = Math.max(0.5, this.leftMoveTime + this.rightMoveTime);
    const dirImbalance = Math.abs(this.rightMoveTime - this.leftMoveTime) / totalMove;
    const lowSwitchPenalty = clamp(1 - this.directionSwitches / Math.max(4, this.survivalTime * 0.55), 0, 1);
    return clamp(maxZoneShare * 0.45 + dirImbalance * 0.35 + lowSwitchPenalty * 0.2, 0, 1);
  }

  public getNeuralWeights(): NeuralWeights {
    const stageFactor = this.adaptationStage === 1 ? 0.22 : this.adaptationStage === 2 ? 0.64 : 0.96;
    const totalMove = Math.max(0.5, this.leftMoveTime + this.rightMoveTime);
    const dirSkew = Math.abs(this.rightMoveTime - this.leftMoveTime) / totalMove;
    const fireIntensity = clamp(this.getFireRatePerSec() / 4.2, 0, 1);
    const dwellPressure = clamp(this.zoneDwellSec / 4.5, 0, 1);
    const predBoost = this.strategy === 'PREDICTIVE_SYNC' || this.strategy === 'APEX_OVERCLOCK' ? 0.25 : 0;

    return {
      flankWeight: Number(clamp((0.25 + dirSkew * 0.65) * stageFactor, 0.1, 1).toFixed(2)),
      predictionWeight: Number(clamp((0.3 + this.getPredictabilityIndex() * 0.55 + predBoost) * stageFactor, 0.15, 1).toFixed(2)),
      evasionWeight: Number(clamp((0.2 + fireIntensity * 0.72) * stageFactor, 0.1, 1).toFixed(2)),
      suppressionWeight: Number(clamp((0.18 + dwellPressure * 0.78) * stageFactor, 0.1, 1).toFixed(2)),
    };
  }

  private evaluateAdaptation(immediate: boolean): void {
    // Stage progression scales faster in higher campaign acts
    const levelBoost = this.currentLevel >= 21 ? 2 : this.currentLevel >= 11 ? 1 : 0;
    if (this.currentWave >= 3 || this.survivalTime >= 18 - levelBoost * 4 || this.enemiesDefeated >= 10) {
      this.adaptationStage = 3;
    } else if (
      this.currentLevel >= 16 ||
      this.currentWave >= 2 ||
      this.survivalTime >= 8 - levelBoost * 2 ||
      this.enemiesDefeated >= 4
    ) {
      this.adaptationStage = 2;
    } else {
      this.adaptationStage = 1;
    }

    // Adaptive Difficulty Controller anchored to current campaign level difficulty (Hardcore tactical tuning)
    const hpRatio = this.maxHp > 0 ? this.currentHp / this.maxHp : 1;
    const accuracy = this.getAccuracy();
    const killsPerMin = this.survivalTime > 4 ? (this.enemiesDefeated / this.survivalTime) * 60 : 12;

    let targetDiff = this.levelBaseDifficulty + (this.currentWave - 1) * 0.12;
    if (hpRatio <= 0.36 || this.recentDamageWindow >= 2.0) {
      targetDiff -= 0.26;
    } else if (hpRatio >= 0.78 && this.timeSinceLastHit > 8) {
      targetDiff += 0.2;
    }

    if (this.shotsFired >= 8) {
      if (accuracy >= 0.5) targetDiff += 0.18;
      else if (accuracy <= 0.22) targetDiff -= 0.1;
    }

    if (killsPerMin > 22) targetDiff += 0.16;
    else if (killsPerMin < 9 && this.survivalTime > 12) targetDiff -= 0.08;

    targetDiff = clamp(targetDiff, 0.72, 2.2);
    const blend = immediate ? 0.58 : 0.26;
    this.difficultyMultiplier = this.difficultyMultiplier + (targetDiff - this.difficultyMultiplier) * blend;
    this.cachedModifiers = null;

    // Strategy Selection
    if (this.adaptationStage === 1) {
      this.strategy = 'CLASSIC_MARCH';
      this.strategyReason = STRATEGY_META.CLASSIC_MARCH.defaultReason;
      return;
    }

    const fireRate = this.getFireRatePerSec();
    const strafeHz = this.getStrafeCadenceHz();
    const favoredDir = this.getFavoredDirection();
    const favoredZone = this.getFavoredZone();

    if (hpRatio <= 0.36 || (this.recentDamageWindow >= 2.1 && accuracy < 0.3)) {
      this.strategy = 'MERCY_CALIBRATION';
      this.strategyReason = `Hull at ${this.currentHp}/${this.maxHp} with recent hits. Lowering volley speed and opening escape lanes.`;
      return;
    }

    if (this.zoneDwellSec >= 3.0) {
      this.strategy = 'ANTI_CAMP_PRESSURE';
      this.strategyReason = `Prolonged dwell in ${favoredZone.toUpperCase()} sector (${this.zoneDwellSec.toFixed(0)}s). Hunters converging formation fire to flush lane.`;
      return;
    }

    if (favoredDir !== 'balanced') {
      this.strategy = 'DIRECTION_TRAP';
      this.strategyReason = `Detected ${favoredDir.toUpperCase()}-drift habit. Hunters shifting formation ahead of your predicted travel vector.`;
      return;
    }

    if (strafeHz >= 0.8 && this.currentLevel >= 5) {
      this.strategy = 'PINCER_ENVELOPMENT';
      this.strategyReason = `Rapid strafe rhythm (${strafeHz.toFixed(1)} Hz) decoded. Hunter wings sealing outer flanks into a twin pincer.`;
      return;
    }

    if (fireRate >= 2.7 || (this.shotsFired >= 10 && accuracy >= 0.52 && this.adaptationStage === 2)) {
      this.strategy = 'EVASIVE_SCATTER';
      this.strategyReason = `High weapon cadence (${fireRate.toFixed(1)}/s) logged. Dodgers weaving laterally while Hunters split into pincer lanes.`;
      return;
    }

    if (this.adaptationStage === 3 && this.currentLevel >= 9 && hpRatio >= 0.6 && accuracy >= 0.38) {
      this.strategy = this.currentLevel >= 16 ? 'APEX_OVERCLOCK' : 'PREDICTIVE_SYNC';
      this.strategyReason =
        this.strategy === 'APEX_OVERCLOCK'
          ? `Elite telemetry (${Math.round(accuracy * 100)}% acc, ${this.currentHp}/${this.maxHp} hull). Apex Neural Overclock engaged.`
          : `Commanders broadcasting live predicted X coordinates to all Hunters (${Math.round(accuracy * 100)}% accuracy tracked).`;
      return;
    }

    if (this.adaptationStage === 3 && hpRatio >= 0.72 && (this.timeSinceLastHit >= 10 || this.currentWave >= 2)) {
      this.strategy = 'APEX_OVERCLOCK';
      this.strategyReason = `Stage 3 Apex Neural Sync online at ${this.currentHp}/${this.maxHp} hull. Hunters locking acceleration-weighted intercepts.`;
      return;
    }

    this.strategy = this.adaptationStage === 3 ? 'PREDICTIVE_SYNC' : 'DIRECTION_TRAP';
    this.strategyReason = STRATEGY_META[this.strategy].defaultReason;
  }

  public getModifiers(): StrategyModifiers {
    if (this.cachedModifiers) {
      return this.cachedModifiers;
    }
    const diff = this.difficultyMultiplier;
    const stageFactor = this.adaptationStage === 1 ? 0.28 : this.adaptationStage === 2 ? 0.76 : 1.0;

    let formationBiasX = 0;
    let suppressTargetX: number | null = null;
    let hunterLeadFactor = 0.45 * stageFactor;
    let hunterFormationMode: HunterFormationMode = 'SWEEP';
    let hunterFormationShiftX = 0;
    let dodgerEvadeChance = 0.22 + 0.42 * stageFactor;
    let weaveAmplitude = this.adaptationStage === 1 ? 0.2 : 1.05 * stageFactor;
    let speedScale = diff * 1.08;
    let fireRateScale = diff * 1.14;
    let projectileSpeedScale = 1.05 + (diff - 0.85) * 0.42;
    let powerUpDropBoost = 0;
    let maxConcurrentAttackers = this.adaptationStage === 1 ? 3 : this.adaptationStage === 2 ? 5 : 7;
    let commanderSyncBoost = false;

    const trendVx = this.getRecentTrendVelocity();

    switch (this.strategy) {
      case 'CLASSIC_MARCH':
        hunterLeadFactor = 0.26;
        hunterFormationMode = 'SWEEP';
        dodgerEvadeChance = 0.16;
        weaveAmplitude = 0.15;
        speedScale = Math.min(1.22, diff * 1.08);
        fireRateScale = Math.min(1.18, diff * 1.08);
        maxConcurrentAttackers = 3;
        break;

      case 'DIRECTION_TRAP': {
        const dir = this.getFavoredDirection();
        const dirSign = dir === 'right' ? 1 : dir === 'left' ? -1 : trendVx >= 0 ? 1 : -1;
        formationBiasX = dirSign * 0.78;
        hunterFormationMode = 'FLANK_TRAP';
        hunterFormationShiftX = dirSign * 4.2;
        hunterLeadFactor = 1.18 * Math.max(0.76, stageFactor);
        dodgerEvadeChance = 0.52 + 0.24 * stageFactor;
        speedScale = diff * 1.16;
        fireRateScale = diff * 1.22;
        maxConcurrentAttackers = 6;
        break;
      }

      case 'ANTI_CAMP_PRESSURE':
        suppressTargetX = this.lastPlayerX;
        formationBiasX = clamp(this.lastPlayerX / PLAYFIELD_HALF_WIDTH, -0.86, 0.86);
        hunterFormationMode = 'CONVERGE';
        hunterFormationShiftX = clamp(this.lastPlayerX * 0.34, -4.5, 4.5);
        hunterLeadFactor = 0.96;
        fireRateScale = diff * 1.34;
        weaveAmplitude = 0.7;
        maxConcurrentAttackers = 7;
        break;

      case 'EVASIVE_SCATTER':
        hunterFormationMode = 'PINCER_LEAD';
        hunterFormationShiftX = clamp(trendVx * 0.28, -3.8, 3.8);
        dodgerEvadeChance = clamp(0.74 + 0.2 * stageFactor, 0.62, 0.94);
        weaveAmplitude = 2.15 * Math.max(0.8, stageFactor);
        speedScale = diff * 1.22;
        hunterLeadFactor = 0.92;
        maxConcurrentAttackers = 6;
        break;

      case 'PINCER_ENVELOPMENT':
        hunterFormationMode = 'PINCER_LEAD';
        hunterFormationShiftX = clamp(trendVx * 0.3, -4.2, 4.2);
        hunterLeadFactor = 1.14;
        dodgerEvadeChance = clamp(0.62 + 0.22 * stageFactor, 0.56, 0.9);
        weaveAmplitude = 1.4;
        speedScale = diff * 1.2;
        fireRateScale = diff * 1.28;
        maxConcurrentAttackers = 7;
        break;

      case 'PREDICTIVE_SYNC':
        hunterFormationMode = 'FLANK_TRAP';
        hunterFormationShiftX = clamp((this.predictedPlayerX - 0) * 0.28, -4.4, 4.4);
        hunterLeadFactor = 1.28;
        dodgerEvadeChance = 0.74;
        weaveAmplitude = 1.35;
        speedScale = diff * 1.22;
        fireRateScale = diff * 1.32;
        commanderSyncBoost = true;
        maxConcurrentAttackers = 8;
        break;

      case 'MERCY_CALIBRATION':
        hunterFormationMode = 'SWEEP';
        hunterFormationShiftX = 0;
        hunterLeadFactor = 0.22;
        dodgerEvadeChance = 0.16;
        weaveAmplitude = 0.25;
        speedScale = clamp(diff * 0.82, 0.74, 0.98);
        fireRateScale = clamp(diff * 0.78, 0.68, 0.94);
        projectileSpeedScale = 0.88;
        powerUpDropBoost = 0.24;
        maxConcurrentAttackers = 3;
        break;

      case 'APEX_OVERCLOCK':
        hunterFormationMode = 'PINCER_LEAD';
        hunterFormationShiftX = clamp(trendVx * 0.34, -4.5, 4.5);
        hunterLeadFactor = 1.35;
        dodgerEvadeChance = 0.84;
        weaveAmplitude = 1.65;
        speedScale = clamp(diff * 1.28, 1.12, 1.88);
        fireRateScale = clamp(diff * 1.36, 1.16, 1.94);
        projectileSpeedScale = clamp(1.22 * diff, 1.08, 1.56);
        commanderSyncBoost = true;
        maxConcurrentAttackers = 9;
        break;
    }

    const result: StrategyModifiers = {
      formationBiasX,
      suppressTargetX,
      hunterLeadFactor,
      hunterFormationMode,
      hunterFormationShiftX,
      dodgerEvadeChance,
      weaveAmplitude,
      speedScale: clamp(speedScale, 0.72, 1.88),
      fireRateScale: clamp(fireRateScale, 0.66, 1.95),
      projectileSpeedScale: clamp(projectileSpeedScale, 0.86, 1.58),
      powerUpDropBoost,
      maxConcurrentAttackers,
      commanderSyncBoost,
    };
    this.cachedModifiers = result;
    return result;
  }

  public predictHunterTargetX(
    playerX: number,
    distanceZ: number,
    projectileSpeed: number,
  ): number {
    const mods = this.getModifiers();
    const travelTime = clamp(Math.abs(distanceZ) / Math.max(6, projectileSpeed), 0.12, 1.35);
    const trendVx = this.getRecentTrendVelocity();
    const accelTerm = 0.24 * clamp(this.emaPlayerAx, -12, 12) * travelTime * travelTime;
    const predicted = playerX + (trendVx * travelTime + accelTerm) * mods.hunterLeadFactor;
    return clamp(predicted, -PLAYFIELD_HALF_WIDTH + 1.5, PLAYFIELD_HALF_WIDTH - 1.5);
  }

  public computeHunterSlotOffset(
    slotX: number,
    slotZ: number,
    playerX: number,
  ): { offsetX: number; offsetZ: number } {
    const mods = this.getModifiers();
    const predictedX = this.predictHunterTargetX(playerX, Math.max(6, 14.5 - slotZ), 19);

    switch (mods.hunterFormationMode) {
      case 'FLANK_TRAP': {
        const leadPull = (predictedX - slotX) * 0.27;
        return {
          offsetX: clamp(mods.hunterFormationShiftX + leadPull, -5.6, 5.6),
          offsetZ: Math.sign(slotX) === Math.sign(mods.hunterFormationShiftX) ? 1.85 : -0.6,
        };
      }
      case 'CONVERGE': {
        const convergePull = (predictedX - slotX) * 0.35;
        return {
          offsetX: clamp(convergePull, -5.4, 5.4),
          offsetZ: 1.25,
        };
      }
      case 'PINCER_LEAD': {
        const flankSide = slotX >= 0 ? 1 : -1;
        const jawTarget = predictedX + flankSide * 5.0;
        return {
          offsetX: clamp((jawTarget - slotX) * 0.3, -5.0, 5.0),
          offsetZ: Math.abs(slotX) > 6 ? 2.2 : -0.5,
        };
      }
      default:
        return { offsetX: 0, offsetZ: 0 };
    }
  }

  public computeDodgerEvadeDirection(
    dodgerX: number,
    dodgerZ: number,
    incomingShots: IncomingShotInfo[],
    randomRoll: number,
  ): -1 | 0 | 1 {
    const mods = this.getModifiers();
    if (randomRoll > mods.dodgerEvadeChance) return 0;

    let closestThreat: IncomingShotInfo | null = null;
    let closestDz = Infinity;

    for (let i = 0; i < incomingShots.length; i++) {
      const shot = incomingShots[i];
      if (shot.vz >= 0) continue;
      const dz = shot.z - dodgerZ;
      if (dz <= 0.4 || dz > 13.5) continue;

      const timeToImpact = dz / Math.abs(shot.vz);
      const projectedShotX = shot.x + shot.vx * timeToImpact;
      if (Math.abs(projectedShotX - dodgerX) < 1.9 && dz < closestDz) {
        closestDz = dz;
        closestThreat = shot;
      }
    }

    if (!closestThreat) return 0;

    const preferRight = closestThreat.x <= dodgerX;
    if (preferRight && dodgerX < PLAYFIELD_HALF_WIDTH - 3.0) return 1;
    if (!preferRight && dodgerX > -PLAYFIELD_HALF_WIDTH + 3.0) return -1;
    return dodgerX >= 0 ? -1 : 1;
  }

  public getSnapshot(): TelemetrySnapshot {
    const mods = this.getModifiers();
    return {
      adaptationStage: this.adaptationStage,
      stageLabel: STAGE_LABELS[this.adaptationStage],
      strategy: this.strategy,
      strategyLabel: STRATEGY_META[this.strategy].label,
      strategyReason: this.strategyReason,
      difficultyMultiplier: Number(this.difficultyMultiplier.toFixed(2)),
      accuracy: this.getAccuracy(),
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      fireRatePerSec: Number(this.getFireRatePerSec().toFixed(1)),
      favoredZone: this.getFavoredZone(),
      zoneShares: this.getZoneShares(),
      zoneDwellSec: Number(this.zoneDwellSec.toFixed(1)),
      favoredDirection: this.getFavoredDirection(),
      predictedPlayerX: Number(this.predictedPlayerX.toFixed(1)),
      hunterFormationMode: mods.hunterFormationMode,
      predictabilityIndex: Number(this.getPredictabilityIndex().toFixed(2)),
      strafeCadenceHz: Number(this.getStrafeCadenceHz().toFixed(2)),
      neuralWeights: this.getNeuralWeights(),
      survivalTime: Number(this.survivalTime.toFixed(1)),
      enemiesDefeated: this.enemiesDefeated,
      avoidanceTime: Number(this.avoidanceTime.toFixed(1)),
      hp: this.currentHp,
      maxHp: this.maxHp,
      wave: this.currentWave,
      level: this.currentLevel,
      score: this.currentScore,
      modifiers: mods,
    };
  }
}
