import { getCampaignLevel } from './campaign';
import {
  PLAYFIELD_HALF_WIDTH,
  type AlienStrategy,
  type CampaignLevelSpec,
  type EnemyClass,
  type EnemySpawnSpec,
  type FormationPattern,
  type WaveConfig,
} from './types';

function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function clampSlotX(x: number): number {
  return Math.max(-PLAYFIELD_HALF_WIDTH + 2.4, Math.min(PLAYFIELD_HALF_WIDTH - 2.4, x));
}

function pickFormationPattern(
  level: CampaignLevelSpec,
  waveNumber: number,
  strategy: AlienStrategy,
  rng: () => number,
): FormationPattern {
  const isFinalWave = waveNumber === level.waveCount;
  if (level.hasActBoss && isFinalWave) return 'COMMANDER_CITADEL';
  if (level.levelNumber === 1 && waveNumber === 1) return 'CLASSIC_GRID';
  if (isFinalWave && level.levelNumber % 5 === 3) return 'COMMANDER_VANGUARD';

  if (strategy === 'DIRECTION_TRAP' || strategy === 'PINCER_ENVELOPMENT') return 'TWIN_PINCER';
  if (strategy === 'ANTI_CAMP_PRESSURE') return 'V_WEDGE';
  if (strategy === 'EVASIVE_SCATTER') return 'ORBITAL_ARC';
  if (strategy === 'PREDICTIVE_SYNC' || strategy === 'APEX_OVERCLOCK') return 'DIAMOND_PHALANX';

  const pool: FormationPattern[] = ['CLASSIC_GRID', 'V_WEDGE', 'TWIN_PINCER', 'DIAMOND_PHALANX', 'ORBITAL_ARC'];
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

function hpForClass(enemyClass: EnemyClass, levelNumber: number, waveNumber: number, isBoss: boolean): number {
  const tierScale = Math.floor((levelNumber - 1) / 3);
  const waveScale = Math.floor((waveNumber - 1) / 2);
  if (isBoss) {
    return 98 + levelNumber * 9 + tierScale * 12;
  }
  if (enemyClass === 'commander') return 11 + tierScale * 3 + waveScale * 2;
  if (enemyClass === 'dodger') return 3 + Math.floor(tierScale * 1.05) + waveScale;
  return 3 + Math.floor(tierScale * 1.15) + waveScale;
}

function scoreForClass(enemyClass: EnemyClass, levelNumber: number, isBoss: boolean): number {
  const mult = 1 + (levelNumber - 1) * 0.06;
  if (isBoss) return Math.round(2800 * mult);
  if (enemyClass === 'commander') return Math.round(420 * mult);
  if (enemyClass === 'dodger') return Math.round(190 * mult);
  return Math.round(140 * mult);
}

// Rebalanced tighter per-kill credits so earning high-tier spaceships feels rewarding and strategic
function creditForClass(enemyClass: EnemyClass, levelNumber: number, isBoss: boolean): number {
  const actBonus = Math.floor((levelNumber - 1) / 5);
  if (isBoss) return 240 + actBonus * 75;
  if (enemyClass === 'commander') return 38 + actBonus * 9;
  if (enemyClass === 'dodger') return 14 + actBonus * 3;
  return 9 + actBonus * 2;
}

export function generateLevelWaveConfig(
  levelNumber: number,
  waveNumber: number,
  strategy: AlienStrategy,
  difficultyMultiplier: number,
  seedOffset = 0,
): WaveConfig {
  const level = getCampaignLevel(levelNumber);
  const rng = seededRandom(levelNumber * 12997 + waveNumber * 7919 + seedOffset * 131 + strategy.length * 37);
  const pattern = pickFormationPattern(level, waveNumber, strategy, rng);
  const isBossWave = level.hasActBoss && waveNumber === level.waveCount;
  const enemies: EnemySpawnSpec[] = [];

  let idCounter = 0;
  const addEnemy = (enemyClass: EnemyClass, slotX: number, slotZ: number, slotY = 0, isBoss = false) => {
    const hp = hpForClass(enemyClass, levelNumber, waveNumber, isBoss);
    enemies.push({
      id: `l${levelNumber}_w${waveNumber}_e${idCounter++}`,
      enemyClass,
      isBoss,
      slotX: clampSlotX(slotX),
      slotZ,
      slotY,
      hp,
      maxHp: hp,
      scoreValue: scoreForClass(enemyClass, levelNumber, isBoss),
      creditValue: creditForClass(enemyClass, levelNumber, isBoss),
    });
  };

  if (isBossWave) {
    // Act Boss Dreadnought + Heavy Adaptive Escort Wing (including twin sub-Commanders from Act III+)
    addEnemy('commander', 0, -17.5, 1.35, true);
    const escortPositions = [-14.2, -10.2, -6.2, -2.8, 2.8, 6.2, 10.2, 14.2];
    escortPositions.forEach((x, idx) => {
      const isSubCmd = levelNumber >= 15 && (idx === 1 || idx === 6);
      const cls: EnemyClass = isSubCmd ? 'commander' : idx === 2 || idx === 5 ? 'dodger' : 'hunter';
      addEnemy(cls, x, -11.2 - (idx % 2) * 3.0, isSubCmd ? 0.75 : 0.35, false);
    });
  } else if (pattern === 'CLASSIC_GRID') {
    const cols = levelNumber >= 6 ? 8 : 7;
    const rows = 3;
    const spacingX = cols === 8 ? 3.85 : 4.25;
    const spacingZ = 3.35;
    if (waveNumber >= 2 || levelNumber >= 2) {
      addEnemy('commander', 0, -22.2, 0.85);
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * spacingX;
        const z = -19.2 + r * spacingZ;
        const cls: EnemyClass = r === 0 ? 'dodger' : 'hunter';
        addEnemy(cls, x, z, (rows - 1 - r) * 0.25);
      }
    }
  } else if (pattern === 'COMMANDER_VANGUARD') {
    addEnemy('commander', -5.8, -19.5, 0.9);
    addEnemy('commander', 5.8, -19.5, 0.9);
    if (levelNumber >= 10) addEnemy('commander', 0, -22.2, 1.05);
    const wingXs = [-14.6, -11.0, -7.4, -3.6, 0, 3.6, 7.4, 11.0, 14.6];
    wingXs.forEach((x, i) => {
      addEnemy('hunter', x, -12.4 - (i % 2) * 2.2, 0.25);
    });
    [-11.5, -5.8, 0, 5.8, 11.5].forEach((x) => addEnemy('dodger', x, -16.2, 0.45));
  } else if (pattern === 'V_WEDGE') {
    addEnemy('commander', -3.6, -21.0, 0.85);
    addEnemy('commander', 3.6, -21.0, 0.85);
    for (let i = 1; i <= 5; i++) {
      const x = i * 3.1;
      const z = -20.5 + i * 2.2;
      addEnemy(i % 2 === 0 ? 'dodger' : 'hunter', -x, z, 0.28);
      addEnemy(i % 2 === 0 ? 'dodger' : 'hunter', x, z, 0.28);
    }
    [-7.0, -2.4, 2.4, 7.0].forEach((x, idx) => addEnemy(idx % 2 === 0 ? 'dodger' : 'hunter', x, -14.2, 0.4));
    [-4.2, 0, 4.2].forEach((x) => addEnemy('hunter', x, -10.8, 0.15));
  } else if (pattern === 'TWIN_PINCER') {
    addEnemy('commander', -4.2, -20.4, 0.85);
    addEnemy('commander', 4.2, -20.4, 0.85);
    const sideOffsets = [-14.8, -11.4, -8.0, -4.6, 4.6, 8.0, 11.4, 14.8];
    sideOffsets.forEach((x, i) => {
      const outer = Math.abs(x) > 10;
      addEnemy(outer ? 'hunter' : 'dodger', x, outer ? -10.8 : -14.0, 0.25);
      addEnemy(i % 2 === 0 ? 'hunter' : 'dodger', x * 0.86, -17.6, 0.5);
    });
  } else if (pattern === 'DIAMOND_PHALANX') {
    addEnemy('commander', 0, -17.8, 0.95);
    if (levelNumber >= 8) {
      addEnemy('commander', -7.2, -20.4, 0.85);
      addEnemy('commander', 7.2, -20.4, 0.85);
    }
    const ring: Array<{ x: number; z: number; c: EnemyClass }> = [
      { x: 0, z: -21.5, c: 'dodger' },
      { x: -4.4, z: -19.5, c: 'dodger' },
      { x: 4.4, z: -19.5, c: 'dodger' },
      { x: -8.8, z: -17.2, c: 'hunter' },
      { x: 8.8, z: -17.2, c: 'hunter' },
      { x: -13.2, z: -14.6, c: 'hunter' },
      { x: 13.2, z: -14.6, c: 'hunter' },
      { x: -9.2, z: -12.2, c: 'hunter' },
      { x: 9.2, z: -12.2, c: 'hunter' },
      { x: -4.6, z: -11.4, c: 'dodger' },
      { x: 4.6, z: -11.4, c: 'dodger' },
      { x: 0, z: -10.0, c: 'hunter' },
      { x: -14.8, z: -11.8, c: 'hunter' },
      { x: 14.8, z: -11.8, c: 'hunter' },
    ];
    ring.forEach((p) => addEnemy(p.c, p.x, p.z, 0.3));
  } else {
    addEnemy('commander', -5.2, -20.4, 0.85);
    addEnemy('commander', 5.2, -20.4, 0.85);
    const count = 15;
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const x = t * 15.6;
      const z = -11.0 - (1 - t * t) * 5.8;
      const cls: EnemyClass = Math.abs(t) > 0.5 ? 'dodger' : 'hunter';
      addEnemy(cls, x, z, (1 - Math.abs(t)) * 0.4);
    }
  }

  const waveTitles: Record<FormationPattern, string> = {
    CLASSIC_GRID: 'Orbital Vanguard Grid',
    V_WEDGE: 'Hunter Spearhead',
    TWIN_PINCER: 'Twin Flank Pincer',
    DIAMOND_PHALANX: 'Neural Diamond Phalanx',
    ORBITAL_ARC: 'Phase-Shift Crescent',
    COMMANDER_VANGUARD: 'Twin Commander Strike',
    COMMANDER_CITADEL: level.bossName,
  };

  const baseMarchSpeed = isBossWave ? 4.4 : 4.2 + (levelNumber - 1) * 0.12 + (waveNumber - 1) * 0.34;
  const baseFireInterval = isBossWave
    ? Math.max(0.46, 0.86 - levelNumber * 0.014)
    : Math.max(0.38, 1.06 - levelNumber * 0.022 - (waveNumber - 1) * 0.08);

  return {
    levelNumber,
    waveNumber,
    totalWavesInLevel: level.waveCount,
    title: waveTitles[pattern],
    pattern,
    isBossWave,
    bossName: level.bossName,
    enemies,
    marchSpeed: Number((baseMarchSpeed * (0.94 + difficultyMultiplier * 0.24)).toFixed(2)),
    fireInterval: Number((baseFireInterval / Math.max(0.75, difficultyMultiplier)).toFixed(2)),
  };
}
