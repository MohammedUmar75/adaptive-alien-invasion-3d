export type GamePhase = 'title' | 'playing' | 'paused' | 'armory' | 'victory' | 'gameover';

export type EnemyClass = 'hunter' | 'dodger' | 'commander';

export type AdaptationStage = 1 | 2 | 3;

export type HunterFormationMode = 'SWEEP' | 'PINCER_LEAD' | 'FLANK_TRAP' | 'CONVERGE';

export type AlienStrategy =
  | 'CLASSIC_MARCH'
  | 'DIRECTION_TRAP'
  | 'ANTI_CAMP_PRESSURE'
  | 'EVASIVE_SCATTER'
  | 'PINCER_ENVELOPMENT'
  | 'PREDICTIVE_SYNC'
  | 'MERCY_CALIBRATION'
  | 'APEX_OVERCLOCK';

export type FormationPattern =
  | 'CLASSIC_GRID'
  | 'V_WEDGE'
  | 'TWIN_PINCER'
  | 'DIAMOND_PHALANX'
  | 'ORBITAL_ARC'
  | 'COMMANDER_VANGUARD'
  | 'COMMANDER_CITADEL';

export type PowerUpType = 'rapid_fire' | 'triple_spread' | 'shield' | 'repair' | 'overdrive';

export type PlayerZone = 'left' | 'center' | 'right';
export type MoveBias = 'left' | 'right' | 'balanced';

export type ShipId = string;

export type ShipChassisType =
  | 'interceptor'
  | 'phantom'
  | 'vanguard'
  | 'valkyrie'
  | 'lancer'
  | 'corsair'
  | 'sentinel'
  | 'wraith'
  | 'titan'
  | 'omega';

export type ShipWeaponStyle =
  | 'twin'
  | 'angled_twin'
  | 'heavy_triple'
  | 'quad_rail'
  | 'plasma_fan'
  | 'hyper_lance';

export interface ShipPalette {
  primary: number;
  armor: number;
  glow: number;
  accent: number;
  canopy: number;
}

export interface ShipSpec {
  id: ShipId;
  index: number; // 1..100
  name: string;
  tier: number; // 1..10
  className: string;
  chassis: ShipChassisType;
  tagline: string;
  cost: number;
  baseHp: number;
  speedMult: number;
  fireRateMult: number;
  damageBonus: number;
  startingShields: number;
  overdriveChargeMult: number;
  weaponStyle: ShipWeaponStyle;
  accentHex: string;
  palette: ShipPalette;
  artStyle: 'interceptor' | 'dreadnought';
  hueShiftDeg: number;
}

export type EmblemId =
  | 'none'
  | 'aegis_shield'
  | 'falcon_wings'
  | 'nova_star'
  | 'apex_chevron'
  | 'vanguard_skull'
  | 'phoenix_crest'
  | 'orbital_compass';

export type DecalPatternId =
  | 'none'
  | 'twin_stripes'
  | 'stealth_chevron'
  | 'wingtip_hazard'
  | 'digital_splinter'
  | 'solar_flare';

export type PaintPresetId =
  | 'factory'
  | 'titanium_white'
  | 'obsidian_gold'
  | 'cobalt_ace'
  | 'crimson_valkyrie'
  | 'emerald_recon'
  | 'midnight_plasma'
  | 'burnished_bronze';

export interface ShipCustomization {
  emblemId: EmblemId;
  decalPattern: DecalPatternId;
  paintPreset: PaintPresetId;
  emblemColorHex: string;
  decalColorHex: string;
  glowColorHex: string; // 'factory' or '#rrggbb'
  callsign: string;
}

export interface UpgradeLevels {
  fireRate: number; // 0..5
  weaponPower: number; // 0..5
  laserBeam: number; // 0..4 (Unlocks & upgrades continuous piercing Hyper-Ion Laser Beam)
  missilePod: number; // 0..4 (Upgrades homing missile magazine, multi-lock capacity & blast radius)
  wingmen: number; // 0..4 (Upgrades AI Wingmen Squadron firepower, cadence, twin bolts & armor)
  thrusters: number; // 0..5
  hull: number; // 0..5
  shieldCore: number; // 0..4
  overdriveAmp: number; // 0..4
}

export type OrdnanceKey = 'hull_patch' | 'shield_cell' | 'overdrive_core';

export interface NeuralWeights {
  flankWeight: number; // 0..1
  predictionWeight: number; // 0..1
  evasionWeight: number; // 0..1
  suppressionWeight: number; // 0..1
}

export interface StrategyModifiers {
  formationBiasX: number; // -1..+1 lateral shift bias
  suppressTargetX: number | null; // X coordinate to pressure if camping
  hunterLeadFactor: number; // 0..1.35 lead prediction weight
  hunterFormationMode: HunterFormationMode;
  hunterFormationShiftX: number; // -4.5..+4.5 adaptive Hunter squad offset
  dodgerEvadeChance: number; // 0..0.94 probability of dodging incoming shot
  weaveAmplitude: number; // sinusoidal horizontal weave amplitude
  speedScale: number; // 0.68..1.68
  fireRateScale: number; // 0.62..1.7
  projectileSpeedScale: number; // 0.8..1.42
  powerUpDropBoost: number; // bonus drop chance 0..0.24
  maxConcurrentAttackers: number; // crowd attack token cap (2..7)
  commanderSyncBoost: boolean; // commanders broadcast predicted coordinates
}

export interface TelemetrySnapshot {
  adaptationStage: AdaptationStage;
  stageLabel: string;
  strategy: AlienStrategy;
  strategyLabel: string;
  strategyReason: string;
  difficultyMultiplier: number;
  accuracy: number;
  shotsFired: number;
  shotsHit: number;
  fireRatePerSec: number;
  favoredZone: PlayerZone;
  zoneShares: { left: number; center: number; right: number };
  zoneDwellSec: number;
  favoredDirection: MoveBias;
  predictedPlayerX: number;
  hunterFormationMode: HunterFormationMode;
  predictabilityIndex: number; // 0..1
  strafeCadenceHz: number;
  neuralWeights: NeuralWeights;
  survivalTime: number;
  enemiesDefeated: number;
  avoidanceTime: number;
  hp: number;
  maxHp: number;
  wave: number;
  level: number;
  score: number;
  modifiers: StrategyModifiers;
}

export interface EnemySpawnSpec {
  id: string;
  enemyClass: EnemyClass;
  isBoss: boolean;
  slotX: number;
  slotZ: number;
  slotY: number;
  hp: number;
  maxHp: number;
  scoreValue: number;
  creditValue: number;
}

export interface WaveConfig {
  levelNumber: number;
  waveNumber: number;
  totalWavesInLevel: number;
  title: string;
  pattern: FormationPattern;
  isBossWave: boolean;
  bossName: string;
  enemies: EnemySpawnSpec[];
  marchSpeed: number;
  fireInterval: number;
}

export interface CampaignAct {
  actNumber: number; // 1..6
  title: string;
  sectorName: string;
  yearStamp: string;
  levelStart: number;
  levelEnd: number;
  accentHex: string;
  summary: string;
  chroniclePrologue: string;
}

export interface CampaignLevelSpec {
  levelNumber: number; // 1..30
  actNumber: number; // 1..6
  sectorCode: string;
  title: string;
  waveCount: number; // 2..4 sub-waves per level
  hasActBoss: boolean;
  bossName: string;
  aiFocusTag: string;
  difficultyBase: number;
  clearCreditBonus: number;
  clearXpReward: number;
  storyBriefing: string;
  storyDebriefing: string;
}

export interface ActiveBuffs {
  rapidFireSec: number;
  tripleSpreadSec: number;
  shieldCharges: number;
  overdriveCharge: number; // 0..100
  overdriveActiveSec: number;
  laserBeamActive: boolean;
}

export type MusicMood = 'title' | 'combat' | 'hunter' | 'overdrive' | 'boss';

export interface AudioSettings {
  muted: boolean;
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  currentMood: MusicMood;
}

export type CameraMode = 'chase' | 'cockpit';

export interface CockpitRadarBlip {
  x: number; // normalized -1..1 relative to player corridor
  z: number; // normalized -0.06..1 forward distance (0 = player plane, 1 = far edge)
  y?: number; // normalized -1..1 vertical elevation for 3D holographic projection
  vx?: number; // normalized lateral velocity vector for live trajectory arrows
  vz?: number; // normalized closing velocity vector (+ = closing toward player)
  kind: 'hunter' | 'dodger' | 'commander' | 'boss' | 'meteor' | 'wingman' | 'enemy_shot' | 'missile';
  locked?: boolean;
  maneuvering?: boolean;
  impactThreat?: boolean;
}

export interface MissileLockScreenTarget {
  id: string;
  kind: 'enemy' | 'meteor';
  label: string;
  xPct: number; // 0..100 viewport horizontal percentage
  yPct: number; // 0..100 viewport vertical percentage
  progress: number; // 0..1 lock-on progress (1 = locked solid)
  locked: boolean;
  distMeters: number;
  isBoss?: boolean;
}

export interface MissileHudState {
  ammo: number;
  maxAmmo: number;
  rechargePct: number; // 0..100
  maxLocks: number;
  lockedCount: number;
  inFlightCount: number;
  painting: boolean;
  lockedTargets: MissileLockScreenTarget[];
}

export type WingmanFormation = 'ESCORT' | 'INTERCEPT' | 'DEFENSE';

export type WingmanStatus = 'active' | 'evading' | 'firing' | 'respawning';

export interface WingmanHudUnit {
  id: 'port' | 'starboard';
  callsign: string;
  shortCode: string;
  hp: number;
  maxHp: number;
  status: WingmanStatus;
  respawnSec: number;
  assists: number;
  accentHex: string;
}

export interface WingmanHudState {
  formation: WingmanFormation;
  formationLabel: string;
  units: WingmanHudUnit[];
  totalAssists: number;
}

export type ControlAction =
  | 'moveLeft'
  | 'moveRight'
  | 'fire'
  | 'missileLock'
  | 'overdrive'
  | 'cockpit'
  | 'wingmanOrder'
  | 'pause'
  | 'mute';

export type KeyBindings = Record<ControlAction, string>;

export interface CockpitLockedTarget {
  xNorm: number; // -1..1 horizontal offset in cockpit combiner
  yNorm: number; // -1..1 vertical offset in cockpit combiner
  label: string;
  distMeters: number;
  hpPct: number;
  isBoss: boolean;
}

export interface CockpitTelemetry {
  cameraMode: CameraMode;
  gForceLateral: number; // -3.5..+3.5 G lateral bank/strafe load
  gForceSurge: number; // -1.5..+2.5 G recoil/overdrive longitudinal surge
  bankAngleDeg: number; // -26..+26 deg cockpit roll
  weaponHeat: number; // 0..100 thermal load
  velocityKps: number; // forward orbital cruise speed in km/s
  playerXNorm: number; // -1..1 normalized lane position
  nearestMeteorDist: number | null; // meters or null
  radarBlips: CockpitRadarBlip[];
  radarSweepDeg: number; // 0..360 continuous sweep angle
  firingFlash: number; // 0..1 canopy muzzle glow intensity
  damageAlert: number; // 0..1 hull impact warning strobe
  survivalSeconds: number; // live sortie survival clock in seconds
  lockedTarget: CockpitLockedTarget | null;
}

export interface AiDispatchAlert {
  id: number;
  title: string;
  text: string;
  tone: 'info' | 'warning' | 'adapted';
}

export interface AsteroidProximityAlert {
  distanceMeters: number;
  velocityKps: number;
  etaSeconds: number;
  bearing: 'PORT' | 'DEAD AHEAD' | 'STARBOARD';
  severity: 'caution' | 'critical';
  urgency: number; // 0..1 proximity intensity
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  credits: number;
  combo: number;
  level: number;
  levelTitle: string;
  actNumber: number;
  actTitle: string;
  wave: number;
  totalWaves: number;
  waveTitle: string;
  pilotLevel: number;
  pilotXp: number;
  pilotRankTitle: string;
  hp: number;
  maxHp: number;
  buffs: ActiveBuffs;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  telemetry: TelemetrySnapshot;
  upgrades: UpgradeLevels;
  selectedShip: ShipId;
  ownedShips: ShipId[];
  shipCustomizations: Record<ShipId, ShipCustomization>;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  muted: boolean;
  audio: AudioSettings;
  aiAlert: AiDispatchAlert | null;
  asteroidAlert: AsteroidProximityAlert | null;
  enemiesRemaining: number;
  bountyBoard: BountyBoardState;
  cockpit: CockpitTelemetry;
  wingmen: WingmanHudState;
  missiles: MissileHudState;
  bestSurvivalSeconds: number;
  keyBindings: KeyBindings;
}

export type BountyMetric =
  | 'kills'
  | 'hunter_kills'
  | 'dodger_kills'
  | 'commander_kills'
  | 'meteors_shattered'
  | 'waves_cleared'
  | 'powerups_collected'
  | 'overdrives_used'
  | 'score_earned'
  | 'levels_cleared';

export interface BountyContract {
  id: string;
  title: string;
  description: string;
  metric: BountyMetric;
  target: number;
  progress: number;
  creditReward: number;
  xpReward: number;
  claimed: boolean;
  tier: 'standard' | 'elite' | 'priority';
}

export interface MissionDispatchContract {
  id: string;
  code: string;
  title: string;
  description: string;
  metric: BountyMetric;
  target: number;
  progress: number;
  creditReward: number;
  xpReward: number;
  claimed: boolean;
  sectorTag: string;
}

export interface BountyBoardState {
  dateKey: string;
  rerollsRemaining: number;
  dailyBounties: BountyContract[];
  sweepBonusClaimed: boolean;
  dispatchMissions: MissionDispatchContract[];
  totalBountiesCompleted: number;
  dailyStreak: number;
  lastStreakDateKey: string;
}

export type BountyProgressDelta = Partial<Record<BountyMetric, number>>;

export interface RunSummary {
  outcome: 'victory' | 'gameover';
  levelNumber: number;
  levelTitle: string;
  actNumber: number;
  actTitle: string;
  storyDebriefing: string;
  starsEarned: number;
  isFinalCampaignClear: boolean;
  score: number;
  bestScore: number;
  creditsEarned: number;
  xpEarned: number;
  pilotLevel: number;
  waveReached: number;
  totalWavesInLevel: number;
  enemiesDefeated: number;
  accuracy: number;
  survivalTime: number;
  damageTaken: number;
  finalStrategyLabel: string;
  bossHpRemainingPct: number;
}

export interface StoredTelemetryHistory {
  samplesRecorded: number;
  lifetimeShotsFired: number;
  lifetimeShotsHit: number;
  lifetimeAvgAccuracy: number;
  lifetimeAvgFireRate: number;
  lifetimeFavoredZone: PlayerZone;
  lifetimeFavoredDirection: MoveBias;
  lastUpdatedIso: string;
}

export interface LocalProfile {
  bestScore: number;
  bestSurvivalSeconds: number;
  pilotCallsign: string;
  bankedCredits: number;
  pilotXp: number;
  highestUnlockedLevel: number; // 1..30
  levelStars: Record<number, number>; // levelNumber -> 1..3
  ownedShips: ShipId[];
  selectedShip: ShipId;
  shipCustomizations: Record<ShipId, ShipCustomization>;
  keyBindings: KeyBindings;
  totalRuns: number;
  highestWave: number;
  totalKills: number;
  lastPlayedIso: string;
  telemetryHistory: StoredTelemetryHistory;
  bountyBoard: BountyBoardState;
}

export const PLAYFIELD_HALF_WIDTH = 20.5;
export const PLAYER_Z = 14.5;
export const TOTAL_CAMPAIGN_LEVELS = 30;
export const TOTAL_SHIPS = 100;
