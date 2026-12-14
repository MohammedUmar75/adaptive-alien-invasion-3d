import test from 'node:test';
import assert from 'node:assert/strict';
import { AlienCoreAI } from './alienCore';
import {
  GAMEPLAY_MUSIC_URL,
  MAIN_MENU_MUSIC_URL,
  resolveMusicMood,
  shouldPlayGameplayTrack,
  shouldPlayMainMenuTrack,
} from './audio';
import {
  applyBountyProgress,
  claimBountyReward,
  countClaimableRewards,
  createInitialBountyBoard,
  DAILY_SWEEP_BONUS_CREDITS,
  DAILY_SWEEP_BONUS_XP,
  ensureBountyBoardForDate,
  isDailySweepReady,
  rerollDailyBounty,
} from './bounties';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_LEVELS,
  getCampaignLevel,
  getPilotLevelFromXp,
} from './campaign';
import {
  DECAL_CATALOG,
  EMBLEM_CATALOG,
  hasActiveDecalArtwork,
  PAINT_PRESETS,
  resolveShipPalette,
  sanitizeCallsign,
  sanitizeShipCustomization,
} from './customization';
import {
  computeDiveStrafePose,
  computeDodgerCounterShot,
  computePincerVolleyVectors,
  projectRadarTrajectoryThreat,
} from './combatTactics';
import {
  acquireMissileLocks,
  computeMissileSplashHits,
  steerHomingMissile,
} from './missiles';
import {
  calculateKillScore,
  checkCircleCollision2D,
  computeLevelStars,
  createEmptyUpgrades,
  DEFAULT_KEY_BINDINGS,
  formatKeyCodeLabel,
  getLaserBeamDps,
  getLaserBeamHalfWidth,
  getMeteorMaxHp,
  getMeteorSpawnInterval,
  getMissileDamage,
  getMissileMaxAmmo,
  getMissileMaxLocks,
  getMissileRechargeSeconds,
  getMissileSplashRadius,
  getPlayerBoltDamage,
  getPlayerFireCooldown,
  getPlayerMaxHp,
  getPlayerMoveSpeed,
  getShipSpec,
  getUpgradeCost,
  getWingmanBoltDamage,
  getWingmanFireCooldown,
  getWingmanMaxHp,
  getWingmanShotsPerSalvo,
  METEOR_IMPACT_DAMAGE_PCT,
  METEOR_MAX_LATERAL_SPEED,
  METEOR_MAX_SPEED_Z,
  ORDNANCE_COSTS,
  sanitizeKeyBindings,
  SHIP_CATALOG,
  STARTER_SHIP_ID,
} from './rules';
import {
  PLAYFIELD_HALF_WIDTH,
  PLAYER_Z,
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_SHIPS,
} from './types';
import {
  computeWingmanAimVelocity,
  computeWingmanDesiredSlot,
  computeWingmanEvasionOffset,
  cycleWingmanFormation,
  selectWingmanTarget,
  WINGMAN_ROSTER,
} from './wingmen';
import { generateLevelWaveConfig } from './waveGenerator';

test('100-ship fleet catalog has 100 unique starfighters scaling from 0 CR to 2,800,000 CR', () => {
  assert.equal(TOTAL_SHIPS, 100);
  assert.equal(SHIP_CATALOG.length, 100);

  const ids = new Set(SHIP_CATALOG.map((s) => s.id));
  const names = new Set(SHIP_CATALOG.map((s) => s.name));
  assert.equal(ids.size, 100, 'Every spaceship must have a unique ID');
  assert.equal(names.size, 100, 'Every spaceship must have a unique name');

  const starter = getShipSpec(STARTER_SHIP_ID);
  assert.equal(starter.index, 1);
  assert.equal(starter.name, 'Starhawk Vanguard');
  assert.equal(starter.cost, 0);

  const ship100 = SHIP_CATALOG[99];
  assert.equal(ship100.index, 100);
  assert.equal(ship100.name, 'Sovereign Eternity Prime');
  assert.equal(ship100.tier, 10);
  assert.equal(ship100.cost, 2_800_000);
  assert.ok(ship100.baseHp > starter.baseHp);
  assert.ok(ship100.damageBonus > starter.damageBonus);

  // Every ship has a rich iconic name with zero legacy MK-I boilerplate
  for (const s of SHIP_CATALOG) {
    assert.ok(!/MK-I/i.test(s.name), `Legacy placeholder name found: ${s.name}`);
  }

  // Prices increase monotonically across the 100-ship progression ladder
  for (let i = 1; i < SHIP_CATALOG.length; i++) {
    assert.ok(
      SHIP_CATALOG[i].cost > SHIP_CATALOG[i - 1].cost,
      `Expected ship #${i + 1} cost (${SHIP_CATALOG[i].cost}) > ship #${i} cost (${SHIP_CATALOG[i - 1].cost})`,
    );
  }
});

test('30-level, 6-act story campaign has full briefings, debriefings, and 6 Act Bosses', () => {
  assert.equal(TOTAL_CAMPAIGN_LEVELS, 30);
  assert.equal(CAMPAIGN_ACTS.length, 6);
  assert.equal(CAMPAIGN_LEVELS.length, 30);

  const bossLevels: number[] = [];
  for (const level of CAMPAIGN_LEVELS) {
    assert.ok(level.storyBriefing.length > 60, `Level ${level.levelNumber} briefing should be rich`);
    assert.ok(level.storyDebriefing.length > 60, `Level ${level.levelNumber} debriefing should be rich`);
    assert.ok(level.waveCount >= 2 && level.waveCount <= 4);
    if (level.hasActBoss) bossLevels.push(level.levelNumber);

    // Verify procedural wave generation across every level's final wave
    const waveCfg = generateLevelWaveConfig(
      level.levelNumber,
      level.waveCount,
      'DIRECTION_TRAP',
      1.1,
    );
    assert.ok(waveCfg.enemies.length >= 6);
    assert.equal(waveCfg.isBossWave, level.hasActBoss);
    for (const enemy of waveCfg.enemies) {
      assert.ok(
        Math.abs(enemy.slotX) <= PLAYFIELD_HALF_WIDTH - 2,
        `Enemy ${enemy.id} out of bounds: ${enemy.slotX}`,
      );
      assert.ok(enemy.creditValue >= 8);
    }
  }

  assert.deepEqual(bossLevels, [5, 10, 15, 20, 25, 30]);
  assert.equal(getCampaignLevel(30).bossName, 'ALIEN CORE PRIME · OMEGA');
});

test('AlienCoreAI adapts across strategies, tracks neural weights, and leads Hunter formations', () => {
  const ai = new AlienCoreAI();
  ai.reset(undefined, 1, 0.88);
  ai.setWave(1);

  assert.equal(ai.getSnapshot().adaptationStage, 1);
  assert.equal(ai.getSnapshot().strategy, 'CLASSIC_MARCH');

  // High-level rightward strafing on Wave 3 triggers Stage 3 + DIRECTION_TRAP + FLANK_TRAP
  ai.reset(undefined, 10, 1.12);
  ai.setWave(3);
  for (let i = 0; i < 22; i++) {
    ai.update(0.25, -8 + i * 0.85, 9.2, 5, 5, 1400);
  }

  const snap = ai.getSnapshot();
  assert.equal(snap.adaptationStage, 3);
  assert.equal(snap.favoredDirection, 'right');
  assert.equal(snap.strategy, 'DIRECTION_TRAP');
  assert.equal(snap.hunterFormationMode, 'FLANK_TRAP');
  assert.ok(snap.modifiers.hunterLeadFactor > 0.85);

  const weights = snap.neuralWeights;
  for (const val of [weights.flankWeight, weights.predictionWeight, weights.evasionWeight, weights.suppressionWeight]) {
    assert.ok(val >= 0 && val <= 1, `Neural weight out of [0,1]: ${val}`);
  }

  const predictedX = ai.predictHunterTargetX(4.0, 20, 19);
  assert.ok(predictedX > 5.0, `Expected Hunter prediction (${predictedX}) ahead of x=4.0`);
});

test('AlienCoreAI detects lane camping (ANTI_CAMP_PRESSURE) and struggling pilots (MERCY_CALIBRATION)', () => {
  const campAi = new AlienCoreAI();
  campAi.reset(undefined, 8, 1.08);
  campAi.setWave(2);

  for (let i = 0; i < 24; i++) {
    campAi.update(0.25, -13.5, 0, 5, 5, 700);
  }
  const campSnap = campAi.getSnapshot();
  assert.equal(campSnap.favoredZone, 'left');
  assert.equal(campSnap.strategy, 'ANTI_CAMP_PRESSURE');
  assert.equal(campSnap.hunterFormationMode, 'CONVERGE');

  const mercyAi = new AlienCoreAI();
  mercyAi.reset(undefined, 2, 0.92);
  mercyAi.setWave(2);
  mercyAi.recordPlayerDamaged(2, 5);
  mercyAi.recordPlayerDamaged(1, 5);
  mercyAi.update(1.0, 0, 0, 1, 5, 300);

  const mercySnap = mercyAi.getSnapshot();
  assert.equal(mercySnap.strategy, 'MERCY_CALIBRATION');
  assert.ok(mercySnap.difficultyMultiplier < 1.0);
  assert.ok(mercySnap.modifiers.powerUpDropBoost >= 0.2);
});

test('Rebalanced higher Armory/Ordnance prices, Pilot XP ranks, stars, and ship stat scaling', () => {
  const starter = getShipSpec(STARTER_SHIP_ID);
  const baseUp = createEmptyUpgrades();
  const upgraded = { ...baseUp, fireRate: 3, weaponPower: 3, thrusters: 3, hull: 3 };

  assert.ok(getPlayerFireCooldown(upgraded, starter, false) < getPlayerFireCooldown(baseUp, starter, false));
  assert.ok(getPlayerBoltDamage(upgraded, starter) > getPlayerBoltDamage(baseUp, starter));
  assert.ok(getPlayerMoveSpeed(upgraded, starter) > getPlayerMoveSpeed(baseUp, starter));
  assert.equal(getPlayerMaxHp(upgraded, starter), starter.baseHp + 3);

  assert.ok(getUpgradeCost('weaponPower', 0) >= 850);
  assert.ok(getUpgradeCost('laserBeam', 0) >= 1200);
  assert.ok(getUpgradeCost('weaponPower', 3) > getUpgradeCost('weaponPower', 1));
  assert.ok(ORDNANCE_COSTS.hull_patch >= 450);
  assert.ok(ORDNANCE_COSTS.overdrive_core > ORDNANCE_COSTS.shield_cell);

  assert.equal(computeLevelStars(0, 0.52), 3);
  assert.equal(computeLevelStars(2, 0.4), 2);
  assert.equal(computeLevelStars(4, 0.2), 1);

  const rookie = getPilotLevelFromXp(0);
  const veteran = getPilotLevelFromXp(4500);
  assert.equal(rookie.pilotLevel, 1);
  assert.ok(veteran.pilotLevel > rookie.pilotLevel);

  const k1 = calculateKillScore(160, 0);
  const k2 = calculateKillScore(160, 5);
  assert.equal(k1.points, 160);
  assert.ok(k2.points > 160);
  assert.equal(checkCircleCollision2D(0, 0, 1, 1.5, 0, 1), true);
  assert.equal(checkCircleCollision2D(0, 0, 1, 3.0, 0, 1), false);
});

test('Adaptive soundtrack mood resolver transitions across Title, Combat, Hunter, Overdrive, and Boss', () => {
  assert.equal(
    resolveMusicMood({ phase: 'title', bossActive: false, overdriveActive: false, adaptationStage: 1, hunterFormationMode: 'SWEEP' }),
    'title',
  );
  assert.equal(
    resolveMusicMood({ phase: 'playing', bossActive: false, overdriveActive: false, adaptationStage: 1, hunterFormationMode: 'SWEEP' }),
    'combat',
  );
  assert.equal(
    resolveMusicMood({ phase: 'playing', bossActive: false, overdriveActive: false, adaptationStage: 2, hunterFormationMode: 'FLANK_TRAP' }),
    'hunter',
  );
  assert.equal(
    resolveMusicMood({ phase: 'playing', bossActive: false, overdriveActive: true, adaptationStage: 3, hunterFormationMode: 'CONVERGE' }),
    'overdrive',
  );
  assert.equal(
    resolveMusicMood({ phase: 'playing', bossActive: true, overdriveActive: true, adaptationStage: 3, hunterFormationMode: 'CONVERGE' }),
    'boss',
  );
});

test('Multi-bolt weapon salvos report accurate 0-100% hit rates without exceeding 1.0', () => {
  const ai = new AlienCoreAI();
  ai.reset(undefined, 1, 1.0);
  ai.recordShotFired(4);
  ai.recordShotHit();
  ai.recordShotHit();
  ai.update(0.1, 0, 0, 5, 5, 200);
  const snap = ai.getSnapshot();
  assert.equal(snap.shotsFired, 4);
  assert.equal(snap.shotsHit, 2);
  assert.equal(snap.accuracy, 0.5);

  // Even if extra hits occur (e.g., splash/pierce), accuracy never exceeds 1.0
  ai.recordShotHit();
  ai.recordShotHit();
  ai.recordShotHit();
  ai.update(0.1, 0, 0, 5, 5, 400);
  assert.ok(ai.getSnapshot().accuracy <= 1.0);
});

test('Continuous Hyper-Ion Laser Beam upgrade scales DPS, beam corridor width, and Overdrive synergy', () => {
  const starter = getShipSpec(STARTER_SHIP_ID);
  const baseUp = createEmptyUpgrades();

  assert.equal(getLaserBeamDps(baseUp, starter, false, false), 0);
  assert.equal(getLaserBeamHalfWidth(baseUp, false), 0);
  assert.ok(getUpgradeCost('laserBeam', 0) >= 600);
  assert.equal(getUpgradeCost('laserBeam', 4), 0);

  const lv1 = { ...baseUp, laserBeam: 1 };
  const lv4 = { ...baseUp, laserBeam: 4, weaponPower: 3 };
  const dps1 = getLaserBeamDps(lv1, starter, false, false);
  const dps4 = getLaserBeamDps(lv4, starter, false, false);
  const dps4Overdrive = getLaserBeamDps(lv4, starter, true, true);

  assert.ok(dps1 > 8);
  assert.ok(dps4 > dps1 * 2.5);
  assert.ok(dps4Overdrive > dps4 * 1.8);

  const width1 = getLaserBeamHalfWidth(lv1, false);
  const width4 = getLaserBeamHalfWidth(lv4, false);
  const width4Overdrive = getLaserBeamHalfWidth(lv4, true);
  assert.ok(width4 > width1);
  assert.ok(width4Overdrive > width4);
});

test('Frequent max-velocity 100%-lethal flaming asteroid meteors tighten cadence and scale durability across levels', () => {
  const lvl1Interval = getMeteorSpawnInterval(1);
  const lvl15Interval = getMeteorSpawnInterval(15);
  const lvl30Interval = getMeteorSpawnInterval(30);
  assert.equal(METEOR_IMPACT_DAMAGE_PCT, 100);
  assert.ok(METEOR_MAX_SPEED_Z >= 24);
  assert.ok(METEOR_MAX_LATERAL_SPEED >= 4.2);
  assert.ok(lvl1Interval <= 2.6);
  assert.ok(lvl1Interval > lvl15Interval);
  assert.ok(lvl15Interval > lvl30Interval);
  assert.ok(lvl30Interval >= 1.1 && lvl30Interval <= 1.25);

  const smallHp = getMeteorMaxHp(0.95, 1);
  const largeHp = getMeteorMaxHp(1.45, 1);
  const lateLargeHp = getMeteorMaxHp(1.45, 30);
  assert.ok(smallHp >= 3);
  assert.ok(largeHp >= smallHp);
  assert.ok(lateLargeHp > largeHp);
});

test('Daily Bounty & Mission Dispatch system tracks progress, pays Credits/XP, unlocks Daily Sweep streak, and rotates cleanly across days', () => {
  let board = createInitialBountyBoard('2026-12-14', 1);
  assert.equal(board.dailyBounties.length, 3);
  assert.equal(board.dispatchMissions.length, 6);
  assert.equal(board.rerollsRemaining, 1);
  assert.equal(countClaimableRewards(board), 0);

  // Free daily reroll swaps an incomplete contract for a fresh one
  const originalFirstId = board.dailyBounties[0].id;
  const rerollRes = rerollDailyBounty(board, originalFirstId, 1);
  assert.equal(rerollRes.rerolled, true);
  assert.equal(rerollRes.board.rerollsRemaining, 0);
  assert.notEqual(rerollRes.board.dailyBounties[0].id, originalFirstId);
  board = rerollRes.board;

  // Complete all 3 daily bounties via combat progress deltas
  for (const bounty of board.dailyBounties) {
    const progressRes = applyBountyProgress(board, { [bounty.metric]: bounty.target });
    board = progressRes.board;
    assert.ok(progressRes.newlyCompleted.some((n) => n.title === bounty.title));
  }
  assert.ok(countClaimableRewards(board) >= 3);

  // Claim all 3 daily bounties and verify Credit & XP payouts
  let totalCredits = 0;
  let totalXp = 0;
  for (const bounty of board.dailyBounties) {
    const claimRes = claimBountyReward(board, bounty.id);
    board = claimRes.board;
    assert.ok(claimRes.creditsAwarded > 0);
    assert.ok(claimRes.xpAwarded > 0);
    totalCredits += claimRes.creditsAwarded;
    totalXp += claimRes.xpAwarded;
  }
  assert.ok(totalCredits >= 800);
  assert.ok(totalXp >= 400);
  assert.equal(isDailySweepReady(board), true);

  // Claim Daily Sweep Bonus -> awards sweep Credits/XP and increments streak
  const sweepRes = claimBountyReward(board, '__DAILY_SWEEP__');
  board = sweepRes.board;
  assert.equal(sweepRes.creditsAwarded, DAILY_SWEEP_BONUS_CREDITS);
  assert.equal(sweepRes.xpAwarded, DAILY_SWEEP_BONUS_XP);
  assert.equal(board.dailyStreak, 1);
  assert.equal(board.sweepBonusClaimed, true);

  // Next day rotation generates fresh daily bounties while preserving streak & dispatch progress
  const nextDayBoard = ensureBountyBoardForDate(board, '2026-12-15', 3);
  assert.equal(nextDayBoard.dateKey, '2026-12-15');
  assert.equal(nextDayBoard.rerollsRemaining, 1);
  assert.equal(nextDayBoard.sweepBonusClaimed, false);
  assert.equal(nextDayBoard.dailyStreak, 1);
  assert.equal(nextDayBoard.dailyBounties.every((b) => !b.claimed && b.progress === 0), true);
});

test('Starfighter Hangar Emblem & Decal Studio sanitizes callsigns, resolves metallic paint liveries, and validates catalogs', () => {
  assert.equal(EMBLEM_CATALOG.length, 8);
  assert.equal(DECAL_CATALOG.length, 6);
  assert.equal(PAINT_PRESETS.length, 8);

  assert.equal(sanitizeCallsign('  ace-01!!@#extra '), 'ACE-01EXTR');

  const starter = getShipSpec(STARTER_SHIP_ID);
  const clean = sanitizeShipCustomization({
    emblemId: 'phoenix_crest',
    decalPattern: 'twin_stripes',
    paintPreset: 'crimson_valkyrie',
    emblemColorHex: '#facc15',
    decalColorHex: '#f8fafc',
    glowColorHex: '#c084fc',
    callsign: 'viper-9',
  });
  assert.equal(clean.callsign, 'VIPER-9');
  assert.equal(hasActiveDecalArtwork(clean), true);

  const resolved = resolveShipPalette(starter, clean);
  assert.equal(resolved.palette.primary, 0xdc2626);
  assert.equal(resolved.palette.glow, 0xc084fc);
  assert.equal(resolved.accentHex, '#c084fc');

  // Invalid inputs safely fall back to factory defaults
  const fallback = sanitizeShipCustomization({
    emblemId: 'invalid_emblem' as never,
    decalPattern: 'invalid_decal' as never,
    paintPreset: 'invalid_paint' as never,
    emblemColorHex: 'not-a-color',
    glowColorHex: 'broken',
  });
  assert.equal(fallback.emblemId, 'none');
  assert.equal(fallback.decalPattern, 'none');
  assert.equal(fallback.paintPreset, 'factory');
  assert.equal(fallback.glowColorHex, 'factory');
  assert.equal(hasActiveDecalArtwork(fallback), false);
});

test('Custom flight key bindings sanitize invalid values and format crisp keycap labels', () => {
  const clean = sanitizeKeyBindings({
    moveLeft: 'KeyJ',
    moveRight: 'KeyL',
    fire: 'KeyF',
    overdrive: '',
    cockpit: 'KeyC',
  });
  assert.equal(clean.moveLeft, 'KeyJ');
  assert.equal(clean.moveRight, 'KeyL');
  assert.equal(clean.fire, 'KeyF');
  assert.equal(clean.overdrive, DEFAULT_KEY_BINDINGS.overdrive);
  assert.equal(clean.cockpit, 'KeyC');
  assert.equal(clean.pause, DEFAULT_KEY_BINDINGS.pause);

  assert.equal(formatKeyCodeLabel('KeyA'), 'A');
  assert.equal(formatKeyCodeLabel('Space'), 'SPACE');
  assert.equal(formatKeyCodeLabel('ArrowLeft'), '←');
  assert.equal(formatKeyCodeLabel('Digit1'), '1');
  assert.equal(clean.wingmanOrder, DEFAULT_KEY_BINDINGS.wingmanOrder);
});

test('AI Wingmen Squadron cycles formations, respects playfield anchors, prioritizes targets by doctrine, evades meteors, and scales with upgrades', () => {
  assert.equal(WINGMAN_ROSTER.length, 2);
  assert.equal(cycleWingmanFormation('ESCORT'), 'INTERCEPT');
  assert.equal(cycleWingmanFormation('INTERCEPT'), 'DEFENSE');
  assert.equal(cycleWingmanFormation('DEFENSE'), 'ESCORT');

  // Formation slot geometry & playfield wall separation
  const escortPort = computeWingmanDesiredSlot('port', 'ESCORT', 0, PLAYER_Z, null, PLAYFIELD_HALF_WIDTH);
  const interceptPort = computeWingmanDesiredSlot('port', 'INTERCEPT', 0, PLAYER_Z, -8, PLAYFIELD_HALF_WIDTH);
  const defenseStbd = computeWingmanDesiredSlot('starboard', 'DEFENSE', 0, PLAYER_Z, 2, PLAYFIELD_HALF_WIDTH);
  assert.ok(escortPort.x < -3 && escortPort.z > PLAYER_Z);
  assert.ok(interceptPort.z < PLAYER_Z - 2.5);
  assert.ok(defenseStbd.z < PLAYER_Z - 1);

  const wallPort = computeWingmanDesiredSlot(
    'port',
    'ESCORT',
    -PLAYFIELD_HALF_WIDTH + 1.8,
    PLAYER_Z,
    null,
    PLAYFIELD_HALF_WIDTH,
  );
  assert.ok(Math.abs(wallPort.x) <= PLAYFIELD_HALF_WIDTH - 1.5);
  assert.ok(Math.abs(wallPort.x - (-PLAYFIELD_HALF_WIDTH + 1.8)) >= 2.0);

  // Target selection policies across DEFENSE vs INTERCEPT
  const enemies = [
    { id: 'e_hunter', x: -4, z: -8, hp: 3, isBoss: false, enemyClass: 'hunter' as const },
    { id: 'e_boss', x: 1, z: -18, hp: 40, isBoss: true, enemyClass: 'commander' as const },
  ];
  const meteors = [
    { id: 7, x: -1.5, z: -4, vx: 0.4, vz: 24.5, radius: 1.3 },
  ];

  const defenseTarget = selectWingmanTarget(-3, PLAYER_Z - 1.8, 'port', 'DEFENSE', 0, enemies, meteors);
  assert.equal(defenseTarget?.kind, 'meteor');
  assert.equal(defenseTarget?.id, 'meteor_7');

  const interceptTarget = selectWingmanTarget(-5, PLAYER_Z - 3.6, 'port', 'INTERCEPT', 0, enemies, []);
  assert.equal(interceptTarget?.kind, 'enemy');
  assert.equal(interceptTarget?.id, 'e_boss');

  // Autonomous meteor evasion pushes wingman decisively clear of incoming rock
  const evade = computeWingmanEvasionOffset(
    -4.0,
    PLAYER_Z,
    [{ id: 9, x: -4.1, z: 4.0, vx: 0, vz: 24.5, radius: 1.35 }],
    [],
    PLAYFIELD_HALF_WIDTH,
  );
  assert.equal(evade.isEvading, true);
  assert.ok(Math.abs(evade.evadeOffsetX) >= 1.5);

  // Predictive lead aiming leads moving targets in the direction of velocity
  const leadRight = computeWingmanAimVelocity(-4, PLAYER_Z, -4, -6, 6, 0, 48, 16);
  assert.ok(leadRight.vx > 0);
  assert.ok(leadRight.vz < -30);

  // Wingman Armory upgrade progression
  const starter = getShipSpec(STARTER_SHIP_ID);
  const baseUp = createEmptyUpgrades();
  const maxWing = { ...baseUp, wingmen: 4 };
  assert.equal(getWingmanShotsPerSalvo(baseUp), 1);
  assert.equal(getWingmanShotsPerSalvo({ ...baseUp, wingmen: 2 }), 2);
  assert.ok(getWingmanFireCooldown(maxWing, false) < getWingmanFireCooldown(baseUp, false));
  assert.ok(getWingmanFireCooldown(maxWing, true) < getWingmanFireCooldown(maxWing, false));
  assert.ok(getWingmanBoltDamage(maxWing, starter) > getWingmanBoltDamage(baseUp, starter));
  assert.ok(getWingmanMaxHp(maxWing) > getWingmanMaxHp(baseUp));
  assert.ok(getUpgradeCost('wingmen', 0) >= 800);
  assert.equal(getUpgradeCost('wingmen', 4), 0);
});

test('Homing missile fire-control locks strictly one threat at once, steers proportionally, re-acquires targets, and deals AoE splash', () => {
  const candidates = [
    { id: 'h1', kind: 'enemy' as const, label: 'HUNTER', x: -3.5, y: 0.3, z: -8 },
    { id: 'm1', kind: 'meteor' as const, label: 'METEOR', x: 1.2, y: 0.1, z: -4 },
    { id: 'b1', kind: 'enemy' as const, label: 'OVERLORD', x: 2.0, y: 1.1, z: -14, isBoss: true },
    { id: 'far', kind: 'enemy' as const, label: 'HUNTER', x: 18, y: 0.3, z: -70 },
  ];

  // Single-target fire control locks strictly 1 highest-priority threat at once
  const prev = new Map<string, number>();
  let totalNewlyLocked = 0;
  let r1 = acquireMissileLocks({
    playerX: 0,
    playerZ: PLAYER_Z,
    candidates,
    previousLocks: prev,
    maxLocks: 1,
    painting: true,
    dt: 0.1,
  });
  for (let tick = 0; tick < 4; tick++) {
    r1 = acquireMissileLocks({
      playerX: 0,
      playerZ: PLAYER_Z,
      candidates,
      previousLocks: prev,
      maxLocks: 1,
      painting: true,
      dt: 0.1,
    });
    prev.clear();
    for (const l of r1.locks) prev.set(l.id, l.progress);
    totalNewlyLocked += r1.newlyLockedCount;
  }
  assert.equal(r1.locks.length, 1);
  assert.equal(r1.locks[0].id, 'b1');
  assert.equal(r1.locks[0].locked, true);
  assert.equal(totalNewlyLocked, 1);

  // Proportional homing curves outward-launched missile cleanly toward its target on the right
  const steered = steerHomingMissile({
    missile: {
      x: -1.2,
      y: 0.1,
      z: PLAYER_Z - 1.5,
      vx: -6,
      vy: 1,
      vz: -18,
      age: 0.25,
      speed: 22,
      targetId: 'm1',
    },
    targets: [{ id: 'm1', kind: 'meteor', label: 'METEOR', x: 5.5, y: 0.1, z: -2 }],
    dt: 0.05,
  });
  assert.ok(steered.vx > -6, 'missile must steer rightward toward target');
  assert.ok(steered.speed > 22, 'missile must accelerate');

  // Mid-flight re-acquisition when original target disappears
  const reacquired = steerHomingMissile({
    missile: {
      x: 0,
      y: 0.1,
      z: 6,
      vx: 0,
      vy: 0,
      vz: -24,
      age: 0.3,
      speed: 24,
      targetId: 'destroyed_id',
    },
    targets: [{ id: 'h1', kind: 'enemy', label: 'HUNTER', x: -3, y: 0.2, z: -8 }],
    dt: 0.05,
  });
  assert.equal(reacquired.targetId, 'h1');

  // AoE splash blast hits direct target at 100% and nearby neighbor with falloff
  const splash = computeMissileSplashHits({
    impactX: 0,
    impactZ: -8,
    baseDamage: 10,
    splashRadius: 3.5,
    primaryTargetId: 'h1',
    targets: [
      { id: 'h1', x: 0, z: -8 },
      { id: 'near', x: 2.0, z: -8 },
      { id: 'outside', x: 9.0, z: -8 },
    ],
  });
  assert.equal(splash.length, 2);
  assert.equal(splash.find((s) => s.id === 'h1')?.damage, 10);
  const nearDmg = splash.find((s) => s.id === 'near')?.damage ?? 0;
  assert.ok(nearDmg > 5 && nearDmg < 10);

  // Missile pod Armory upgrades scale ammo, damage, radius & recharge speed while keeping single-target lock (1)
  const starter = getShipSpec(STARTER_SHIP_ID);
  const baseUp = createEmptyUpgrades();
  const maxPod = { ...baseUp, missilePod: 4 };
  assert.ok(getMissileMaxAmmo(maxPod) > getMissileMaxAmmo(baseUp));
  assert.equal(getMissileMaxLocks(baseUp), 1);
  assert.equal(getMissileMaxLocks(maxPod), 1);
  assert.ok(getMissileDamage(maxPod, starter) > getMissileDamage(baseUp, starter));
  assert.ok(getMissileSplashRadius(maxPod) > getMissileSplashRadius(baseUp));
  assert.ok(getMissileRechargeSeconds(maxPod) < getMissileRechargeSeconds(baseUp));
  assert.equal(DEFAULT_KEY_BINDINGS.missileLock, 'KeyE');

  // Uploaded Main Menu soundtrack plays strictly in 'title' phase and NEVER during gameplay
  assert.equal(MAIN_MENU_MUSIC_URL, '/assets/aistudio/Perimeter_Breached_51ee4be7.mp3');
  assert.equal(shouldPlayMainMenuTrack({ phase: 'title', muted: false, musicEnabled: true }), true);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'title', muted: true, musicEnabled: true }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'title', muted: false, musicEnabled: false }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'playing', muted: false, musicEnabled: true }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'paused', muted: false, musicEnabled: true }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'armory', muted: false, musicEnabled: true }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'victory', muted: false, musicEnabled: true }), false);
  assert.equal(shouldPlayMainMenuTrack({ phase: 'gameover', muted: false, musicEnabled: true }), false);

  // Uploaded Gameplay soundtrack plays during active gameplay and NEVER on the main menu
  assert.equal(GAMEPLAY_MUSIC_URL, '/assets/aistudio/Ostinato_of_Engagement_4623da2a.mp3');
  assert.equal(shouldPlayGameplayTrack({ phase: 'playing', muted: false, musicEnabled: true, paused: false }), true);
  assert.equal(shouldPlayGameplayTrack({ phase: 'armory', muted: false, musicEnabled: true, paused: false }), true);
  assert.equal(shouldPlayGameplayTrack({ phase: 'playing', muted: true, musicEnabled: true, paused: false }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'playing', muted: false, musicEnabled: false, paused: false }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'playing', muted: false, musicEnabled: true, paused: true }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'paused', muted: false, musicEnabled: true, paused: true }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'title', muted: false, musicEnabled: true, paused: false }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'victory', muted: false, musicEnabled: true, paused: false }), false);
  assert.equal(shouldPlayGameplayTrack({ phase: 'gameover', muted: false, musicEnabled: true, paused: false }), false);
});

test('Enemy combat tactics execute curved Hunter dive-strafes, Commander pincer volleys, Dodger counter-fire, and radar trajectory warnings', () => {
  // Hunter dive-strafe transitions windup -> diving (firing burst) -> returning -> formation
  let state: 'formation' | 'windup' | 'diving' | 'returning' = 'windup';
  let timer = 0;
  let burstFired = false;
  let maxZReached = -20;

  for (let step = 0; step < 80; step++) {
    const out = computeDiveStrafePose({
      state,
      timer,
      originX: -6,
      originZ: -12,
      formationX: -6,
      formationZ: -12,
      targetX: 2,
      flankSide: 1,
      dt: 0.05,
    });
    state = out.state;
    timer = out.timer;
    if (out.shouldFireBurst) burstFired = true;
    if (out.z > maxZReached) maxZReached = out.z;
    assert.ok(Math.abs(out.x) <= PLAYFIELD_HALF_WIDTH);
    if (state === 'formation') break;
  }
  assert.equal(burstFired, true, 'Hunter dive should fire mid-dive predictive burst');
  assert.ok(maxZReached > 0, 'Hunter dive should sweep aggressively forward');
  assert.equal(state, 'formation', 'Hunter should smoothly rejoin formation');

  // Commander pincer containment volley produces 3 distinct lateral velocity trajectories
  const pincer = computePincerVolleyVectors({
    shooterX: 0,
    shooterZ: -10,
    playerX: 4,
    playerVx: 6,
    projectileSpeed: 20,
  });
  assert.equal(pincer.length, 3);
  assert.ok(pincer[0].vx < pincer[1].vx && pincer[1].vx < pincer[2].vx);

  // Dodger counter-shot leads player movement
  const counter = computeDodgerCounterShot({
    shooterX: 0,
    shooterZ: -8,
    playerX: 0,
    playerVx: 10,
    projectileSpeed: 22,
  });
  assert.ok(counter.vx > 0 && counter.vz > 15);

  // 3D Radar trajectory threat flags incoming meteor aimed at player corridor
  const threatHit = projectRadarTrajectoryThreat({
    contactX: 1.5,
    contactZ: -12,
    vx: -0.8,
    vz: 24.5,
    playerX: 0.5,
  });
  assert.equal(threatHit.threat, true);
  assert.ok(threatHit.timeToImpactSec !== null && threatHit.timeToImpactSec < 2);

  const threatMiss = projectRadarTrajectoryThreat({
    contactX: -14,
    contactZ: -12,
    vx: -3,
    vz: 24.5,
    playerX: 6,
  });
  assert.equal(threatMiss.threat, false);
});





