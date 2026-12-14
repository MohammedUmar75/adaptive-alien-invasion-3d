import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { AlienCoreAI, type IncomingShotInfo } from './alienCore';
import { resolveMusicMood, SoundEngine } from './audio';
import { applyBountyProgress } from './bounties';
import { getCampaignAct, getCampaignLevel, getPilotLevelFromXp } from './campaign';
import { resolveShipPalette } from './customization';
import {
  computeDiveStrafePose,
  computeDodgerCounterShot,
  computePincerVolleyVectors,
  projectRadarTrajectoryThreat,
  type EnemyDiveState,
} from './combatTactics';
import {
  acquireMissileLocks,
  computeMissileSplashHits,
  steerHomingMissile,
  type MissileLockCandidate,
  type MissileLockEntry,
  type SplashTarget,
} from './missiles';
import {
  createAiInterceptMarker,
  createAlienModel,
  createCockpitRig,
  createHomingMissileModel,
  createHullTextureSet,
  createMeteorModel,
  createPlayerShipModel,
  createPowerUpModel,
  createWingmanShipModel,
  getStrategyAccentColor,
  type AlienAnimatedParts,
  type CockpitRig,
  type HomingMissileRig,
  type HullTextureSet,
  type PlayerShipRig,
  type WingmanShipRig,
} from './models';
import {
  calculateKillScore,
  checkCircleCollision2D,
  claimBountyContract,
  computeLevelStars,
  createEmptyUpgrades,
  getLaserBeamDps,
  getLaserBeamHalfWidth,
  getMeteorMaxHp,
  getMeteorSpawnInterval,
  getMissileDamage,
  getMissileMaxAmmo,
  getMissileMaxLocks,
  getMissileRechargeSeconds,
  getMissileSplashRadius,
  getOverdriveDuration,
  getOverdriveGainPerKill,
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
  loadLocalProfile,
  METEOR_MAX_LATERAL_SPEED,
  METEOR_MAX_SPEED_Z,
  ORDNANCE_COSTS,
  persistLocalProfile,
  purchaseAndSelectShip,
  rerollDailyBountyContract,
  resetKeyBindings as resetStoredKeyBindings,
  resetLocalAiTelemetry,
  resetShipCustomization as resetStoredShipCustomization,
  saveBountyBoardState,
  saveKeyBindings as saveStoredKeyBindings,
  saveLocalProfileRun,
  saveLocalTelemetrySample,
  saveShipCustomization as saveStoredShipCustomization,
  UPGRADE_MAX_LEVEL,
} from './rules';
import { createLaserBeamRig, type LaserBeamRig } from './shaders';
import { buildSpaceEnvironment, type SpaceEnvironmentRig } from './spaceEnvironment';
import {
  PLAYFIELD_HALF_WIDTH,
  PLAYER_Z,
  TOTAL_CAMPAIGN_LEVELS,
  type ActiveBuffs,
  type AiDispatchAlert,
  type AsteroidProximityAlert,
  type BountyBoardState,
  type BountyProgressDelta,
  type CameraMode,
  type CockpitLockedTarget,
  type CockpitRadarBlip,
  type ControlAction,
  type EnemyClass,
  type GamePhase,
  type HudSnapshot,
  type KeyBindings,
  type MissileHudState,
  type MissileLockScreenTarget,
  type OrdnanceKey,
  type PowerUpType,
  type RunSummary,
  type ShipCustomization,
  type ShipId,
  type UpgradeLevels,
  type WingmanFormation,
  type WingmanHudState,
  type WingmanStatus,
} from './types';
import { generateLevelWaveConfig } from './waveGenerator';
import {
  computeWingmanAimVelocity,
  computeWingmanDesiredSlot,
  computeWingmanEvasionOffset,
  cycleWingmanFormation as getNextWingmanFormation,
  selectWingmanTarget,
  WINGMAN_FORMATION_META,
  WINGMAN_ROSTER,
  type WingmanMeteorCandidate,
  type WingmanSide,
  type WingmanTargetCandidate,
  type WingmanThreatShot,
} from './wingmen';

interface EnemyEntity {
  id: string;
  enemyClass: EnemyClass;
  isBoss: boolean;
  mesh: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
  animatedParts: AlienAnimatedParts;
  slotX: number;
  slotY: number;
  slotZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  hitRecoilZ: number;
  diveState: EnemyDiveState;
  diveTimer: number;
  diveOriginX: number;
  diveOriginZ: number;
  diveTargetX: number;
  diveSide: -1 | 1;
  diveCooldown: number;
  dodgeOffsetX: number;
  dodgeCooldown: number;
  dodgeVisualRoll: number;
  hp: number;
  maxHp: number;
  scoreValue: number;
  creditValue: number;
  hitFlashTimer: number;
  attackWindup: number;
  attackPendingType: 'normal' | 'spread' | 'boss_sweep' | 'boss_barrage' | null;
  dying: boolean;
  deathTimer: number;
  radius: number;
  phaseOffset: number;
  bossAttackTimer: number;
  bossHitPulse: number;
  dispose: () => void;
}

interface HomingMissileEntity {
  active: boolean;
  rig: HomingMissileRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  age: number;
  targetId: string | null;
  damage: number;
  splashRadius: number;
  trailAccum: number;
}

interface ProjectileEntity {
  active: boolean;
  fromPlayer: boolean;
  fromWingman: boolean;
  wingmanSide: WingmanSide | null;
  piercing: boolean;
  hitEnemyIds: Set<string>;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  radius: number;
  color: number;
  mesh: THREE.Group;
  auraMat: THREE.MeshBasicMaterial;
}

interface WingmanEntity {
  side: WingmanSide;
  callsign: string;
  shortCode: string;
  accentHex: string;
  boltColorHex: number;
  rig: WingmanShipRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  recoilZ: number;
  hp: number;
  maxHp: number;
  shieldFlash: number;
  hitFlashTimer: number;
  invulnTimer: number;
  fireCooldown: number;
  firingVisualTimer: number;
  respawnTimer: number;
  evading: boolean;
  assists: number;
  exhaustAccum: number;
}

interface PowerUpEntity {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  coreGroup: THREE.Group;
  outerRing: THREE.Group;
  innerRing: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  dispose: () => void;
}

interface MeteorEntity {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  rotSpeedX: number;
  rotSpeedY: number;
  mesh: THREE.Group;
  rockMesh: THREE.Mesh;
  flameTail: THREE.Mesh;
  innerTail: THREE.Mesh;
  debrisGroup: THREE.Group;
  rockMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

interface ShockwaveSlot {
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  color: THREE.Color;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRunComplete: (summary: RunSummary) => void;
}

// Pre-allocated scratch helpers (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 0, -4);
const _colorFlash = new THREE.Color(0xffffff);
const _colorBlack = new THREE.Color(0x000000);
const _colorTemp = new THREE.Color();
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class AdaptiveInvasionEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envRig: SpaceEnvironmentRig;
  private hullTextures: HullTextureSet;
  private aiInterceptMarker: ReturnType<typeof createAiInterceptMarker>;

  private sound = new SoundEngine();
  private ai = new AlienCoreAI();

  private explosionLight: THREE.PointLight;
  private explosionLightIntensity = 0;
  private muzzleLightIntensity = 0;
  private laserBeamRig: LaserBeamRig;
  private laserDamageTickAccum = 0;
  private laserSparkAccum = 0;

  // Player state & 3D ship rig
  private selectedShip: ShipId;
  private ownedShips: ShipId[];
  private shipCustomizations: Record<ShipId, ShipCustomization> = {};
  private playerRigSignature = '';
  private playerRig: PlayerShipRig;
  private playerX = 0;
  private playerVx = 0;
  private playerRecoilZ = 0;
  private playerHitFlash = 0;
  private playerInvulnTimer = 0;
  private fireCooldown = 0;
  private fireBufferTimer = 0;
  private hp = 5;
  private maxHp = 5;
  private upgrades: UpgradeLevels = createEmptyUpgrades();
  private buffs: ActiveBuffs = {
    rapidFireSec: 0,
    tripleSpreadSec: 0,
    shieldCharges: 0,
    overdriveCharge: 35,
    overdriveActiveSec: 0,
    laserBeamActive: false,
  };

  // Campaign level, XP & wave state
  private phase: GamePhase = 'title';
  private score = 0;
  private bestScore = 0;
  private bestSurvivalSeconds = 0;
  private runSurvivalSeconds = 0;
  private bankedCredits = 0;
  private runCredits = 0;
  private totalCreditsEarnedThisRun = 0;
  private pilotXp = 0;
  private highestUnlockedLevel = 1;
  private levelStars: Record<number, number> = {};
  private bountyBoard: BountyBoardState;
  private combo = 0;
  private comboDecayTimer = 0;
  private currentLevelNumber = 1;
  private wave = 1;
  private totalWavesInLevel = 2;
  private waveTitle = 'Orbital Vanguard Grid';
  private activeBossName = 'ORBITAL HARBINGER';
  private damageTakenThisRun = 0;
  private waveSeedOffset = 0;
  private pendingDefeatTimer = 0;
  private waveClearDelay = 0;
  private warpBoostTimer = 0;
  private exhaustEmitAccum = 0;

  // Formation dynamics
  private formationOffsetX = 0;
  private formationDir = 1;
  private formationMarchSpeed = 3.2;
  private formationFireInterval = 1.45;
  private formationFireTimer = 1.4;
  private formationDropZ = 0;
  private enemies: EnemyEntity[] = [];

  // Projectiles
  private readonly PLAYER_PROJ_POOL_END = 84;
  private projectiles: ProjectileEntity[] = [];
  private sharedProjGeos: THREE.BufferGeometry[] = [];
  private sharedProjWhiteMat!: THREE.MeshBasicMaterial;

  // Autonomous AI Wingmen Squadron
  private wingmen: WingmanEntity[] = [];
  private wingmanFormation: WingmanFormation = 'ESCORT';
  private wingmanEnemyScratch: WingmanTargetCandidate[] = [];
  private wingmanMeteorScratch: WingmanMeteorCandidate[] = [];
  private wingmanThreatShotScratch: WingmanThreatShot[] = [];

  // Homing Seeker Missiles & Fire-Control Target Locking
  private readonly MISSILE_POOL_SIZE = 16;
  private missiles: HomingMissileEntity[] = [];
  private missileAmmo = 6;
  private missileRechargeTimer = 0;
  private missileLockProgress = new Map<string, number>();
  private activeMissileLocks: MissileLockEntry[] = [];
  private missilePaintingHeld = false;
  private missileLockCandidatesScratch: MissileLockCandidate[] = [];
  private missileSplashScratch: SplashTarget[] = [];
  private hunterDiveCooldown = 2.4;

  // Power-ups
  private powerUps: PowerUpEntity[] = [];
  private powerUpIdSeq = 1;

  // Interactive Flaming Asteroid Meteors
  private meteors: MeteorEntity[] = [];
  private meteorIdSeq = 1;
  private meteorSpawnTimer = 2.2;
  private meteorSparkAccum = 0;
  private asteroidAlarmCooldown = 0;

  // Pooled 3D explosion shockwave rings
  private shockwaveGeo!: THREE.RingGeometry;
  private shockwaves: ShockwaveSlot[] = [];
  private shockwaveCursor = 0;

  // Pooled particle ring buffer (InstancedMesh)
  private readonly PARTICLE_COUNT = 340;
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Juice, cockpit & camera state
  private cockpitRig: CockpitRig;
  private cameraMode: CameraMode = 'chase';
  private gForceLateral = 0;
  private gForceSurge = 0;
  private cockpitRollRad = 0;
  private cockpitPitchRad = 0;
  private prevPlayerVx = 0;
  private weaponHeat = 0;
  private radarSweepDeg = 0;
  private cockpitFiringFlash = 0;
  private cockpitDamageAlert = 0;
  private missilePylonToggle = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private elapsed = 0;
  private lastTickMs = 0;
  private hudEmitAccum = 0;
  private hudDirty = false;
  private bountyDirty = false;
  private pendingTelemetrySample: {
    shotsFired: number;
    shotsHit: number;
    fireRatePerSec: number;
    favoredZone: 'left' | 'center' | 'right';
    favoredDirection: 'left' | 'right' | 'balanced';
  } | null = null;
  private aiAlertSeq = 0;
  private aiAlert: AiDispatchAlert | null = null;
  private aiAlertTimer = 0;

  // Input hub
  private keyBindings: KeyBindings;
  private heldKeys = new Set<string>();
  private pointerMoveTargetX: number | null = null;
  private pointerFiring = false;
  private touchMoveDir: -1 | 0 | 1 = 0;
  private touchFiring = false;
  private resizeObserver: ResizeObserver;

  // Loop lifecycle
  private disposed = false;
  private frameHandle = 0;
  private syncPollHandle = 0;

  private incomingShotsScratch: IncomingShotInfo[] = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const profile = loadLocalProfile();
    this.bestScore = profile.bestScore;
    this.bestSurvivalSeconds = profile.bestSurvivalSeconds;
    this.keyBindings = { ...profile.keyBindings };
    this.bankedCredits = profile.bankedCredits;
    this.pilotXp = profile.pilotXp;
    this.highestUnlockedLevel = profile.highestUnlockedLevel;
    this.levelStars = { ...profile.levelStars };
    this.bountyBoard = profile.bountyBoard;
    this.ownedShips = [...profile.ownedShips];
    this.selectedShip = profile.selectedShip;
    this.shipCustomizations = { ...profile.shipCustomizations };
    this.currentLevelNumber = profile.highestUnlockedLevel;

    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = false;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(49, width / height, 0.15, 320);
    this.camera.position.set(-8, 6, 22);
    this.camera.lookAt(0, 0, -4);
    this.scene.add(this.camera);

    this.envRig = buildSpaceEnvironment(this.scene, this.renderer, this.isSoftwareGl);
    this.hullTextures = createHullTextureSet(this.renderer.capabilities.getMaxAnisotropy());

    // Keep under-ship flight space completely unobstructed while driving
    this.aiInterceptMarker = createAiInterceptMarker();
    this.aiInterceptMarker.group.visible = false;
    this.aiInterceptMarker.group.position.set(0, -1.32, PLAYER_Z);
    this.scene.add(this.aiInterceptMarker.group);

    this.explosionLight = new THREE.PointLight(0xff7b29, 0, 26, 1.7);
    this.explosionLight.position.set(0, 2, -6);
    this.scene.add(this.explosionLight);

    this.playerRig = createPlayerShipModel(
      this.selectedShip,
      this.hullTextures,
      this.shipCustomizations[this.selectedShip],
    );
    this.playerRigSignature = this.getShipRigSignature(this.selectedShip);
    this.playerRig.group.position.set(0, 0, PLAYER_Z);
    this.scene.add(this.playerRig.group);

    const initialResolved = resolveShipPalette(
      getShipSpec(this.selectedShip),
      this.shipCustomizations[this.selectedShip],
    );
    this.cockpitRig = createCockpitRig(this.hullTextures, initialResolved.palette.glow);
    this.camera.add(this.cockpitRig.group);

    this.laserBeamRig = createLaserBeamRig();
    this.scene.add(this.laserBeamRig.group);

    const pCoreGeo = new THREE.CapsuleGeometry(0.1, 1.25, 4, 6).rotateX(Math.PI / 2);
    const pAuraGeo = new THREE.CapsuleGeometry(0.26, 1.65, 4, 8).rotateX(Math.PI / 2);
    const eCoreGeo = new THREE.OctahedronGeometry(0.26, 0);
    const eAuraGeo = new THREE.OctahedronGeometry(0.5, 0);
    this.sharedProjGeos.push(pCoreGeo, pAuraGeo, eCoreGeo, eAuraGeo);

    this.sharedProjWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Autonomous AI Wingmen Squadron (Port VIPER-2 & Starboard SPECTRE-3)
    for (const spec of WINGMAN_ROSTER) {
      const rig = createWingmanShipModel(spec.side, this.hullTextures, spec.boltColorHex);
      const startX = spec.side === 'port' ? -4.35 : 4.35;
      const startZ = PLAYER_Z + 1.1;
      rig.group.position.set(startX, 0, startZ);
      this.scene.add(rig.group);
      const baseMaxHp = getWingmanMaxHp(this.upgrades);
      this.wingmen.push({
        side: spec.side,
        callsign: spec.callsign,
        shortCode: spec.shortCode,
        accentHex: spec.accentHex,
        boltColorHex: spec.boltColorHex,
        rig,
        x: startX,
        y: 0,
        z: startZ,
        vx: 0,
        vz: 0,
        recoilZ: 0,
        hp: baseMaxHp,
        maxHp: baseMaxHp,
        shieldFlash: 0,
        hitFlashTimer: 0,
        invulnTimer: 0,
        fireCooldown: spec.side === 'port' ? 0.45 : 0.72,
        firingVisualTimer: 0,
        respawnTimer: 0,
        evading: false,
        assists: 0,
        exhaustAccum: 0,
      });
    }

    // Pooled 3D Homing Seeker Missiles
    for (let i = 0; i < this.MISSILE_POOL_SIZE; i++) {
      const rig = createHomingMissileModel();
      rig.group.visible = false;
      this.scene.add(rig.group);
      this.missiles.push({
        active: false,
        rig,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -20,
        speed: 18,
        age: 0,
        targetId: null,
        damage: 6,
        splashRadius: 3.4,
        trailAccum: 0,
      });
    }

    for (let i = 0; i < 128; i++) {
      const fromPlayer = i < this.PLAYER_PROJ_POOL_END;
      const projGroup = new THREE.Group();
      const auraMat = new THREE.MeshBasicMaterial({
        color: fromPlayer ? 0x00e5ff : 0xff6b2b,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMesh = new THREE.Mesh(fromPlayer ? pCoreGeo : eCoreGeo, this.sharedProjWhiteMat);
      const auraMesh = new THREE.Mesh(fromPlayer ? pAuraGeo : eAuraGeo, auraMat);
      projGroup.add(auraMesh);
      projGroup.add(coreMesh);
      projGroup.visible = false;
      this.scene.add(projGroup);

      this.projectiles.push({
        active: false,
        fromPlayer,
        fromWingman: false,
        wingmanSide: null,
        piercing: false,
        hitEnemyIds: new Set<string>(),
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        damage: 1,
        radius: fromPlayer ? 0.56 : 0.46,
        color: fromPlayer ? 0x00e5ff : 0xff6b2b,
        mesh: projGroup,
        auraMat,
      });
    }

    // Pooled 3D Explosion Shockwave Rings
    this.shockwaveGeo = new THREE.RingGeometry(0.58, 0.95, 28);
    this.shockwaveGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.shockwaveGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwaves.push({
        active: false,
        age: 0,
        life: 0.45,
        maxScale: 4.5,
        mesh,
        material: mat,
      });
    }

    const partGeo = new THREE.OctahedronGeometry(0.24, 0);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, this.PARTICLE_COUNT);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.5,
        scale: 0,
        color: new THREE.Color(0x00e5ff),
      });
      _dummy.position.set(0, -999, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.spawnTitlePreviewArmada();

    // Hardware GPU HDR Selective-Threshold UnrealBloom Post-Processing Pipeline
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
        0.36, // subtle selective HDR bloom so metallic starfighters stay grounded & realistic
        0.48, // tighter glow radius
        0.86, // higher threshold — only beams, thrusters, missiles & detonations bloom
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }

    this.syncBodyState('title');
    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.emitHud();
    this.lastTickMs = performance.now();
    this.scheduleNextTick(true);
  }

  private getShipRigSignature(shipId: ShipId): string {
    return `${shipId}|${JSON.stringify(this.shipCustomizations[shipId] ?? null)}`;
  }

  private swapPlayerShipModel(shipId: ShipId): void {
    const nextSignature = this.getShipRigSignature(shipId);
    if (nextSignature === this.playerRigSignature) {
      return;
    }
    this.playerRigSignature = nextSignature;
    const prevPos = this.playerRig.group.position.clone();
    const prevRot = this.playerRig.group.rotation.clone();
    this.scene.remove(this.playerRig.group);
    this.playerRig.dispose();
    this.playerRig = createPlayerShipModel(
      shipId,
      this.hullTextures,
      this.shipCustomizations[shipId],
    );
    this.playerRig.group.position.copy(prevPos);
    this.playerRig.group.rotation.copy(prevRot);
    this.scene.add(this.playerRig.group);
  }

  private onGlobalPointerUnlock = (e: PointerEvent): void => {
    if (this.phase !== 'title') return;
    const target = e.target as HTMLElement | null;
    const btn = target?.closest?.('button');
    if (btn && /\b(launch|deploy|start|play)\b/i.test(btn.textContent || '')) {
      return;
    }
    this.sound.unlock();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    window.addEventListener('pointerdown', this.onGlobalPointerUnlock, { passive: true });
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('pointerdown', this.onGlobalPointerUnlock);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }

  private isCodeAssignedElsewhere(code: string, excludeAction: ControlAction): boolean {
    const entries = Object.entries(this.keyBindings) as Array<[ControlAction, string]>;
    return entries.some(([action, boundCode]) => action !== excludeAction && boundCode === code);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (document.querySelector('[data-rebinding="true"]')) return;

    this.sound.unlock();
    const code = e.code;

    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === this.keyBindings.fire
    ) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if (tag === 'BUTTON' || document.querySelector('[role="dialog"]')) return;
      if (code === 'Enter' || code === 'Space') {
        this.startLevel(this.highestUnlockedLevel);
      }
      return;
    }

    if (code === 'Escape' || code === this.keyBindings.pause) {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }

    if (code === this.keyBindings.mute) {
      this.toggleMute();
      return;
    }

    if (
      code === 'KeyR' &&
      !this.isCodeAssignedElsewhere('KeyR', 'pause') &&
      (this.phase === 'playing' || this.phase === 'paused')
    ) {
      this.startLevel(this.currentLevelNumber);
      return;
    }

    if (this.phase !== 'playing') return;

    const wasHeld = this.heldKeys.has(code);
    this.heldKeys.add(code);

    if (
      code === this.keyBindings.fire ||
      (code === 'ArrowUp' && !this.isCodeAssignedElsewhere('ArrowUp', 'fire'))
    ) {
      this.fireBufferTimer = 0.14;
    }

    if (code === this.keyBindings.overdrive && !wasHeld) {
      this.activateOverdrive();
    }

    if (code === this.keyBindings.cockpit && !wasHeld) {
      this.toggleCameraMode();
    }

    if (code === this.keyBindings.wingmanOrder && !wasHeld) {
      this.cycleWingmanFormation();
    }

    if (code === this.keyBindings.missileLock && !wasHeld) {
      this.missilePaintingHeld = true;
      this.updateMissileLocks(0.08);
      this.emitHud();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
    if (e.code === this.keyBindings.missileLock && this.missilePaintingHeld) {
      this.missilePaintingHeld = false;
      if (this.phase === 'playing') {
        this.fireLockedMissiles();
      }
    }
  };

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.pointerFiring = true;
    this.fireBufferTimer = 0.14;
    this.updatePointerTargetX(e.clientX);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || !this.pointerFiring) return;
    this.updatePointerTargetX(e.clientX);
  };

  private onPointerUp = (): void => {
    this.pointerFiring = false;
    this.pointerMoveTargetX = null;
  };

  private updatePointerTargetX(clientX: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0) return;
    const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerMoveTargetX = THREE.MathUtils.clamp(
      norm * (PLAYFIELD_HALF_WIDTH - 1.4),
      -PLAYFIELD_HALF_WIDTH + 1.6,
      PLAYFIELD_HALF_WIDTH - 1.6,
    );
  }

  private clearInputs(): void {
    this.heldKeys.clear();
    this.pointerFiring = false;
    this.pointerMoveTargetX = null;
    this.touchMoveDir = 0;
    this.touchFiring = false;
    this.missilePaintingHeld = false;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(w * 0.5)),
        Math.max(1, Math.floor(h * 0.5)),
      );
    }
  }

  private syncBodyState(phase: GamePhase): void {
    this.phase = phase;
    this.sound.setPhase(phase);
    const datasetState =
      phase === 'victory' || phase === 'gameover'
        ? 'gameover'
        : phase === 'armory'
          ? 'paused'
          : phase;
    document.body.dataset.state = datasetState;
    document.body.dataset.phase = phase;
  }

  // Public Controls API for React UI

  public startNewGame(): void {
    this.startLevel(this.highestUnlockedLevel);
  }

  public startLevel(levelNumber: number): void {
    this.flushPendingProfileWrites();
    this.hudDirty = false;
    this.sound.setPaused(false);
    this.sound.setPhase('playing');
    this.sound.resetGameplayMusic();
    this.sound.unlock();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearInputs();

    const profile = loadLocalProfile();
    this.bankedCredits = profile.bankedCredits;
    this.pilotXp = profile.pilotXp;
    this.highestUnlockedLevel = profile.highestUnlockedLevel;
    this.levelStars = { ...profile.levelStars };
    this.bountyBoard = profile.bountyBoard;
    this.ownedShips = [...profile.ownedShips];
    this.selectedShip = profile.selectedShip;
    this.shipCustomizations = { ...profile.shipCustomizations };
    this.swapPlayerShipModel(this.selectedShip);

    const clampedLevel = Math.max(1, Math.min(this.highestUnlockedLevel, Math.round(levelNumber)));
    const levelSpec = getCampaignLevel(clampedLevel);
    this.currentLevelNumber = clampedLevel;
    this.totalWavesInLevel = levelSpec.waveCount;
    this.activeBossName = levelSpec.bossName;

    const ship = getShipSpec(this.selectedShip);
    this.ai.reset(profile.telemetryHistory, clampedLevel, levelSpec.difficultyBase);
    this.upgrades = createEmptyUpgrades();
    this.maxHp = getPlayerMaxHp(this.upgrades, ship);
    this.hp = this.maxHp;
    this.score = 0;
    this.runSurvivalSeconds = 0;
    this.runCredits = 0;
    this.totalCreditsEarnedThisRun = 0;
    this.combo = 0;
    this.comboDecayTimer = 0;
    this.damageTakenThisRun = 0;
    this.wave = 1;
    this.waveSeedOffset += 1;
    this.pendingDefeatTimer = 0;
    this.waveClearDelay = 0;
    this.warpBoostTimer = 1.4;
    this.playerX = 0;
    this.playerVx = 0;
    this.playerRecoilZ = 0;
    this.playerInvulnTimer = 1.4;
    this.gForceLateral = 0;
    this.gForceSurge = 0;
    this.cockpitRollRad = 0;
    this.cockpitPitchRad = 0;
    this.weaponHeat = 0;
    this.cockpitFiringFlash = 0;
    this.cockpitDamageAlert = 0;
    this.playerRig.group.visible = this.cameraMode === 'chase';
    this.cockpitRig.group.visible = this.cameraMode === 'cockpit';
    this.buffs = {
      rapidFireSec: 0,
      tripleSpreadSec: 0,
      shieldCharges: ship.startingShields,
      overdriveCharge: 35,
      overdriveActiveSec: 0,
      laserBeamActive: false,
    };
    this.deactivateLaserBeam();

    this.clearProjectilesAndPowerUps();
    this.missileAmmo = getMissileMaxAmmo(this.upgrades);
    this.missileRechargeTimer = 0;
    this.missileLockProgress.clear();
    this.activeMissileLocks = [];
    this.missilePaintingHeld = false;
    this.hunterDiveCooldown = 2.2;
    this.meteorSpawnTimer = 2.2;
    this.resetWingmenForWave(true);
    this.spawnWave(1);
    this.syncBodyState('playing');
    this.lastTickMs = performance.now();
    this.pushAiAlert(
      `LEVEL ${levelSpec.levelNumber} · ${levelSpec.title.toUpperCase()}`,
      `Wingmen VIPER-2 & SPECTRE-3 on station. Dense asteroid field ahead — direct meteor impact is 100% lethal!`,
      'info',
    );
    this.emitHud();
  }

  /**
   * Optional verification hook triggered only via explicit URL query params (?autostart=1&boss=1&laser=3&meteor=1&powerup=1&formation=INTERCEPT).
   */
  public configureTestEncounter(options: {
    boss?: boolean;
    laserLevel?: number;
    phase2?: boolean;
    meteor?: boolean;
    powerup?: boolean;
    shipId?: ShipId;
    formation?: WingmanFormation;
    missiles?: boolean;
  }): void {
    if (options.shipId) {
      const targetShip = getShipSpec(options.shipId);
      if (targetShip) {
        this.selectedShip = targetShip.id;
        if (!this.ownedShips.includes(targetShip.id)) {
          this.ownedShips = [...this.ownedShips, targetShip.id];
        }
        this.swapPlayerShipModel(targetShip.id);
      }
    }
    if (options.formation) {
      this.wingmanFormation = options.formation;
    }
    if (options.laserLevel && options.laserLevel >= 1) {
      this.upgrades = {
        ...this.upgrades,
        laserBeam: Math.min(UPGRADE_MAX_LEVEL.laserBeam, Math.max(1, Math.round(options.laserLevel))),
      };
    }
    if (options.boss) {
      this.currentLevelNumber = 5;
      const bossSpec = getCampaignLevel(5);
      this.totalWavesInLevel = bossSpec.waveCount;
      this.wave = bossSpec.waveCount;
      this.ai.setWave(this.wave);
      this.spawnWave(this.wave);
      if (options.phase2) {
        const boss = this.enemies.find((e) => e.isBoss);
        if (boss) boss.hp = Math.max(1, Math.round(boss.maxHp * 0.42));
      }
    }
    if (options.meteor) {
      this.spawnMeteor(-7.6, -18.5, 1.42, 2.4, METEOR_MAX_SPEED_Z);
      this.spawnMeteor(6.4, -7.2, 1.28, -2.0, METEOR_MAX_SPEED_Z + 1.0);
      this.spawnMeteor(-12.2, -26.5, 1.15, 3.1, METEOR_MAX_SPEED_Z + 1.5);
      this.meteorSpawnTimer = 1.6;
    }
    if (options.powerup) {
      this.spawnPowerUpAt(-5.4, -1.5, 'overdrive');
      this.spawnPowerUpAt(0.0, -3.5, 'rapid_fire');
      this.spawnPowerUpAt(5.4, -1.5, 'shield');
    }
    if (options.missiles) {
      this.missileAmmo = getMissileMaxAmmo(this.upgrades);
      this.updateMissileLocks(0.05, true);
    }
    this.emitHud();
  }

  private deactivateLaserBeam(): void {
    this.buffs.laserBeamActive = false;
    this.laserDamageTickAccum = 0;
    this.laserBeamRig.group.visible = false;
    this.laserBeamRig.impactLight.intensity = 0;
    this.sound.setLaserBeamAudio(false, 1, false);
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.clearInputs();
      this.deactivateLaserBeam();
      this.flushPendingProfileWrites();
      this.playerRig.group.visible = this.cameraMode === 'chase';
      this.sound.setPaused(true);
      this.syncBodyState('paused');
      this.emitHud();
    } else if (!paused && this.phase === 'paused') {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      this.clearInputs();
      this.sound.setPaused(false);
      this.syncBodyState('playing');
      this.lastTickMs = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.deactivateLaserBeam();
    this.flushPendingProfileWrites();
    this.clearProjectilesAndPowerUps();
    this.sound.setPaused(false);
    this.aiInterceptMarker.group.visible = false;
    this.spawnTitlePreviewArmada();
    this.playerX = 0;
    this.playerVx = 0;
    this.gForceLateral = 0;
    this.gForceSurge = 0;
    this.cockpitRollRad = 0;
    this.cockpitPitchRad = 0;
    this.cockpitRig.group.visible = false;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(0, 0, PLAYER_Z);
    this.playerRig.group.rotation.set(0, 0, 0);
    if (this.camera.fov !== 48) {
      this.camera.fov = 48;
      this.camera.updateProjectionMatrix();
    }
    this.syncBodyState('title');
    this.emitHud();
  }

  public resetAiMemory(): void {
    const profile = resetLocalAiTelemetry();
    this.ai.reset(profile.telemetryHistory, this.currentLevelNumber);
    this.emitHud();
  }

  public claimBounty(contractId: string): {
    success: boolean;
    creditsAwarded: number;
    xpAwarded: number;
    claimedTitle: string | null;
  } {
    this.sound.unlock();
    this.flushPendingProfileWrites();
    const res = claimBountyContract(contractId);
    if (!res.success) {
      return { success: false, creditsAwarded: 0, xpAwarded: 0, claimedTitle: null };
    }
    this.bountyBoard = res.profile.bountyBoard;
    this.bankedCredits = res.profile.bankedCredits;
    this.pilotXp = res.profile.pilotXp;
    this.sound.playPowerUp();
    this.emitHud();
    return {
      success: true,
      creditsAwarded: res.creditsAwarded,
      xpAwarded: res.xpAwarded,
      claimedTitle: res.claimedTitle,
    };
  }

  public rerollBounty(contractId: string): boolean {
    this.sound.unlock();
    this.flushPendingProfileWrites();
    const res = rerollDailyBountyContract(contractId);
    if (!res.success) return false;
    this.bountyBoard = res.profile.bountyBoard;
    this.sound.playAdaptationPing();
    this.emitHud();
    return true;
  }

  /**
   * Optional verification hook triggered only via explicit ?bounty=1 URL param.
   */
  public seedClaimableBountyForTest(): void {
    const firstDaily = this.bountyBoard.dailyBounties[0];
    if (!firstDaily || firstDaily.claimed) return;
    const needed = Math.max(0, firstDaily.target - firstDaily.progress);
    if (needed > 0) {
      this.advanceBounties({ [firstDaily.metric]: needed });
    }
  }

  private flushPendingProfileWrites(): void {
    if (this.bountyDirty) {
      saveBountyBoardState(this.bountyBoard);
      this.bountyDirty = false;
    }
    if (this.pendingTelemetrySample) {
      saveLocalTelemetrySample(this.pendingTelemetrySample);
      this.pendingTelemetrySample = null;
    }
  }

  private advanceBounties(delta: BountyProgressDelta): void {
    const { board, newlyCompleted } = applyBountyProgress(this.bountyBoard, delta);
    this.bountyBoard = board;
    this.bountyDirty = true;
    if (newlyCompleted.length > 0) {
      const first = newlyCompleted[0];
      this.sound.playPowerUp();
      this.pushAiAlert(
        `${first.kind === 'daily' ? 'DAILY BOUNTY' : 'DISPATCH MISSION'} COMPLETE`,
        `${first.title} finished — claim +${first.creditReward.toLocaleString()} CR & +${first.xpReward} XP in Mission Dispatch.`,
        'info',
      );
      this.hudDirty = true;
    }
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.emitHud();
    return muted;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.sound.unlock();
    this.sound.setMusicEnabled(enabled);
    this.emitHud();
  }

  public setMusicVolume(volume: number): void {
    this.sound.unlock();
    this.sound.setMusicVolume(volume);
    this.emitHud();
  }

  public setSfxVolume(volume: number): void {
    this.sound.unlock();
    this.sound.setSfxVolume(volume);
    this.emitHud();
  }

  public setCameraMode(mode: CameraMode): void {
    if (this.cameraMode === mode) {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.cockpitRig.group.visible = mode === 'cockpit';
        this.playerRig.group.visible = mode === 'chase';
      }
      return;
    }
    this.cameraMode = mode;
    const isActiveCombat = this.phase === 'playing' || this.phase === 'paused';
    this.cockpitRig.group.visible = isActiveCombat && mode === 'cockpit';
    this.playerRig.group.visible = !isActiveCombat || mode === 'chase';
    const targetFov = mode === 'cockpit' && isActiveCombat ? 67 : 49;
    if (this.camera.fov !== targetFov) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
    if (isActiveCombat) {
      if (mode === 'cockpit') {
        this.camera.position.set(this.playerX, 1.25, PLAYER_Z - 0.35);
        _camLookCurrent.set(this.playerX * 0.88, 0.38, -24);
      } else {
        const aspect = this.camera.aspect || 1.6;
        const portraitBoost = aspect < 1.1 ? (1.1 - aspect) * 23.5 : 0;
        this.camera.position.set(
          this.playerX * (aspect < 1.0 ? 0.18 : 0.28),
          19.2 + portraitBoost * 0.78,
          33.5 + portraitBoost * 1.15,
        );
        _camLookCurrent.set(this.playerX * 0.14, -0.9, -0.8);
      }
      this.camera.lookAt(_camLookCurrent);
    }
    this.sound.playAdaptationPing();
    this.emitHud();
  }

  public toggleCameraMode(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.sound.unlock();
    this.setCameraMode(this.cameraMode === 'chase' ? 'cockpit' : 'chase');
  }

  public setWingmanFormation(mode: WingmanFormation): void {
    if (this.wingmanFormation === mode) return;
    this.wingmanFormation = mode;
    this.sound.playAdaptationPing();
    for (const w of this.wingmen) {
      if (w.respawnTimer <= 0) {
        w.shieldFlash = Math.max(w.shieldFlash, 0.28);
      }
    }
    this.emitHud();
  }

  public cycleWingmanFormation(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.sound.unlock();
    this.setWingmanFormation(getNextWingmanFormation(this.wingmanFormation));
  }

  public updateKeyBinding(action: ControlAction, code: string): KeyBindings {
    const next: KeyBindings = { ...this.keyBindings };
    const existingAction = (Object.entries(next) as Array<[ControlAction, string]>).find(
      ([act, bound]) => act !== action && bound === code,
    )?.[0];
    if (existingAction) {
      // Swap bindings cleanly so two actions never collide
      next[existingAction] = next[action];
    }
    next[action] = code;
    const profile = saveStoredKeyBindings(next);
    this.keyBindings = { ...profile.keyBindings };
    this.clearInputs();
    this.emitHud();
    return { ...this.keyBindings };
  }

  public resetKeyBindings(): KeyBindings {
    const profile = resetStoredKeyBindings();
    this.keyBindings = { ...profile.keyBindings };
    this.clearInputs();
    this.emitHud();
    return { ...this.keyBindings };
  }

  public setTouchMove(dir: -1 | 0 | 1): void {
    this.touchMoveDir = dir;
  }

  public setTouchFire(firing: boolean): void {
    this.sound.unlock();
    this.touchFiring = firing;
    if (firing) this.fireBufferTimer = 0.14;
  }

  public activateOverdrive(): void {
    if (this.phase !== 'playing') return;
    if (this.buffs.overdriveCharge < 100 || this.buffs.overdriveActiveSec > 0) return;
    this.buffs.overdriveCharge = 0;
    this.buffs.overdriveActiveSec = getOverdriveDuration(this.upgrades);
    this.trauma = Math.min(1, this.trauma + 0.38);
    this.spawnShockwave(this.playerX, 0.2, PLAYER_Z, 0xc084fc, 8.5, 0.55);
    this.sound.playOverdriveBeam();
    this.advanceBounties({ overdrives_used: 1 });
    this.pushAiAlert(
      'OVERDRIVE SINGULARITY',
      'Supercharged piercing rail-salvos engaged — ALIEN CORE evasion lock temporarily disrupted.',
      'info',
    );
    this.emitHud();
  }

  public getTotalAvailableCredits(): number {
    return this.bankedCredits + this.runCredits;
  }

  private spendCredits(cost: number): boolean {
    if (this.getTotalAvailableCredits() < cost) return false;
    const fromRun = Math.min(this.runCredits, cost);
    this.runCredits -= fromRun;
    const fromBank = cost - fromRun;
    if (fromBank > 0) {
      const profile = loadLocalProfile();
      profile.bankedCredits = Math.max(0, profile.bankedCredits - fromBank);
      this.bankedCredits = profile.bankedCredits;
      persistLocalProfile(profile);
    }
    return true;
  }

  public selectOrBuyShip(shipId: ShipId): boolean {
    const res = purchaseAndSelectShip(shipId, this.runCredits);
    if (!res.success) return false;

    this.bankedCredits = res.profile.bankedCredits;
    this.runCredits = Math.max(0, this.runCredits - res.creditsSpentFromRun);
    this.ownedShips = [...res.profile.ownedShips];
    this.selectedShip = res.profile.selectedShip;
    this.swapPlayerShipModel(this.selectedShip);

    const spec = getShipSpec(this.selectedShip);
    const prevMax = this.maxHp;
    this.maxHp = getPlayerMaxHp(this.upgrades, spec);
    if (this.maxHp > prevMax) {
      this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMax));
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
    }
    if (spec.startingShields > this.buffs.shieldCharges) {
      this.buffs.shieldCharges = spec.startingShields;
    }

    this.sound.playPowerUp();
    this.emitHud();
    return true;
  }

  public updateShipCustomization(
    shipId: ShipId,
    customization: Partial<ShipCustomization>,
  ): boolean {
    this.sound.unlock();
    const res = saveStoredShipCustomization(shipId, customization);
    if (!res.success) return false;
    this.shipCustomizations = { ...res.profile.shipCustomizations };
    if (shipId === this.selectedShip) {
      this.swapPlayerShipModel(this.selectedShip);
    }
    this.sound.playAdaptationPing();
    this.emitHud();
    return true;
  }

  public resetShipCustomization(shipId: ShipId): boolean {
    this.sound.unlock();
    const res = resetStoredShipCustomization(shipId);
    if (!res.success) return false;
    this.shipCustomizations = { ...res.profile.shipCustomizations };
    if (shipId === this.selectedShip) {
      this.swapPlayerShipModel(this.selectedShip);
    }
    this.sound.playAdaptationPing();
    this.emitHud();
    return true;
  }

  public purchaseUpgrade(key: keyof UpgradeLevels): boolean {
    const current = this.upgrades[key];
    if (current >= UPGRADE_MAX_LEVEL[key]) return false;
    const cost = getUpgradeCost(key, current);
    if (!this.spendCredits(cost)) return false;

    this.upgrades = { ...this.upgrades, [key]: current + 1 };
    const ship = getShipSpec(this.selectedShip);
    if (key === 'hull') {
      this.maxHp = getPlayerMaxHp(this.upgrades, ship);
      this.hp = Math.min(this.maxHp, this.hp + 1);
    } else if (key === 'shieldCore') {
      this.buffs.shieldCharges = Math.min(6, this.buffs.shieldCharges + 1);
    } else if (key === 'wingmen') {
      const nextMaxHp = getWingmanMaxHp(this.upgrades);
      for (const w of this.wingmen) {
        w.maxHp = nextMaxHp;
        w.hp = Math.min(nextMaxHp, w.hp + 2);
        if (w.respawnTimer > 0) {
          w.respawnTimer = 0;
          w.hp = nextMaxHp;
          w.rig.group.visible = true;
        }
      }
    } else if (key === 'missilePod') {
      const nextMax = getMissileMaxAmmo(this.upgrades);
      this.missileAmmo = Math.min(nextMax, this.missileAmmo + 2);
    }
    this.sound.playPowerUp();
    this.emitHud();
    return true;
  }

  public purchaseOrdnance(key: OrdnanceKey): boolean {
    const cost = ORDNANCE_COSTS[key];
    if (key === 'hull_patch' && this.hp >= this.maxHp) return false;
    if (key === 'shield_cell' && this.buffs.shieldCharges >= 6) return false;
    if (key === 'overdrive_core' && this.buffs.overdriveCharge >= 100) return false;
    if (!this.spendCredits(cost)) return false;

    if (key === 'hull_patch') {
      this.hp = Math.min(this.maxHp, this.hp + 2);
    } else if (key === 'shield_cell') {
      this.buffs.shieldCharges = Math.min(6, this.buffs.shieldCharges + 1);
    } else if (key === 'overdrive_core') {
      this.buffs.overdriveCharge = Math.min(100, this.buffs.overdriveCharge + 50);
    }
    this.sound.playPowerUp();
    this.emitHud();
    return true;
  }

  public proceedFromArmory(): void {
    if (this.phase !== 'armory') return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearInputs();
    this.wave += 1;
    this.warpBoostTimer = 1.6;
    this.playerRig.group.visible = this.cameraMode === 'chase';
    this.cockpitRig.group.visible = this.cameraMode === 'cockpit';
    const ship = getShipSpec(this.selectedShip);
    const targetWaveShields = Math.min(6, ship.startingShields + this.upgrades.shieldCore);
    if (this.buffs.shieldCharges < targetWaveShields) {
      this.buffs.shieldCharges = targetWaveShields;
    }
    this.ai.setWave(this.wave);
    this.clearMeteors();
    this.resetWingmenForWave(false);
    this.meteorSpawnTimer = 1.8;
    this.spawnWave(this.wave);
    this.syncBodyState('playing');
    this.lastTickMs = performance.now();
    this.emitHud();
  }

  public getTelemetry() {
    return this.ai.getSnapshot();
  }

  // Spawning & Entity Management

  private clearEnemies(): void {
    for (const enemy of this.enemies) {
      this.scene.remove(enemy.mesh);
      enemy.dispose();
    }
    this.enemies = [];
  }

  private clearMeteors(): void {
    for (const m of this.meteors) {
      this.scene.remove(m.mesh);
      m.dispose();
    }
    this.meteors = [];
  }

  private clearProjectilesAndPowerUps(): void {
    for (const p of this.projectiles) {
      p.active = false;
      p.hitEnemyIds.clear();
      p.mesh.visible = false;
    }
    for (const m of this.missiles) {
      m.active = false;
      m.targetId = null;
      m.rig.group.visible = false;
    }
    for (const pu of this.powerUps) {
      this.scene.remove(pu.mesh);
      pu.dispose();
    }
    this.powerUps = [];
    this.clearMeteors();
  }

  private spawnTitlePreviewArmada(): void {
    this.clearEnemies();
    const previewSpecs = [
      { cls: 'commander' as EnemyClass, x: 0, z: -15.5, y: 1.5, boss: false },
      { cls: 'dodger' as EnemyClass, x: -6.2, z: -12.6, y: 0.8, boss: false },
      { cls: 'dodger' as EnemyClass, x: 6.2, z: -12.6, y: 0.8, boss: false },
      { cls: 'hunter' as EnemyClass, x: -11.2, z: -9.4, y: 0.35, boss: false },
      { cls: 'hunter' as EnemyClass, x: -3.8, z: -8.6, y: 0.25, boss: false },
      { cls: 'hunter' as EnemyClass, x: 3.8, z: -8.6, y: 0.25, boss: false },
      { cls: 'hunter' as EnemyClass, x: 11.2, z: -9.4, y: 0.35, boss: false },
    ];

    previewSpecs.forEach((spec, idx) => {
      const built = createAlienModel(spec.cls, spec.boss, this.hullTextures);
      built.group.position.set(spec.x, spec.y, spec.z);
      this.scene.add(built.group);
      this.enemies.push({
        id: `preview_${idx}`,
        enemyClass: spec.cls,
        isBoss: spec.boss,
        mesh: built.group,
        flashMaterials: built.flashMaterials,
        animatedParts: built.animatedParts,
        slotX: spec.x,
        slotY: spec.y,
        slotZ: spec.z,
        x: spec.x,
        y: spec.y,
        z: spec.z,
        vx: 0,
        vz: 0,
        hitRecoilZ: 0,
        diveState: 'formation',
        diveTimer: 0,
        diveOriginX: spec.x,
        diveOriginZ: spec.z,
        diveTargetX: 0,
        diveSide: idx % 2 === 0 ? -1 : 1,
        diveCooldown: 2.5,
        dodgeOffsetX: 0,
        dodgeCooldown: 0,
        dodgeVisualRoll: 0,
        hp: 3,
        maxHp: 3,
        scoreValue: 140,
        creditValue: 10,
        hitFlashTimer: 0,
        attackWindup: 0,
        attackPendingType: null,
        dying: false,
        deathTimer: 0,
        radius: 1.35,
        phaseOffset: idx * 0.85,
        bossAttackTimer: 3,
        bossHitPulse: 0,
        dispose: built.dispose,
      });
    });
  }

  private spawnWave(waveNumber: number): void {
    this.clearEnemies();
    const snap = this.ai.getSnapshot();
    const config = generateLevelWaveConfig(
      this.currentLevelNumber,
      waveNumber,
      snap.strategy,
      snap.difficultyMultiplier,
      this.waveSeedOffset,
    );
    this.waveTitle = config.title;
    this.totalWavesInLevel = config.totalWavesInLevel;
    this.activeBossName = config.bossName;
    this.formationOffsetX = 0;
    this.formationDir = 1;
    this.formationDropZ = 0;
    this.formationMarchSpeed = config.marchSpeed;
    this.formationFireInterval = config.fireInterval;
    this.formationFireTimer = 1.6;

    for (let i = 0; i < config.enemies.length; i++) {
      const spec = config.enemies[i];
      const built = createAlienModel(spec.enemyClass, spec.isBoss, this.hullTextures);
      built.group.position.set(spec.slotX, spec.slotY, spec.slotZ - 18);
      this.scene.add(built.group);
      this.enemies.push({
        id: spec.id,
        enemyClass: spec.enemyClass,
        isBoss: spec.isBoss,
        mesh: built.group,
        flashMaterials: built.flashMaterials,
        animatedParts: built.animatedParts,
        slotX: spec.slotX,
        slotY: spec.slotY,
        slotZ: spec.slotZ,
        x: spec.slotX,
        y: spec.slotY,
        z: spec.slotZ - 18,
        vx: 0,
        vz: 0,
        hitRecoilZ: 0,
        diveState: 'formation',
        diveTimer: 0,
        diveOriginX: spec.slotX,
        diveOriginZ: spec.slotZ,
        diveTargetX: 0,
        diveSide: i % 2 === 0 ? -1 : 1,
        diveCooldown: 2.0 + (i % 4) * 0.7,
        dodgeOffsetX: 0,
        dodgeCooldown: 0,
        dodgeVisualRoll: 0,
        hp: spec.hp,
        maxHp: spec.maxHp,
        scoreValue: spec.scoreValue,
        creditValue: spec.creditValue,
        hitFlashTimer: 0,
        attackWindup: 0,
        attackPendingType: null,
        dying: false,
        deathTimer: 0,
        radius: spec.isBoss ? 3.8 : spec.enemyClass === 'commander' ? 1.95 : 1.32,
        phaseOffset: i * 0.72,
        bossAttackTimer: 2.2,
        bossHitPulse: 0,
        dispose: built.dispose,
      });
    }

    if (config.isBossWave) {
      this.pushAiAlert(
        `BOSS ENGAGEMENT · ${config.bossName}`,
        'ALIEN CORE Dreadnought entering sector. Predictive escort sync and multi-phase sweeps armed.',
        'warning',
      );
    }
  }

  private pushAiAlert(title: string, text: string, tone: 'info' | 'warning' | 'adapted'): void {
    this.aiAlertSeq += 1;
    this.aiAlert = { id: this.aiAlertSeq, title, text, tone };
    this.aiAlertTimer = 5.0;
  }

  private spawnProjectile(
    fromPlayer: boolean,
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    damage: number,
    color: number,
    piercing = false,
    fromWingman = false,
    wingmanSide: WingmanSide | null = null,
  ): void {
    const startIdx = fromPlayer ? 0 : this.PLAYER_PROJ_POOL_END;
    const endIdx = fromPlayer ? this.PLAYER_PROJ_POOL_END : this.projectiles.length;
    for (let i = startIdx; i < endIdx; i++) {
      const p = this.projectiles[i];
      if (!p.active) {
        p.active = true;
        p.fromPlayer = fromPlayer;
        p.fromWingman = fromWingman;
        p.wingmanSide = wingmanSide;
        p.piercing = piercing;
        p.hitEnemyIds.clear();
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = vx;
        p.vz = vz;
        p.damage = damage;
        p.radius = piercing ? 0.92 : fromWingman ? 0.48 : fromPlayer ? 0.56 : 0.46;
        p.color = color;
        p.auraMat.color.setHex(color);
        p.mesh.position.set(x, y, z);
        p.mesh.rotation.set(0, fromPlayer ? Math.atan2(vx, vz) : 0, 0);
        const sxy = piercing ? 2.1 : fromWingman ? 0.84 : 1.05;
        const sz = piercing ? 1.9 : fromWingman ? 0.96 : 1.15;
        p.mesh.scale.set(sxy, sxy, sz);
        p.mesh.visible = true;
        return;
      }
    }
  }

  private spawnShockwave(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale = 5.0,
    life = 0.42,
  ): void {
    const slot = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % this.shockwaves.length;
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.maxScale = maxScale;
    slot.material.color.setHex(colorHex);
    slot.material.opacity = 0.9;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(0.35);
    slot.mesh.visible = true;
  }

  private updateShockwaves(dt: number): void {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const p = s.age / s.life;
      const eased = 1 - Math.pow(1 - p, 2.4);
      s.mesh.scale.setScalar(0.35 + eased * s.maxScale);
      s.material.opacity = (1 - p) * 0.82;
    }
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 9,
    scale = 1.0,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.PARTICLE_COUNT;

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      const spd = speed * (0.45 + Math.random() * 0.85);
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(theta) * Math.cos(phi) * spd;
      slot.vy = Math.sin(phi) * spd * 0.7;
      slot.vz = Math.sin(theta) * Math.cos(phi) * spd;
      slot.age = 0;
      slot.life = 0.28 + Math.random() * 0.4;
      slot.scale = scale * (0.65 + Math.random() * 0.85);
      slot.color.setHex(colorHex);
    }
  }

  private spawnExhaustParticle(x: number, y: number, z: number, colorHex: number): void {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.PARTICLE_COUNT;
    slot.active = true;
    slot.x = x + (Math.random() - 0.5) * 0.3;
    slot.y = y + (Math.random() - 0.5) * 0.12;
    slot.z = z;
    slot.vx = (Math.random() - 0.5) * 1.2;
    slot.vy = (Math.random() - 0.5) * 0.4;
    slot.vz = 18 + Math.random() * 10;
    slot.age = 0;
    slot.life = 0.22 + Math.random() * 0.14;
    slot.scale = 0.48 + Math.random() * 0.35;
    slot.color.setHex(colorHex);
  }

  private spawnPowerUpAt(x: number, z: number, type: PowerUpType): void {
    const built = createPowerUpModel(type);
    built.group.position.set(x, 0.28, z);
    this.scene.add(built.group);

    this.powerUps.push({
      id: this.powerUpIdSeq++,
      type,
      x,
      y: 0.28,
      z,
      mesh: built.group,
      coreGroup: built.coreGroup,
      outerRing: built.outerRing,
      innerRing: built.innerRing,
      beaconMesh: built.beaconMesh,
      dispose: built.dispose,
    });
  }

  private maybeSpawnPowerUp(x: number, z: number, guaranteed = false): void {
    // Tightened power-up economy: drops are significantly rarer and more impactful
    const mods = this.ai.getModifiers();
    const chance = guaranteed ? 1.0 : Math.min(0.125, 0.062 + mods.powerUpDropBoost * 0.45);
    if (Math.random() > chance) return;

    const pool: PowerUpType[] =
      this.hp <= 2
        ? ['repair', 'shield', 'rapid_fire', 'triple_spread', 'repair']
        : ['rapid_fire', 'triple_spread', 'shield', 'overdrive', 'repair'];
    const type = pool[Math.floor(Math.random() * pool.length)];
    this.spawnPowerUpAt(x, z, type);
  }

  private firePlayerWeapon(): void {
    this.cockpitFiringFlash = 1.0;
    const ship = getShipSpec(this.selectedShip);
    const resolved = resolveShipPalette(ship, this.shipCustomizations[this.selectedShip]);
    const dmg = getPlayerBoltDamage(this.upgrades, ship);
    const isOverdrive = this.buffs.overdriveActiveSec > 0;
    const isSpread = this.buffs.tripleSpreadSec > 0;
    const speed = isOverdrive ? -56 : -44;
    const primaryLaserHex = resolved.palette.glow;
    const secondaryLaserHex = resolved.palette.accent;

    if (isOverdrive) {
      this.spawnProjectile(true, this.playerX, 0.08, PLAYER_Z - 1.9, 0, speed, dmg + 2, primaryLaserHex, true);
      this.spawnProjectile(true, this.playerX - 1.35, 0.08, PLAYER_Z - 1.5, -2.6, speed, dmg + 1, secondaryLaserHex, true);
      this.spawnProjectile(true, this.playerX + 1.35, 0.08, PLAYER_Z - 1.5, 2.6, speed, dmg + 1, secondaryLaserHex, true);
      this.ai.recordShotFired(3);
      this.sound.playPlayerLaser(true);
    } else if (ship.weaponStyle === 'hyper_lance') {
      this.spawnProjectile(true, this.playerX, 0.08, PLAYER_Z - 2.1, 0, speed * 1.16, dmg + 1, primaryLaserHex, true);
      this.spawnProjectile(true, this.playerX - 1.35, 0.08, PLAYER_Z - 1.6, -1.8, speed * 1.1, dmg, secondaryLaserHex);
      this.spawnProjectile(true, this.playerX + 1.35, 0.08, PLAYER_Z - 1.6, 1.8, speed * 1.1, dmg, secondaryLaserHex);
      this.ai.recordShotFired(3);
      this.sound.playPlayerLaser(true);
    } else if (ship.weaponStyle === 'plasma_fan') {
      const angles = [-5.8, -2.8, 0, 2.8, 5.8];
      for (let idx = 0; idx < angles.length; idx++) {
        const vx = angles[idx];
        const hex = idx % 2 === 0 ? primaryLaserHex : secondaryLaserHex;
        this.spawnProjectile(true, this.playerX + vx * 0.2, 0.08, PLAYER_Z - 1.6, vx, speed * 0.98, dmg, hex);
      }
      this.ai.recordShotFired(angles.length);
      this.sound.playPlayerLaser(true);
    } else if (isSpread || ship.weaponStyle === 'heavy_triple') {
      this.spawnProjectile(true, this.playerX, 0.08, PLAYER_Z - 1.9, 0, speed, dmg, primaryLaserHex);
      this.spawnProjectile(true, this.playerX - 1.4, 0.08, PLAYER_Z - 1.4, -4.8, speed * 0.96, dmg, secondaryLaserHex);
      this.spawnProjectile(true, this.playerX + 1.4, 0.08, PLAYER_Z - 1.4, 4.8, speed * 0.96, dmg, secondaryLaserHex);
      this.ai.recordShotFired(3);
      this.sound.playPlayerLaser(true);
    } else if (ship.weaponStyle === 'quad_rail') {
      this.spawnProjectile(true, this.playerX - 1.55, 0.15, PLAYER_Z - 1.5, -1.6, speed * 1.05, dmg, primaryLaserHex);
      this.spawnProjectile(true, this.playerX + 1.55, 0.15, PLAYER_Z - 1.5, 1.6, speed * 1.05, dmg, primaryLaserHex);
      this.spawnProjectile(true, this.playerX - 0.65, 0.08, PLAYER_Z - 1.85, 0, speed * 1.05, dmg, secondaryLaserHex);
      this.spawnProjectile(true, this.playerX + 0.65, 0.08, PLAYER_Z - 1.85, 0, speed * 1.05, dmg, secondaryLaserHex);
      this.ai.recordShotFired(4);
      this.sound.playPlayerLaser(true);
    } else if (ship.weaponStyle === 'angled_twin') {
      this.spawnProjectile(true, this.playerX - 1.65, 0.08, PLAYER_Z - 1.4, 1.4, speed * 1.06, dmg, primaryLaserHex);
      this.spawnProjectile(true, this.playerX + 1.65, 0.08, PLAYER_Z - 1.4, -1.4, speed * 1.06, dmg, primaryLaserHex);
      let count = 2;
      if (this.upgrades.weaponPower >= 2) {
        this.spawnProjectile(true, this.playerX, 0.08, PLAYER_Z - 1.9, 0, speed * 1.06, dmg, secondaryLaserHex);
        count = 3;
      }
      this.ai.recordShotFired(count);
      this.sound.playPlayerLaser(false);
    } else {
      this.spawnProjectile(true, this.playerX - 1.08, 0.08, PLAYER_Z - 1.45, 0, speed, dmg, primaryLaserHex);
      this.spawnProjectile(true, this.playerX + 1.08, 0.08, PLAYER_Z - 1.45, 0, speed, dmg, primaryLaserHex);
      let count = 2;
      if (this.upgrades.weaponPower >= 3) {
        this.spawnProjectile(true, this.playerX, 0.1, PLAYER_Z - 1.95, 0, speed * 1.04, dmg, secondaryLaserHex);
        count = 3;
      }
      this.ai.recordShotFired(count);
      this.sound.playPlayerLaser(false);
    }

    this.playerRecoilZ = 0.36;
    this.muzzleLightIntensity = isOverdrive ? 8.5 : 5.2;
    this.playerRig.muzzleLight.color.setHex(primaryLaserHex);
    this.spawnParticleBurst(this.playerX, 0.08, PLAYER_Z - 1.85, 5, primaryLaserHex, 7, 0.55);
  }

  private damagePlayer(): void {
    if (this.playerInvulnTimer > 0 || this.pendingDefeatTimer > 0) return;

    if (this.buffs.shieldCharges > 0) {
      this.buffs.shieldCharges -= 1;
      this.playerInvulnTimer = 0.9;
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.sound.playEnemyHit();
      this.spawnShockwave(this.playerX, 0.25, PLAYER_Z, 0x38bdf8, 5.2, 0.36);
      this.spawnParticleBurst(this.playerX, 0.25, PLAYER_Z, 18, 0x38bdf8, 11, 1.0);
      this.emitHud();
      return;
    }

    this.hp = Math.max(0, this.hp - 1);
    this.damageTakenThisRun += 1;
    this.combo = 0;
    this.playerHitFlash = 0.15;
    this.cockpitDamageAlert = 1.0;
    this.playerInvulnTimer = 1.15;
    this.hitstopTimer = 0.055;
    this.trauma = Math.min(1, this.trauma + 0.68);
    this.sound.playPlayerHit();
    this.spawnParticleBurst(this.playerX, 0.25, PLAYER_Z, 22, 0xff5a1f, 13, 1.2);

    this.ai.recordPlayerDamaged(this.hp, this.maxHp);

    if (this.hp <= 0) {
      this.pendingDefeatTimer = 0.55;
      this.spawnShockwave(this.playerX, 0.3, PLAYER_Z, 0xff5a1f, 7.5, 0.52);
      this.spawnParticleBurst(this.playerX, 0.35, PLAYER_Z, 38, 0xff6b2b, 17, 1.55);
      this.sound.playExplosion(true);
    }

    this.emitHud();
  }

  /**
   * Direct asteroid meteor impact inflicts 100% catastrophic hull loss,
   * shattering shields and destroying the starfighter immediately.
   */
  private destroyPlayerByMeteor(): void {
    if (this.pendingDefeatTimer > 0) return;

    const lostHp = Math.max(1, this.hp);
    this.buffs.shieldCharges = 0;
    this.hp = 0;
    this.damageTakenThisRun += lostHp;
    this.combo = 0;
    this.playerHitFlash = 0.22;
    this.cockpitDamageAlert = 1.0;
    this.hitstopTimer = 0.095;
    this.trauma = 1.0;
    this.pendingDefeatTimer = 0.72;

    this.sound.playPlayerHit();
    this.sound.playExplosion(true);
    this.explosionLight.position.set(this.playerX, 1.2, PLAYER_Z);
    this.explosionLight.color.setHex(0xff5a1f);
    this.explosionLightIntensity = 48;

    this.spawnShockwave(this.playerX, 0.35, PLAYER_Z, 0xff5a1f, 9.5, 0.62);
    this.spawnShockwave(this.playerX, 0.35, PLAYER_Z, 0xffd166, 6.2, 0.45);
    this.spawnParticleBurst(this.playerX, 0.35, PLAYER_Z, 54, 0xff5a1f, 20, 1.75);
    this.spawnParticleBurst(this.playerX, 0.35, PLAYER_Z, 26, 0xffe49e, 16, 1.25);

    this.ai.recordPlayerDamaged(0, this.maxHp);
    this.pushAiAlert(
      'CATASTROPHIC ASTEROID IMPACT',
      'Direct meteor strike — 100% hull integrity lost.',
      'warning',
    );
    this.emitHud();
  }

  private finishRun(outcome: 'victory' | 'gameover'): void {
    this.deactivateLaserBeam();
    const snap = this.ai.getSnapshot();
    const levelSpec = getCampaignLevel(this.currentLevelNumber);
    const actSpec = getCampaignAct(levelSpec.actNumber);

    if (outcome === 'victory') {
      this.advanceBounties({ waves_cleared: 1, levels_cleared: 1 });
    }
    this.pendingTelemetrySample = null;
    this.flushPendingProfileWrites();

    const clearBonus = outcome === 'victory' ? levelSpec.clearCreditBonus : 0;
    const creditsToBank = this.runCredits + clearBonus;
    const starsEarned = outcome === 'victory' ? computeLevelStars(this.damageTakenThisRun, snap.accuracy) : 0;
    const xpEarned =
      Math.round(snap.enemiesDefeated * 12) +
      (outcome === 'victory' ? levelSpec.clearXpReward + starsEarned * 45 : Math.round(this.wave * 35));

    const survivalSeconds = Math.max(0, Math.round(this.runSurvivalSeconds));
    const profile = saveLocalProfileRun({
      score: this.score,
      survivalTime: survivalSeconds,
      creditsEarned: creditsToBank,
      xpEarned,
      levelNumber: this.currentLevelNumber,
      clearedLevel: outcome === 'victory',
      starsEarned,
      waveReached: this.wave,
      kills: snap.enemiesDefeated,
      telemetrySample: {
        shotsFired: snap.shotsFired,
        shotsHit: snap.shotsHit,
        fireRatePerSec: snap.fireRatePerSec,
        favoredZone: snap.favoredZone,
        favoredDirection: snap.favoredDirection,
      },
    });
    this.bestScore = profile.bestScore;
    this.bestSurvivalSeconds = profile.bestSurvivalSeconds;
    this.bankedCredits = profile.bankedCredits;
    this.pilotXp = profile.pilotXp;
    this.highestUnlockedLevel = profile.highestUnlockedLevel;
    this.levelStars = { ...profile.levelStars };
    this.runCredits = 0;

    const activeBoss = this.enemies.find((e) => e.isBoss && !e.dying);
    const bossHpRemainingPct = activeBoss ? Math.round((activeBoss.hp / activeBoss.maxHp) * 100) : 0;

    if (outcome === 'victory') {
      this.sound.playVictoryFanfare();
    } else {
      this.sound.playDefeatSting();
    }

    this.aiInterceptMarker.group.visible = false;
    this.playerRig.group.visible = true;
    this.clearInputs();
    this.syncBodyState(outcome);
    this.emitHud();

    const pilotRank = getPilotLevelFromXp(this.pilotXp);

    this.callbacks.onRunComplete({
      outcome,
      levelNumber: levelSpec.levelNumber,
      levelTitle: levelSpec.title,
      actNumber: actSpec.actNumber,
      actTitle: actSpec.title,
      storyDebriefing: levelSpec.storyDebriefing,
      starsEarned,
      isFinalCampaignClear: outcome === 'victory' && levelSpec.levelNumber === TOTAL_CAMPAIGN_LEVELS,
      score: Math.round(this.score),
      bestScore: this.bestScore,
      creditsEarned: this.totalCreditsEarnedThisRun + clearBonus,
      xpEarned,
      pilotLevel: pilotRank.pilotLevel,
      waveReached: this.wave,
      totalWavesInLevel: this.totalWavesInLevel,
      enemiesDefeated: snap.enemiesDefeated,
      accuracy: snap.accuracy,
      survivalTime: Math.max(snap.survivalTime, Math.round(this.runSurvivalSeconds)),
      damageTaken: this.damageTakenThisRun,
      finalStrategyLabel: snap.strategyLabel,
      bossHpRemainingPct,
    });
  }

  // Main Simulation & Render Loop

  private scheduleNextTick(immediate = false): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      if (immediate) {
        this.frameHandle = window.setTimeout(this.tick, 16);
      } else {
        this.afterDraw(this.tick);
      }
    } else {
      this.frameHandle = window.requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    if (!sync) {
      this.frameHandle = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.syncPollHandle = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameHandle = window.setTimeout(cb, 80);
      }
    };
    this.syncPollHandle = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTickMs) / 1000);
    this.lastTickMs = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.explosionLightIntensity > 0.05) {
      this.explosionLightIntensity = THREE.MathUtils.damp(this.explosionLightIntensity, 0, 10, dt);
      this.explosionLight.intensity = this.explosionLightIntensity;
    } else {
      this.explosionLight.intensity = 0;
    }

    if (this.muzzleLightIntensity > 0.05) {
      this.muzzleLightIntensity = THREE.MathUtils.damp(this.muzzleLightIntensity, 0, 22, dt);
      this.playerRig.muzzleLight.intensity = this.muzzleLightIntensity;
    } else {
      this.playerRig.muzzleLight.intensity = 0;
    }

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'playing') {
      this.updatePlayingScene(dt);
    } else {
      this.envRig.update(dt * 0.35, this.elapsed, this.playerX, 0.6, 'normal');
      this.updateParticles(dt * 0.45);
      this.updateShockwaves(dt * 0.45);
    }

    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextTick(false);
  };

  private updateTitleScene(dt: number): void {
    this.envRig.update(dt, this.elapsed, 0, 1.15);

    this.playerRig.group.position.set(
      Math.sin(this.elapsed * 0.7) * 1.1,
      Math.sin(this.elapsed * 1.4) * 0.28,
      PLAYER_Z - 4.2,
    );
    this.playerRig.group.rotation.set(
      Math.sin(this.elapsed * 1.1) * 0.06,
      Math.sin(this.elapsed * 0.5) * 0.16,
      -Math.cos(this.elapsed * 0.7) * 0.2,
    );
    this.animateThrusters(1.1);

    this.exhaustEmitAccum += dt;
    if (this.exhaustEmitAccum >= 0.045) {
      this.exhaustEmitAccum = 0;
      const shipHex = parseInt(getShipSpec(this.selectedShip).accentHex.replace('#', ''), 16);
      this.spawnExhaustParticle(
        this.playerRig.group.position.x - 0.45,
        this.playerRig.group.position.y,
        this.playerRig.group.position.z + 2.4,
        shipHex,
      );
      this.spawnExhaustParticle(
        this.playerRig.group.position.x + 0.45,
        this.playerRig.group.position.y,
        this.playerRig.group.position.z + 2.4,
        shipHex,
      );
    }
    this.updateParticles(dt);

    for (const enemy of this.enemies) {
      enemy.mesh.position.x = enemy.slotX + Math.sin(this.elapsed * 0.9 + enemy.phaseOffset) * 1.8;
      enemy.mesh.position.y = enemy.slotY + Math.cos(this.elapsed * 1.4 + enemy.phaseOffset) * 0.35;
      enemy.mesh.position.z = enemy.slotZ;
      this.animateEnemyParts(enemy, dt, 0, false);
    }

    this.cockpitRig.group.visible = false;
    this.playerRig.group.visible = true;

    // Position the two escort wingmen in a subtle chevron behind the hero starfighter on the title stage
    const heroPos = this.playerRig.group.position;
    for (let i = 0; i < this.wingmen.length; i++) {
      const w = this.wingmen[i];
      const sign = w.side === 'port' ? -1 : 1;
      w.rig.group.visible = true;
      w.rig.shieldMesh.visible = false;
      w.rig.group.position.set(
        heroPos.x + sign * 4.15,
        heroPos.y - 0.14 + Math.sin(this.elapsed * 1.6 + i * 2.1) * 0.18,
        heroPos.z + 2.35,
      );
      w.rig.group.rotation.set(
        this.playerRig.group.rotation.x * 0.8,
        this.playerRig.group.rotation.y * 0.75,
        this.playerRig.group.rotation.z * 0.9,
      );
      const flicker = 0.85 + Math.sin(this.elapsed * 42 + i * 1.9) * 0.22;
      for (const flame of w.rig.thrusterFlames) {
        flame.scale.set(1, 1, flicker);
      }
    }

    const dampAlpha = 1 - Math.exp(-3.0 * dt);
    _camPosTarget.set(
      -5.4 + Math.sin(this.elapsed * 0.22) * 2.4,
      5.2 + Math.cos(this.elapsed * 0.3) * 0.7,
      22.2,
    );
    _camLookTarget.set(-1.4, 0.5, -5.8);
    this.camera.position.lerp(_camPosTarget, dampAlpha);
    _camLookCurrent.lerp(_camLookTarget, dampAlpha);
    this.camera.lookAt(_camLookCurrent);
  }

  private updatePlayingScene(dt: number): void {
    const simDt = this.hitstopTimer > 0 ? 0 : dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    }

    if (this.warpBoostTimer > 0) {
      this.warpBoostTimer = Math.max(0, this.warpBoostTimer - dt);
    }

    const forwardSpeedBoost =
      this.buffs.overdriveActiveSec > 0 ? 1.75 : this.warpBoostTimer > 0 ? 1.95 : 1.15;
    let activeBoss: EnemyEntity | undefined;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.dying && e.isBoss) {
        activeBoss = e;
        break;
      }
    }
    const bossPhase = activeBoss && activeBoss.hp <= activeBoss.maxHp * 0.5 ? 2 : 1;
    const moodAccent =
      this.buffs.overdriveActiveSec > 0 ? 'overdrive' : activeBoss ? 'boss' : 'normal';
    this.envRig.update(dt, this.elapsed, this.playerX, forwardSpeedBoost, moodAccent, bossPhase);

    if (this.aiAlertTimer > 0) {
      this.aiAlertTimer -= dt;
      if (this.aiAlertTimer <= 0) {
        this.aiAlert = null;
        this.hudDirty = true;
      }
    }

    if (this.pendingDefeatTimer > 0) {
      this.pendingDefeatTimer -= dt;
      this.deactivateLaserBeam();
      this.playerRig.group.visible = false;
      this.updateParticles(dt);
      this.updateShockwaves(dt);
      this.updateGameplayCamera(dt, forwardSpeedBoost);
      if (this.pendingDefeatTimer <= 0) {
        this.playerRig.group.visible = true;
        this.finishRun('gameover');
      }
      return;
    }

    if (simDt > 0) {
      this.runSurvivalSeconds += simDt;
      this.radarSweepDeg = (this.radarSweepDeg + simDt * 135) % 360;
      this.cockpitFiringFlash = Math.max(0, this.cockpitFiringFlash - simDt * 5.8);
      this.cockpitDamageAlert = Math.max(0, this.cockpitDamageAlert - simDt * 1.65);

      this.updatePlayer(simDt, forwardSpeedBoost);
      this.updateWingmen(simDt, forwardSpeedBoost);
      this.updateMissileLocks(simDt);
      this.updateEnemies(simDt);
      this.updateMeteors(simDt);
      this.updateProjectiles(simDt);
      this.updateMissiles(simDt);
      this.updatePowerUps(simDt);

      // Update ALIEN CORE On-Device AI (keep under-ship space unobstructed)
      const aiEvents = this.ai.update(simDt, this.playerX, this.playerVx, this.hp, this.maxHp, this.score);
      const snap = this.ai.getSnapshot();
      this.aiInterceptMarker.group.visible = false;

      if (aiEvents.shouldPersistTelemetry) {
        this.pendingTelemetrySample = {
          shotsFired: 0,
          shotsHit: 0,
          fireRatePerSec: snap.fireRatePerSec,
          favoredZone: snap.favoredZone,
          favoredDirection: snap.favoredDirection,
        };
      }

      if (aiEvents.stageChanged) {
        this.sound.playAdaptationPing();
        this.pushAiAlert(
          `ALIEN CORE · ${snap.stageLabel}`,
          `${snap.strategyLabel} activated — ${snap.strategyReason}`,
          'adapted',
        );
        this.hudDirty = true;
      } else if (aiEvents.strategyChanged) {
        this.sound.playAdaptationPing();
        this.pushAiAlert(
          `ALIEN CORE ADAPTED · ${snap.strategyLabel.toUpperCase()}`,
          snap.strategyReason,
          snap.strategy === 'MERCY_CALIBRATION' ? 'info' : 'adapted',
        );
        this.hudDirty = true;
      }

      let remainingAlive = 0;
      for (let i = 0; i < this.enemies.length; i++) {
        if (!this.enemies[i].dying) remainingAlive += 1;
      }
      if (remainingAlive === 0) {
        this.waveClearDelay += simDt;
        if (this.waveClearDelay >= 0.85) {
          this.waveClearDelay = 0;
          if (this.wave >= this.totalWavesInLevel) {
            this.finishRun('victory');
            return;
          }
          // Modest sub-wave credit payout (tight economy)
          const waveBonus = 55 + this.currentLevelNumber * 12 + this.wave * 20;
          this.runCredits += waveBonus;
          this.totalCreditsEarnedThisRun += waveBonus;
          this.advanceBounties({ waves_cleared: 1 });
          this.flushPendingProfileWrites();
          this.deactivateLaserBeam();
          this.playerRig.group.visible = true;
          this.clearInputs();
          this.clearProjectilesAndPowerUps();
          this.sound.playPowerUp();
          this.syncBodyState('armory');
          this.hudDirty = false;
          this.emitHud();
          return;
        }
      }
    }

    this.updateParticles(dt);
    this.updateShockwaves(dt);
    this.updateGameplayCamera(dt, forwardSpeedBoost);

    // Trigger cockpit/chase audio proximity alarm when an asteroid closes in on the starfighter
    if (this.asteroidAlarmCooldown > 0) {
      this.asteroidAlarmCooldown = Math.max(0, this.asteroidAlarmCooldown - dt);
    }
    const activeAsteroidAlert = this.computeAsteroidProximityAlert();
    if (activeAsteroidAlert && this.asteroidAlarmCooldown <= 0) {
      const isCrit = activeAsteroidAlert.severity === 'critical';
      this.sound.playAsteroidAlarm(isCrit);
      this.asteroidAlarmCooldown = isCrit ? 0.34 : 0.68;
    }

    this.hudEmitAccum += dt;
    const hudInterval =
      this.cameraMode === 'cockpit' || activeAsteroidAlert || this.activeMissileLocks.length > 0
        ? 0.075
        : 0.15;
    if (this.hudDirty || this.hudEmitAccum >= hudInterval) {
      this.hudEmitAccum = 0;
      this.hudDirty = false;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number, speedBoost: number): void {
    const ship = getShipSpec(this.selectedShip);
    const moveSpeed = getPlayerMoveSpeed(this.upgrades, ship);
    let moveInput = 0;
    const leftBound = this.keyBindings.moveLeft;
    const rightBound = this.keyBindings.moveRight;
    if (
      this.heldKeys.has(leftBound) ||
      (this.heldKeys.has('ArrowLeft') && !this.isCodeAssignedElsewhere('ArrowLeft', 'moveLeft'))
    ) {
      moveInput -= 1;
    }
    if (
      this.heldKeys.has(rightBound) ||
      (this.heldKeys.has('ArrowRight') && !this.isCodeAssignedElsewhere('ArrowRight', 'moveRight'))
    ) {
      moveInput += 1;
    }
    if (this.touchMoveDir !== 0) moveInput = this.touchMoveDir;

    if (moveInput !== 0) {
      this.pointerMoveTargetX = null;
      const targetVx = moveInput * moveSpeed;
      const accel = 1 - Math.exp(-16 * dt);
      this.playerVx += (targetVx - this.playerVx) * accel;
    } else if (this.pointerMoveTargetX !== null) {
      const diff = this.pointerMoveTargetX - this.playerX;
      const targetVx = THREE.MathUtils.clamp(diff * 9.5, -moveSpeed, moveSpeed);
      this.playerVx += (targetVx - this.playerVx) * (1 - Math.exp(-14 * dt));
    } else {
      const decel = 1 - Math.exp(-12 * dt);
      this.playerVx *= 1 - decel;
    }

    this.playerX = THREE.MathUtils.clamp(
      this.playerX + this.playerVx * dt,
      -PLAYFIELD_HALF_WIDTH + 1.8,
      PLAYFIELD_HALF_WIDTH - 1.8,
    );

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.fireBufferTimer = Math.max(0, this.fireBufferTimer - dt);

    const wantsFire =
      this.heldKeys.has(this.keyBindings.fire) ||
      (this.heldKeys.has('ArrowUp') && !this.isCodeAssignedElsewhere('ArrowUp', 'fire')) ||
      this.pointerFiring ||
      this.touchFiring ||
      this.fireBufferTimer > 0;

    const overdriveActive = this.buffs.overdriveActiveSec > 0;
    const rapidFireActive = this.buffs.rapidFireSec > 0;
    const hasLaserUpgrade = this.upgrades.laserBeam >= 1;
    const laserFiring = hasLaserUpgrade && wantsFire;
    this.buffs.laserBeamActive = laserFiring;

    const resolvedShipPalette = resolveShipPalette(ship, this.shipCustomizations[this.selectedShip]);
    const shipLaserPrimaryHex = resolvedShipPalette.palette.glow;
    const shipLaserSecondaryHex = resolvedShipPalette.palette.accent;

    if (hasLaserUpgrade) {
      const beamHalfWidth = getLaserBeamHalfWidth(this.upgrades, overdriveActive);
      const originZ = PLAYER_Z - 2.35;
      const maxBeamLength = originZ - -34;
      let nearestImpactZ: number | null = null;
      const struckEnemies: EnemyEntity[] = [];
      const struckMeteors: MeteorEntity[] = [];

      if (laserFiring) {
        this.fireBufferTimer = 0;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (e.dying || e.z >= originZ - 0.3) continue;
          if (Math.abs(e.x - this.playerX) <= beamHalfWidth + e.radius * 0.92) {
            struckEnemies.push(e);
            if (nearestImpactZ === null || e.z > nearestImpactZ) {
              nearestImpactZ = e.z;
            }
          }
        }
        for (let i = 0; i < this.meteors.length; i++) {
          const m = this.meteors[i];
          if (m.hp <= 0 || m.z >= originZ - 0.2) continue;
          if (Math.abs(m.x - this.playerX) <= beamHalfWidth + m.radius) {
            struckMeteors.push(m);
            if (nearestImpactZ === null || m.z > nearestImpactZ) {
              nearestImpactZ = m.z;
            }
          }
        }

        // Continuous high-frequency damage ticks every 0.10s
        this.laserDamageTickAccum += dt;
        const TICK_INTERVAL = 0.1;
        if (this.laserDamageTickAccum >= TICK_INTERVAL) {
          this.laserDamageTickAccum -= TICK_INTERVAL;
          const dps = getLaserBeamDps(this.upgrades, ship, overdriveActive, rapidFireActive);
          const tickDamage = dps * TICK_INTERVAL;
          this.ai.recordShotFired(1);
          if (struckEnemies.length > 0 || struckMeteors.length > 0) {
            this.ai.recordShotHit();
            for (const e of struckEnemies) {
              if (!e.dying) {
                this.handleEnemyHit(e, tickDamage, true);
              }
            }
            for (const m of struckMeteors) {
              if (m.hp > 0) {
                this.damageMeteor(m, tickDamage, true);
              }
            }
          }
        }

        // Scorching contact sparks & dynamic muzzle glow matching the equipped ship's laser color
        this.muzzleLightIntensity = Math.max(this.muzzleLightIntensity, 5.5 + this.upgrades.laserBeam * 1.4);
        this.playerRig.muzzleLight.color.setHex(shipLaserPrimaryHex);
        this.playerRecoilZ = Math.min(0.24, this.playerRecoilZ + dt * 1.4);

        this.laserSparkAccum += dt;
        if ((struckEnemies.length > 0 || struckMeteors.length > 0) && this.laserSparkAccum >= 0.045) {
          this.laserSparkAccum = 0;
          for (const e of struckEnemies) {
            this.spawnParticleBurst(
              this.playerX + (Math.random() - 0.5) * beamHalfWidth,
              e.y + 0.1,
              e.z + e.radius * 0.45,
              e.isBoss ? 4 : 2,
              shipLaserPrimaryHex,
              10,
              0.78,
            );
          }
          for (const m of struckMeteors) {
            this.spawnParticleBurst(
              m.x + (Math.random() - 0.5) * 0.6,
              m.y + 0.1,
              m.z + m.radius * 0.5,
              3,
              shipLaserSecondaryHex,
              11,
              0.82,
            );
          }
        }

        // Bonus supplemental wing cannons when Triple Spread or Overdrive is active
        if ((this.buffs.tripleSpreadSec > 0 || overdriveActive) && this.fireCooldown <= 0) {
          this.firePlayerWeapon();
          this.fireCooldown = getPlayerFireCooldown(this.upgrades, ship, rapidFireActive || overdriveActive) * 1.9;
        }
      } else {
        this.laserDamageTickAccum = 0;
      }

      this.laserBeamRig.update({
        dt,
        elapsed: this.elapsed,
        active: laserFiring,
        originX: this.playerX,
        originY: 0.12,
        originZ,
        beamLength: maxBeamLength,
        beamHalfWidth,
        laserLevel: this.upgrades.laserBeam,
        overdriveActive,
        impactZ: nearestImpactZ,
        hittingTarget: struckEnemies.length > 0 || struckMeteors.length > 0,
        primaryColorHex: shipLaserPrimaryHex,
        secondaryColorHex: shipLaserSecondaryHex,
      });
      this.sound.setLaserBeamAudio(
        laserFiring,
        this.upgrades.laserBeam,
        struckEnemies.length > 0 || struckMeteors.length > 0,
      );
    } else {
      this.laserBeamRig.update({
        dt,
        elapsed: this.elapsed,
        active: false,
        originX: this.playerX,
        originY: 0.12,
        originZ: PLAYER_Z - 2.35,
        beamLength: 48,
        beamHalfWidth: 0.72,
        laserLevel: 1,
        overdriveActive,
        impactZ: null,
        hittingTarget: false,
        primaryColorHex: shipLaserPrimaryHex,
        secondaryColorHex: shipLaserSecondaryHex,
      });
      this.sound.setLaserBeamAudio(false, 1, false);

      if (wantsFire && this.fireCooldown <= 0) {
        this.firePlayerWeapon();
        this.fireBufferTimer = 0;
        this.fireCooldown = getPlayerFireCooldown(
          this.upgrades,
          ship,
          rapidFireActive || overdriveActive,
        );
      }
    }

    if (this.buffs.rapidFireSec > 0) this.buffs.rapidFireSec = Math.max(0, this.buffs.rapidFireSec - dt);
    if (this.buffs.tripleSpreadSec > 0) this.buffs.tripleSpreadSec = Math.max(0, this.buffs.tripleSpreadSec - dt);
    if (this.buffs.overdriveActiveSec > 0) {
      this.buffs.overdriveActiveSec = Math.max(0, this.buffs.overdriveActiveSec - dt);
    }
    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) this.combo = 0;
    }

    this.playerRecoilZ = THREE.MathUtils.damp(this.playerRecoilZ, 0, 14, dt);
    this.playerRig.group.position.set(
      this.playerX,
      Math.sin(this.elapsed * 3.6) * 0.1,
      PLAYER_Z + this.playerRecoilZ,
    );
    const targetRoll = THREE.MathUtils.clamp(-this.playerVx * 0.028, -0.44, 0.44);
    this.playerRig.group.rotation.z = THREE.MathUtils.damp(this.playerRig.group.rotation.z, targetRoll, 12, dt);
    this.playerRig.group.rotation.x = THREE.MathUtils.damp(
      this.playerRig.group.rotation.x,
      this.playerRecoilZ * 0.25,
      14,
      dt,
    );

    const showShieldDome = this.buffs.shieldCharges > 0;
    this.playerRig.shieldMesh.visible = showShieldDome;
    if (showShieldDome) {
      this.playerRig.shieldMesh.rotation.y += dt * 1.1;
      this.playerRig.shieldMaterial.uniforms.uTime.value = this.elapsed;
      this.playerRig.shieldMaterial.uniforms.uOpacity.value = 0.56;
    }

    if (this.playerHitFlash > 0) {
      this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
      for (const mat of this.playerRig.hitFlashMaterials) {
        mat.emissive.copy(this.playerHitFlash > 0 ? _colorFlash : _colorBlack);
        mat.emissiveIntensity = this.playerHitFlash > 0 ? 1.8 : 0;
      }
    }
    if (this.playerInvulnTimer > 0) {
      this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - dt);
    }

    // Track real lateral G-forces, longitudinal surge, and weapon thermal load for cockpit MFDs
    const accelX = dt > 0.001 ? THREE.MathUtils.clamp((this.playerVx - this.prevPlayerVx) / dt, -90, 90) : 0;
    this.prevPlayerVx = this.playerVx;
    const rawLateralG = THREE.MathUtils.clamp(accelX * 0.032 + this.playerVx * 0.11, -3.5, 3.5);
    this.gForceLateral = THREE.MathUtils.damp(this.gForceLateral, rawLateralG, 9.5, dt);

    const targetSurge =
      (this.buffs.overdriveActiveSec > 0 ? 1.85 : 0) +
      (this.warpBoostTimer > 0 ? 1.4 : 0) -
      this.playerRecoilZ * 2.2;
    this.gForceSurge = THREE.MathUtils.damp(this.gForceSurge, THREE.MathUtils.clamp(targetSurge, -1.5, 2.5), 10, dt);

    const firingNow = this.buffs.laserBeamActive || this.playerRecoilZ > 0.08;
    if (this.buffs.laserBeamActive) {
      this.cockpitFiringFlash = Math.max(this.cockpitFiringFlash, 0.85);
    }
    const targetHeatDelta = firingNow ? (this.buffs.laserBeamActive ? 34 : 18) : -26;
    this.weaponHeat = THREE.MathUtils.clamp(this.weaponHeat + targetHeatDelta * dt, 0, 100);

    const inCockpit = this.cameraMode === 'cockpit';
    this.playerRig.group.visible = !inCockpit;
    this.cockpitRig.group.visible = inCockpit;
    if (inCockpit) {
      const resolved = resolveShipPalette(ship, this.shipCustomizations[this.selectedShip]);
      const cockpitAccent =
        this.hp <= 2
          ? 0xff4d3b
          : this.buffs.overdriveActiveSec > 0
            ? 0xc084fc
            : resolved.palette.glow;
      this.cockpitRig.setAccentColor(cockpitAccent);
      const barrelRecoil = this.playerRecoilZ * 0.34;
      this.cockpitRig.leftCannon.position.z = -1.52 + barrelRecoil;
      this.cockpitRig.rightCannon.position.z = -1.52 + barrelRecoil;

      // Dynamic cockpit canopy muzzle bounce light & warning strobe pulse
      this.cockpitRig.muzzleLight.intensity = this.cockpitFiringFlash * 3.0;
      const dangerPulse =
        this.cockpitDamageAlert > 0.05 || this.hp <= 2
          ? 0.45 + Math.abs(Math.sin(this.elapsed * 14)) * 0.55
          : 0;
      this.cockpitRig.warningMat.opacity = Math.max(0.05, dangerPulse * 0.92);
      this.cockpitRig.warningLight.intensity = dangerPulse * 2.4;
      this.cockpitRig.reticleRing.rotation.z = this.elapsed * (firingNow ? 2.4 : 0.65);

      // Animate left & right console instrument bars based on speed, weapon heat & overdrive charge
      const barActivity = [
        Math.min(1, Math.abs(this.playerVx) / 22 + 0.25),
        Math.min(1, this.weaponHeat / 100 + 0.2),
        Math.min(1, this.buffs.overdriveCharge / 100 + 0.15),
        Math.min(1, this.hp / Math.max(1, this.maxHp)),
      ];
      for (let idx = 0; idx < this.cockpitRig.consoleBars.length; idx++) {
        const bar = this.cockpitRig.consoleBars[idx];
        const metric = barActivity[idx % barActivity.length];
        bar.scale.x = 0.35 + metric * 0.9 + Math.sin(this.elapsed * 9 + idx) * 0.08;
      }
    }

    this.animateThrusters(speedBoost);

    this.exhaustEmitAccum += dt * speedBoost;
    if (this.exhaustEmitAccum >= 0.04) {
      this.exhaustEmitAccum = 0;
      const resolved = resolveShipPalette(ship, this.shipCustomizations[this.selectedShip]);
      const trailHex =
        this.buffs.overdriveActiveSec > 0
          ? 0xc084fc
          : resolved.palette.glow;
      this.spawnExhaustParticle(this.playerX - 0.5, 0, PLAYER_Z + 2.35, trailHex);
      this.spawnExhaustParticle(this.playerX + 0.5, 0, PLAYER_Z + 2.35, trailHex);
    }
  }

  private animateThrusters(speedBoost: number): void {
    const flicker = 0.88 + Math.sin(this.elapsed * 46) * 0.24;
    const boost = Math.min(0.65, Math.abs(this.playerVx) * 0.02 + (speedBoost - 1) * 0.55);
    for (const flame of this.playerRig.thrusterFlames) {
      flame.scale.set(1, 1, flicker + boost);
    }
    this.playerRig.engineLight.intensity = 1.45 + boost * 1.25 + Math.sin(this.elapsed * 30) * 0.25;
  }

  private resetWingmenForWave(fullReset: boolean): void {
    const maxHp = getWingmanMaxHp(this.upgrades);
    if (fullReset) {
      this.wingmanFormation = 'ESCORT';
    }
    for (let i = 0; i < this.wingmen.length; i++) {
      const w = this.wingmen[i];
      const sign = w.side === 'port' ? -1 : 1;
      w.maxHp = maxHp;
      w.hp = maxHp;
      w.respawnTimer = 0;
      w.invulnTimer = 1.6;
      w.hitFlashTimer = 0;
      w.shieldFlash = 0;
      w.evading = false;
      w.recoilZ = 0;
      w.vx = 0;
      w.vz = 0;
      w.fireCooldown = w.side === 'port' ? 0.36 : 0.62;
      w.firingVisualTimer = 0;
      w.exhaustAccum = 0;
      if (fullReset) {
        w.assists = 0;
      }
      w.x = THREE.MathUtils.clamp(
        this.playerX + sign * 4.35,
        -PLAYFIELD_HALF_WIDTH + 1.8,
        PLAYFIELD_HALF_WIDTH - 1.8,
      );
      w.y = 0;
      w.z = PLAYER_Z + 1.1;
      w.rig.group.position.set(w.x, w.y, w.z);
      w.rig.group.rotation.set(0, 0, 0);
      w.rig.group.visible = true;
      w.rig.shieldMesh.visible = false;
      for (const mat of w.rig.flashMaterials) {
        mat.emissive.copy(_colorBlack);
        mat.emissiveIntensity = 0;
      }
    }
  }

  private recordWingmanAssist(side: WingmanSide | null): void {
    if (!side) return;
    for (let i = 0; i < this.wingmen.length; i++) {
      if (this.wingmen[i].side === side) {
        this.wingmen[i].assists += 1;
        return;
      }
    }
  }

  private damageWingman(w: WingmanEntity, amount: number): void {
    if (w.respawnTimer > 0 || w.invulnTimer > 0) return;
    w.hp = Math.max(0, w.hp - amount);
    w.hitFlashTimer = 0.14;
    w.shieldFlash = 0.45;
    w.invulnTimer = 0.72;
    this.spawnParticleBurst(w.x, w.y + 0.15, w.z, 10, w.boltColorHex, 9, 0.78);

    if (w.hp <= 0) {
      w.respawnTimer = 8.5;
      w.evading = false;
      w.rig.group.visible = false;
      w.rig.shieldMesh.visible = false;
      this.sound.playExplosion(false);
      this.spawnShockwave(w.x, w.y + 0.15, w.z, 0xff6b2b, 4.4, 0.36);
      this.spawnParticleBurst(w.x, w.y + 0.2, w.z, 22, 0xff6b2b, 12, 1.0);
      this.emitHud();
    } else {
      this.sound.playEnemyHit();
      this.spawnShockwave(w.x, w.y + 0.15, w.z, w.boltColorHex, 2.8, 0.25);
    }
  }

  private updateWingmen(dt: number, speedBoost: number): void {
    const ship = getShipSpec(this.selectedShip);
    const isOverdrive = this.buffs.overdriveActiveSec > 0;
    const boltDamage = getWingmanBoltDamage(this.upgrades, ship);
    const shotsPerSalvo = isOverdrive ? 2 : getWingmanShotsPerSalvo(this.upgrades);
    const baseCooldown = getWingmanFireCooldown(this.upgrades, isOverdrive);

    // Populate zero-GC scratch arrays for wingman tactical decisions
    this.wingmanEnemyScratch.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dying) continue;
      this.wingmanEnemyScratch.push({
        id: e.id,
        x: e.x,
        z: e.z,
        vx: this.formationDir * this.formationMarchSpeed * 0.75,
        hp: e.hp,
        isBoss: e.isBoss,
        enemyClass: e.enemyClass,
      });
    }

    this.wingmanMeteorScratch.length = 0;
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      if (m.hp <= 0) continue;
      this.wingmanMeteorScratch.push({
        id: m.id,
        x: m.x,
        z: m.z,
        vx: m.vx,
        vz: m.vz,
        radius: m.radius,
      });
    }

    this.wingmanThreatShotScratch.length = 0;
    for (let i = this.PLAYER_PROJ_POOL_END; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      this.wingmanThreatShotScratch.push({
        x: p.x,
        z: p.z,
        vx: p.vx,
        vz: p.vz,
      });
    }

    for (let i = 0; i < this.wingmen.length; i++) {
      const w = this.wingmen[i];

      if (w.respawnTimer > 0) {
        w.respawnTimer = Math.max(0, w.respawnTimer - dt);
        if (w.respawnTimer <= 0) {
          const sign = w.side === 'port' ? -1 : 1;
          w.hp = w.maxHp;
          w.invulnTimer = 1.65;
          w.shieldFlash = 0.6;
          w.x = THREE.MathUtils.clamp(
            this.playerX + sign * 4.5,
            -PLAYFIELD_HALF_WIDTH + 1.8,
            PLAYFIELD_HALF_WIDTH - 1.8,
          );
          w.z = PLAYER_Z + 3.2;
          w.vx = 0;
          w.vz = -4;
          w.rig.group.position.set(w.x, 0, w.z);
          w.rig.group.visible = true;
          this.sound.playAdaptationPing();
          this.spawnShockwave(w.x, 0.2, w.z, w.boltColorHex, 4.0, 0.35);
          this.spawnParticleBurst(w.x, 0.2, w.z, 14, w.boltColorHex, 9, 0.85);
          this.emitHud();
        }
        continue;
      }

      w.rig.group.visible = true;
      if (w.invulnTimer > 0) w.invulnTimer = Math.max(0, w.invulnTimer - dt);
      if (w.firingVisualTimer > 0) w.firingVisualTimer = Math.max(0, w.firingVisualTimer - dt);
      if (w.recoilZ > 0) w.recoilZ = THREE.MathUtils.damp(w.recoilZ, 0, 14, dt);

      const target = selectWingmanTarget(
        w.x,
        w.z,
        w.side,
        this.wingmanFormation,
        this.playerX,
        this.wingmanEnemyScratch,
        this.wingmanMeteorScratch,
      );

      const slot = computeWingmanDesiredSlot(
        w.side,
        this.wingmanFormation,
        this.playerX,
        PLAYER_Z,
        target ? target.x : null,
        PLAYFIELD_HALF_WIDTH,
      );

      const evasion = computeWingmanEvasionOffset(
        w.x,
        w.z,
        this.wingmanMeteorScratch,
        this.wingmanThreatShotScratch,
        PLAYFIELD_HALF_WIDTH,
      );
      w.evading = evasion.isEvading;

      const desiredX = THREE.MathUtils.clamp(
        slot.x + evasion.evadeOffsetX,
        -PLAYFIELD_HALF_WIDTH + 1.6,
        PLAYFIELD_HALF_WIDTH - 1.6,
      );
      const desiredZ = slot.z;

      const prevX = w.x;
      const prevZ = w.z;
      const lateralLambda = evasion.isEvading ? 11.5 : this.wingmanFormation === 'INTERCEPT' ? 7.2 : 8.4;
      w.x = THREE.MathUtils.damp(w.x, desiredX, lateralLambda, dt);
      w.z = THREE.MathUtils.damp(w.z, desiredZ, 6.2, dt);
      w.vx = (w.x - prevX) / Math.max(0.001, dt);
      w.vz = (w.z - prevZ) / Math.max(0.001, dt);
      w.y = 0.08 + Math.sin(this.elapsed * 3.8 + i * 2.4) * 0.14;

      w.rig.group.position.set(w.x, w.y, w.z + w.recoilZ);
      const targetBank = THREE.MathUtils.clamp(-w.vx * 0.044, -0.58, 0.58);
      const targetYaw = target
        ? THREE.MathUtils.clamp(-Math.atan2(target.x - w.x, Math.max(6, w.z - target.z)) * 0.42, -0.34, 0.34)
        : 0;
      w.rig.group.rotation.z = THREE.MathUtils.damp(w.rig.group.rotation.z, targetBank, 10, dt);
      w.rig.group.rotation.y = THREE.MathUtils.damp(w.rig.group.rotation.y, targetYaw, 8, dt);
      w.rig.group.rotation.x = THREE.MathUtils.damp(w.rig.group.rotation.x, w.recoilZ * 0.25, 14, dt);

      // Hit flash & Fresnel shield pulse
      if (w.hitFlashTimer > 0) {
        w.hitFlashTimer = Math.max(0, w.hitFlashTimer - dt);
        for (const mat of w.rig.flashMaterials) {
          mat.emissive.copy(w.hitFlashTimer > 0 ? _colorFlash : _colorBlack);
          mat.emissiveIntensity = w.hitFlashTimer > 0 ? 1.8 : 0;
        }
      }

      if (w.shieldFlash > 0) {
        w.shieldFlash = Math.max(0, w.shieldFlash - dt);
        w.rig.shieldMesh.visible = true;
        w.rig.shieldMaterial.uniforms.uOpacity.value = Math.min(1, w.shieldFlash * 2.4);
      } else {
        w.rig.shieldMesh.visible = false;
      }

      // Thruster flames & wingtip beacons
      const flicker = 0.85 + Math.sin(this.elapsed * 44 + i * 2.1) * 0.22;
      const boost = Math.min(0.58, Math.abs(w.vx) * 0.02 + (speedBoost - 1) * 0.45 + (w.evading ? 0.25 : 0));
      for (const flame of w.rig.thrusterFlames) {
        flame.scale.set(1, 1, flicker + boost);
      }
      w.rig.beaconMat.opacity = 0.55 + Math.sin(this.elapsed * 8 + i * Math.PI) * 0.35;

      // Subtle ion exhaust trail particles
      w.exhaustAccum += dt * speedBoost;
      if (w.exhaustAccum >= 0.085) {
        w.exhaustAccum = 0;
        this.spawnExhaustParticle(w.x - 0.24, w.y, w.z + 1.05, w.boltColorHex);
        this.spawnExhaustParticle(w.x + 0.24, w.y, w.z + 1.05, w.boltColorHex);
      }

      // Autonomous tactical fire with predictive lead
      w.fireCooldown = Math.max(0, w.fireCooldown - dt);
      if (target && w.fireCooldown <= 0) {
        const aim = computeWingmanAimVelocity(
          w.x,
          w.z,
          target.x,
          target.z,
          target.vx,
          target.vz,
          49,
          17,
        );
        const boltHex = isOverdrive ? 0xc084fc : w.boltColorHex;
        if (shotsPerSalvo === 2) {
          this.spawnProjectile(
            true,
            w.x - 0.56,
            w.y + 0.02,
            w.z - 0.95,
            aim.vx,
            aim.vz,
            boltDamage * 0.72,
            boltHex,
            false,
            true,
            w.side,
          );
          this.spawnProjectile(
            true,
            w.x + 0.56,
            w.y + 0.02,
            w.z - 0.95,
            aim.vx,
            aim.vz,
            boltDamage * 0.72,
            boltHex,
            false,
            true,
            w.side,
          );
        } else {
          this.spawnProjectile(
            true,
            w.x,
            w.y + 0.02,
            w.z - 1.05,
            aim.vx,
            aim.vz,
            boltDamage,
            boltHex,
            false,
            true,
            w.side,
          );
        }

        w.fireCooldown = baseCooldown * (0.92 + Math.random() * 0.16);
        w.recoilZ = 0.22;
        w.firingVisualTimer = 0.24;
        this.sound.playWingmanLaser();
        this.spawnParticleBurst(w.x, w.y + 0.04, w.z - 1.0, 2, boltHex, 5.5, 0.42);
      }
    }
  }

  private buildWingmanHudState(): WingmanHudState {
    const meta = WINGMAN_FORMATION_META[this.wingmanFormation];
    let totalAssists = 0;
    const units = this.wingmen.map((w) => {
      totalAssists += w.assists;
      let status: WingmanStatus = 'active';
      if (w.respawnTimer > 0) status = 'respawning';
      else if (w.evading) status = 'evading';
      else if (w.firingVisualTimer > 0) status = 'firing';

      return {
        id: w.side,
        callsign: w.callsign,
        shortCode: w.shortCode,
        hp: w.hp,
        maxHp: w.maxHp,
        status,
        respawnSec: Number(w.respawnTimer.toFixed(1)),
        assists: w.assists,
        accentHex: w.accentHex,
      };
    });

    return {
      formation: this.wingmanFormation,
      formationLabel: meta.label,
      units,
      totalAssists,
    };
  }

  private collectMissileCandidates(): MissileLockCandidate[] {
    this.missileLockCandidatesScratch.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dying) continue;
      this.missileLockCandidatesScratch.push({
        id: e.id,
        kind: 'enemy',
        label: e.isBoss ? this.activeBossName : e.enemyClass.toUpperCase(),
        x: e.x,
        y: e.y,
        z: e.z,
        isBoss: e.isBoss,
        priorityBoost: e.diveState === 'diving' || e.diveState === 'windup' ? 11 : e.enemyClass === 'commander' ? 5 : 0,
      });
    }
    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      if (m.hp <= 0 || m.z > PLAYER_Z + 1.5) continue;
      this.missileLockCandidatesScratch.push({
        id: `meteor_${m.id}`,
        kind: 'meteor',
        label: 'METEOR',
        x: m.x,
        y: m.y,
        z: m.z,
        isBoss: false,
      });
    }
    return this.missileLockCandidatesScratch;
  }

  private updateMissileLocks(dt: number, instantLock = false): void {
    const maxAmmo = getMissileMaxAmmo(this.upgrades);
    const rechargeSec = getMissileRechargeSeconds(this.upgrades);
    if (this.missileAmmo < maxAmmo) {
      this.missileRechargeTimer += dt;
      if (this.missileRechargeTimer >= rechargeSec) {
        this.missileRechargeTimer -= rechargeSec;
        this.missileAmmo = Math.min(maxAmmo, this.missileAmmo + 1);
      }
    } else {
      this.missileRechargeTimer = 0;
    }

    const candidates = this.collectMissileCandidates();
    const maxLocks = Math.max(1, Math.min(getMissileMaxLocks(this.upgrades), Math.max(1, this.missileAmmo)));
    const result = acquireMissileLocks({
      playerX: this.playerX,
      playerZ: PLAYER_Z,
      candidates,
      previousLocks: this.missileLockProgress,
      maxLocks,
      painting: this.missilePaintingHeld || instantLock,
      dt,
      instantLock,
    });

    this.missileLockProgress.clear();
    for (let i = 0; i < result.locks.length; i++) {
      const lk = result.locks[i];
      this.missileLockProgress.set(lk.id, lk.progress);
    }
    this.activeMissileLocks = result.locks;

    if (result.newlyLockedCount > 0 && this.missileAmmo > 0) {
      const solidCount = result.locks.filter((l) => l.locked).length;
      this.sound.playMissileLock(Math.max(1, solidCount));
    }
  }

  public fireLockedMissiles(): boolean {
    if (this.phase !== 'playing' || this.pendingDefeatTimer > 0) return false;
    if (this.missileAmmo <= 0) return false;

    const candidates = this.collectMissileCandidates();
    const maxLocks = getMissileMaxLocks(this.upgrades);
    let targetsToEngage = this.activeMissileLocks.filter((l) => l.locked || l.progress >= 0.35);

    // If pilot taps fire before passive lock completed, instantly snap-lock closest threats!
    if (targetsToEngage.length === 0 && candidates.length > 0) {
      const quick = acquireMissileLocks({
        playerX: this.playerX,
        playerZ: PLAYER_Z,
        candidates,
        previousLocks: this.missileLockProgress,
        maxLocks: Math.min(maxLocks, this.missileAmmo),
        painting: true,
        dt: 0.05,
        instantLock: true,
      });
      targetsToEngage = quick.locks;
    }

    if (targetsToEngage.length === 0) return false;

    const ship = getShipSpec(this.selectedShip);
    const dmg = getMissileDamage(this.upgrades, ship);
    const splashRadius = getMissileSplashRadius(this.upgrades);
    const launchCount = Math.min(this.missileAmmo, targetsToEngage.length, maxLocks);
    let launched = 0;

    for (let i = 0; i < launchCount; i++) {
      const lock = targetsToEngage[i];
      let slot: HomingMissileEntity | null = null;
      for (let s = 0; s < this.missiles.length; s++) {
        if (!this.missiles[s].active) {
          slot = this.missiles[s];
          break;
        }
      }
      if (!slot) break;

      const side = (this.missilePylonToggle++ % 2 === 0 ? -1 : 1);
      const spreadIdx = Math.floor(i / 2);
      const startX = this.playerX + side * (1.25 + spreadIdx * 0.48);
      const startY = 0.08 + spreadIdx * 0.14;
      const startZ = PLAYER_Z - 1.15;

      slot.active = true;
      slot.x = startX;
      slot.y = startY;
      slot.z = startZ;
      // Dramatic outward wing-pylon separation arc before proportional homing kicks in
      slot.vx = side * (7.2 + spreadIdx * 2.4);
      slot.vy = 1.4 + spreadIdx * 0.5;
      slot.vz = -18.5;
      slot.speed = 20;
      slot.age = 0;
      slot.targetId = lock.id;
      slot.damage = dmg;
      slot.splashRadius = splashRadius;
      slot.trailAccum = 0;
      slot.rig.group.position.set(startX, startY, startZ);
      slot.rig.group.rotation.set(0, Math.atan2(-slot.vx, -slot.vz), 0);
      slot.rig.group.visible = true;

      this.missileAmmo -= 1;
      launched += 1;
      this.spawnParticleBurst(startX, startY, startZ + 0.5, 6, 0xff9436, 7, 0.55);
    }

    if (launched > 0) {
      this.sound.playMissileLaunch(launched);
      this.playerRecoilZ = Math.min(0.45, this.playerRecoilZ + 0.24);
      this.cockpitFiringFlash = Math.min(1, this.cockpitFiringFlash + 0.45);
      this.trauma = Math.min(1, this.trauma + 0.14);
      this.ai.recordShotFired(launched);
      this.emitHud();
      return true;
    }
    return false;
  }

  private detonateMissile(m: HomingMissileEntity, primaryTargetId: string | null): void {
    m.active = false;
    m.rig.group.visible = false;
    m.targetId = null;

    this.sound.playExplosion(false);
    this.trauma = Math.min(1, this.trauma + 0.22);
    this.explosionLight.position.set(m.x, m.y + 1.0, m.z);
    this.explosionLight.color.setHex(0xff6b2b);
    this.explosionLightIntensity = Math.max(this.explosionLightIntensity, 28);

    this.spawnShockwave(m.x, m.y, m.z, 0xff6b2b, m.splashRadius * 1.35, 0.34);
    this.spawnParticleBurst(m.x, m.y, m.z, 20, 0xff7b29, 13, 1.05);
    this.spawnParticleBurst(m.x, m.y, m.z, 10, 0xffe49e, 14, 0.78);

    this.missileSplashScratch.length = 0;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.dying) {
        this.missileSplashScratch.push({ id: e.id, x: e.x, z: e.z });
      }
    }
    for (let i = 0; i < this.meteors.length; i++) {
      const met = this.meteors[i];
      if (met.hp > 0) {
        this.missileSplashScratch.push({ id: `meteor_${met.id}`, x: met.x, z: met.z });
      }
    }

    const splashHits = computeMissileSplashHits({
      impactX: m.x,
      impactZ: m.z,
      baseDamage: m.damage,
      splashRadius: m.splashRadius,
      primaryTargetId,
      targets: this.missileSplashScratch,
    });

    for (let i = 0; i < splashHits.length; i++) {
      const hit = splashHits[i];
      if (hit.id.startsWith('meteor_')) {
        const numId = Number(hit.id.slice(7));
        const met = this.meteors.find((item) => item.id === numId && item.hp > 0);
        if (met) {
          this.damageMeteor(met, hit.damage, false);
        }
      } else {
        const enemy = this.enemies.find((item) => item.id === hit.id && !item.dying);
        if (enemy) {
          enemy.hitRecoilZ = Math.min(1.35, enemy.hitRecoilZ + 0.95);
          this.handleEnemyHit(enemy, hit.damage, false);
        }
      }
    }
  }

  private updateMissiles(dt: number): void {
    let anyActiveMissile = false;
    for (let i = 0; i < this.missiles.length; i++) {
      if (this.missiles[i].active) {
        anyActiveMissile = true;
        break;
      }
    }
    if (!anyActiveMissile) return;

    const targets = this.collectMissileCandidates();

    for (let i = 0; i < this.missiles.length; i++) {
      const m = this.missiles[i];
      if (!m.active) continue;

      m.age += dt;
      if (m.age > 4.2 || m.z < -68 || m.z > PLAYER_Z + 14 || Math.abs(m.x) > PLAYFIELD_HALF_WIDTH + 14) {
        m.active = false;
        m.rig.group.visible = false;
        m.targetId = null;
        continue;
      }

      const next = steerHomingMissile({
        missile: {
          x: m.x,
          y: m.y,
          z: m.z,
          vx: m.vx,
          vy: m.vy,
          vz: m.vz,
          age: m.age,
          speed: m.speed,
          targetId: m.targetId,
        },
        targets,
        dt,
      });

      m.x = next.x;
      m.y = next.y;
      m.z = next.z;
      m.vx = next.vx;
      m.vy = next.vy;
      m.vz = next.vz;
      m.speed = next.speed;
      m.targetId = next.targetId;

      m.rig.group.position.set(m.x, m.y, m.z);
      m.rig.group.rotation.set(next.pitch, next.yaw, m.age * 7.5);
      const flameScale = 0.85 + Math.sin(this.elapsed * 52 + i * 1.9) * 0.28;
      m.rig.flame.scale.set(1, 1, flameScale);

      m.trailAccum += dt;
      if (m.trailAccum >= 0.025) {
        m.trailAccum = 0;
        this.spawnExhaustParticle(m.x, m.y, m.z + 0.75, 0xff9436);
      }

      // Check direct detonation against enemies
      let detonated = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (e.dying) continue;
        if (checkCircleCollision2D(m.x, m.z, 0.75, e.x, e.z, e.radius + 0.25)) {
          this.detonateMissile(m, e.id);
          detonated = true;
          break;
        }
      }
      if (detonated) continue;

      // Check direct detonation against incoming meteors
      for (let j = 0; j < this.meteors.length; j++) {
        const met = this.meteors[j];
        if (met.hp <= 0) continue;
        if (checkCircleCollision2D(m.x, m.z, 0.75, met.x, met.z, met.radius + 0.3)) {
          this.detonateMissile(m, `meteor_${met.id}`);
          break;
        }
      }
    }
  }

  private buildMissileHudState(): MissileHudState {
    const maxAmmo = getMissileMaxAmmo(this.upgrades);
    const rechargeSec = getMissileRechargeSeconds(this.upgrades);
    const rechargePct =
      this.missileAmmo >= maxAmmo ? 100 : Math.min(99, Math.round((this.missileRechargeTimer / rechargeSec) * 100));

    let inFlightCount = 0;
    for (let i = 0; i < this.missiles.length; i++) {
      if (this.missiles[i].active) inFlightCount += 1;
    }

    const lockedTargets: MissileLockScreenTarget[] = [];
    if (this.phase === 'playing' && this.activeMissileLocks.length > 0) {
      this.camera.updateMatrixWorld();
      this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
      for (let i = 0; i < this.activeMissileLocks.length; i++) {
        const lk = this.activeMissileLocks[i];
        _projVec.set(lk.x, lk.y + 0.25, lk.z).project(this.camera);
        // Guard against behind-camera NDC inversions!
        if (_projVec.z < -1 || _projVec.z > 1) continue;
        const xPct = (_projVec.x * 0.5 + 0.5) * 100;
        const yPct = (-_projVec.y * 0.5 + 0.5) * 100;
        if (xPct < 3 || xPct > 97 || yPct < 6 || yPct > 92) continue;

        lockedTargets.push({
          id: lk.id,
          kind: lk.kind,
          label: lk.label,
          xPct: Number(xPct.toFixed(1)),
          yPct: Number(yPct.toFixed(1)),
          progress: lk.progress,
          locked: lk.locked,
          distMeters: Math.max(5, Math.round(Math.hypot(lk.x - this.playerX, PLAYER_Z - lk.z) * 4)),
          isBoss: lk.isBoss,
        });
      }
    }

    return {
      ammo: this.missileAmmo,
      maxAmmo,
      rechargePct,
      maxLocks: getMissileMaxLocks(this.upgrades),
      lockedCount: this.activeMissileLocks.filter((l) => l.locked).length,
      inFlightCount,
      painting: this.missilePaintingHeld,
      lockedTargets,
    };
  }

  private updateEnemies(dt: number): void {
    const snap = this.ai.getSnapshot();
    const mods = snap.modifiers;
    const strategyColorHex = getStrategyAccentColor(snap.strategy);

    let hasAliveDodger = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.dying && e.enemyClass === 'dodger') {
        hasAliveDodger = true;
        break;
      }
    }

    this.incomingShotsScratch.length = 0;
    if (hasAliveDodger) {
      for (let i = 0; i < this.PLAYER_PROJ_POOL_END; i++) {
        const p = this.projectiles[i];
        if (p.active) {
          this.incomingShotsScratch.push({ x: p.x, z: p.z, vx: p.vx, vz: p.vz });
        }
      }
      // Dodgers also track incoming homing missiles to attempt evasive jinks!
      for (let i = 0; i < this.missiles.length; i++) {
        const m = this.missiles[i];
        if (m.active) {
          this.incomingShotsScratch.push({ x: m.x, z: m.z, vx: m.vx, vz: m.vz });
        }
      }
    }

    const speed = this.formationMarchSpeed * mods.speedScale;
    this.formationOffsetX += this.formationDir * speed * dt;

    let hitRightEdge = false;
    let hitLeftEdge = false;
    let activeAttackers = 0;
    let activeDivers = 0;

    for (const e of this.enemies) {
      if (e.dying) continue;
      if (e.attackWindup > 0) activeAttackers += 1;
      if (e.diveState !== 'formation') activeDivers += 1;
      const worldSlotX = e.slotX + this.formationOffsetX + mods.formationBiasX * 2.5;
      if (worldSlotX > PLAYFIELD_HALF_WIDTH - 2.2) hitRightEdge = true;
      if (worldSlotX < -PLAYFIELD_HALF_WIDTH + 2.2) hitLeftEdge = true;
    }

    if (hitRightEdge && this.formationDir > 0) {
      this.formationDir = -1;
      this.formationDropZ = Math.min(13.5, this.formationDropZ + (snap.adaptationStage === 1 ? 0.58 : 0.78));
    } else if (hitLeftEdge && this.formationDir < 0) {
      this.formationDir = 1;
      this.formationDropZ = Math.min(13.5, this.formationDropZ + (snap.adaptationStage === 1 ? 0.58 : 0.78));
    }

    // Coordinated Hunter Flanking Dive-Strafe dispatcher (max 1-2 concurrent divers so combat stays crisp & fair)
    this.hunterDiveCooldown = Math.max(0, this.hunterDiveCooldown - dt);
    const maxConcurrentDivers = snap.adaptationStage >= 2 || this.currentLevelNumber >= 3 ? 2 : 1;
    if (this.hunterDiveCooldown <= 0 && activeDivers < maxConcurrentDivers) {
      const diveReady = this.enemies.filter(
        (e) => !e.dying && !e.isBoss && e.enemyClass === 'hunter' && e.diveState === 'formation' && e.diveCooldown <= 0 && e.z < PLAYER_Z - 14,
      );
      if (diveReady.length > 0) {
        const diver = diveReady[Math.floor(Math.random() * diveReady.length)];
        diver.diveState = 'windup';
        diver.diveTimer = 0;
        diver.diveOriginX = diver.x;
        diver.diveOriginZ = diver.z;
        diver.diveTargetX = THREE.MathUtils.clamp(
          this.playerX + this.playerVx * 0.45,
          -PLAYFIELD_HALF_WIDTH + 3.2,
          PLAYFIELD_HALF_WIDTH - 3.2,
        );
        diver.diveSide = diver.x < this.playerX ? 1 : -1;
        diver.diveCooldown = 5.4;
        this.hunterDiveCooldown = Math.max(2.1, 4.1 - snap.adaptationStage * 0.65);
        this.spawnParticleBurst(diver.x, diver.y, diver.z + 0.5, 8, 0xff7b29, 7, 0.7);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.dying) {
        e.deathTimer -= dt;
        const t = Math.max(0, e.deathTimer / 0.3);
        e.mesh.scale.setScalar(Math.max(0.01, t * (e.isBoss ? 2.45 : e.enemyClass === 'commander' ? 1.25 : 1)));
        e.mesh.rotation.y += dt * 11;
        e.mesh.rotation.z += dt * 7;
        e.mesh.position.y += dt * 2.6;
        if (e.deathTimer <= 0) {
          this.scene.remove(e.mesh);
          e.dispose();
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        for (const mat of e.flashMaterials) {
          mat.emissive.copy(e.hitFlashTimer > 0 ? _colorFlash : _colorBlack);
          mat.emissiveIntensity = e.hitFlashTimer > 0 ? 0.82 : 0;
        }
      }

      e.hitRecoilZ = THREE.MathUtils.damp(e.hitRecoilZ, 0, 12, dt);
      e.diveCooldown = Math.max(0, e.diveCooldown - dt);

      if (e.enemyClass === 'dodger') {
        e.dodgeCooldown = Math.max(0, e.dodgeCooldown - dt);
        e.dodgeOffsetX = THREE.MathUtils.damp(e.dodgeOffsetX, 0, 2.2, dt);
        e.dodgeVisualRoll = THREE.MathUtils.damp(e.dodgeVisualRoll, 0, 8, dt);

        if (e.dodgeCooldown <= 0 && this.incomingShotsScratch.length > 0) {
          const dir = this.ai.computeDodgerEvadeDirection(e.x, e.z, this.incomingShotsScratch, Math.random());
          if (dir !== 0) {
            e.dodgeOffsetX = THREE.MathUtils.clamp(e.dodgeOffsetX + dir * 3.2, -5.2, 5.2);
            e.dodgeCooldown = Math.max(0.55, 1.32 - snap.adaptationStage * 0.24);
            e.dodgeVisualRoll = -dir * 1.18;
            this.sound.playDodgerWhoosh();
            this.spawnParticleBurst(e.x, e.y, e.z, 6, 0xc084fc, 6, 0.65);

            // Intelligent Dodger counter-fire right after a successful evasive jink!
            if (activeAttackers < mods.maxConcurrentAttackers + 1 && e.z < PLAYER_Z - 7) {
              const counter = computeDodgerCounterShot({
                shooterX: e.x,
                shooterZ: e.z,
                playerX: this.playerX,
                playerVx: this.playerVx,
                projectileSpeed: 20.5 * mods.projectileSpeedScale,
              });
              this.spawnProjectile(false, e.x, 0.1, e.z + 1.1, counter.vx, counter.vz, 1, 0xe879f9);
            }
          }
        }
      }

      const weaveX = Math.sin(this.elapsed * 2.4 + e.phaseOffset) * mods.weaveAmplitude;
      let targetX = e.slotX + this.formationOffsetX + mods.formationBiasX * 2.5 + weaveX + e.dodgeOffsetX;
      let targetZ = e.slotZ + (e.isBoss ? Math.sin(this.elapsed * 0.7) * 1.6 : this.formationDropZ);

      let hunterPredictedX = this.playerX;
      if (e.enemyClass === 'hunter') {
        hunterPredictedX = this.ai.predictHunterTargetX(this.playerX, PLAYER_Z - e.z, 19);
        const hunterShift = this.ai.computeHunterSlotOffset(e.slotX, e.slotZ, this.playerX);
        targetX += hunterShift.offsetX;
        targetZ += hunterShift.offsetZ;
      }

      if (e.isBoss) {
        const bossPhase = e.hp <= e.maxHp * 0.5 ? 2 : 1;
        const bossTrackX =
          Math.sin(this.elapsed * (bossPhase === 2 ? 1.35 : 0.85)) * 10.5 + this.playerX * 0.34;
        targetX = THREE.MathUtils.clamp(bossTrackX, -PLAYFIELD_HALF_WIDTH + 4.8, PLAYFIELD_HALF_WIDTH - 4.8);
      }

      targetX = THREE.MathUtils.clamp(targetX, -PLAYFIELD_HALF_WIDTH + 1.6, PLAYFIELD_HALF_WIDTH - 1.6);

      const prevX = e.x;
      const prevZ = e.z;
      let diveBank = 0;
      let divePitch = 0;

      if (e.diveState !== 'formation') {
        const pose = computeDiveStrafePose({
          state: e.diveState,
          timer: e.diveTimer,
          originX: e.diveOriginX,
          originZ: e.diveOriginZ,
          formationX: targetX,
          formationZ: targetZ,
          targetX: e.diveTargetX,
          flankSide: e.diveSide,
          dt,
        });
        e.diveState = pose.state;
        e.diveTimer = pose.timer;
        e.x = pose.x;
        e.y = pose.y;
        e.z = pose.z;
        diveBank = pose.bankRoll;
        divePitch = pose.pitchTilt;

        // Sharp predictive twin burst right at dive inflection point
        if (pose.shouldFireBurst) {
          const speed = 20.5 * mods.projectileSpeedScale;
          const aimX = this.ai.predictHunterTargetX(this.playerX, PLAYER_Z - e.z, speed);
          const dz = Math.max(4, PLAYER_Z - e.z);
          const vxAim = THREE.MathUtils.clamp(((aimX - e.x) / dz) * speed, -11.5, 11.5);
          this.spawnProjectile(false, e.x - 0.65, 0.1, e.z + 1.1, vxAim - 1.35, speed, 1, 0xff6b2b);
          this.spawnProjectile(false, e.x + 0.65, 0.1, e.z + 1.1, vxAim + 1.35, speed, 1, 0xff6b2b);
          this.spawnParticleBurst(e.x, e.y, e.z + 1.0, 7, 0xff7b29, 7, 0.65);
        }
      } else {
        const moveDamp = 1 - Math.exp(-(e.enemyClass === 'dodger' ? 9.5 : 5.8) * dt);
        e.x += (targetX - e.x) * moveDamp;
        e.z += (targetZ - e.z) * (1 - Math.exp(-4.5 * dt));
        e.y = e.slotY + Math.sin(this.elapsed * 2.2 + e.phaseOffset) * 0.24;
      }

      const safeDt = Math.max(0.001, dt);
      e.vx = (e.x - prevX) / safeDt;
      e.vz = (e.z - prevZ) / safeDt;

      e.mesh.position.set(e.x, e.y, e.z - e.hitRecoilZ);
      e.mesh.rotation.z = THREE.MathUtils.clamp(-e.vx * 0.035 + e.dodgeVisualRoll + diveBank, -1.25, 1.25);
      e.mesh.rotation.x = THREE.MathUtils.damp(e.mesh.rotation.x, divePitch - e.hitRecoilZ * 0.32, 10, dt);

      if (e.enemyClass === 'hunter') {
        const dxPred = hunterPredictedX - e.x;
        const dzPred = Math.max(5, PLAYER_Z - e.z);
        const targetYaw = THREE.MathUtils.clamp(Math.atan2(dxPred, dzPred) * 0.72, -0.58, 0.58);
        e.mesh.rotation.y = THREE.MathUtils.damp(e.mesh.rotation.y, targetYaw, 6, dt);
      }

      if (e.animatedParts.bossPlasmaMat) {
        const bossPhaseVal = e.hp <= e.maxHp * 0.5 ? 1.0 : 0.0;
        const telegraphVal = e.attackWindup > 0 ? Math.min(1, 1 - e.attackWindup / 0.72) : 0;
        e.animatedParts.bossPlasmaMat.uniforms.uTime.value = this.elapsed;
        e.animatedParts.bossPlasmaMat.uniforms.uPhase.value = THREE.MathUtils.damp(
          e.animatedParts.bossPlasmaMat.uniforms.uPhase.value as number,
          bossPhaseVal,
          3.2,
          dt,
        );
        e.animatedParts.bossPlasmaMat.uniforms.uTelegraph.value = telegraphVal;
        e.animatedParts.bossPlasmaMat.uniforms.uDamageFlash.value = e.hitFlashTimer > 0 ? 1.0 : 0.0;
      } else if (e.animatedParts.coreOrb) {
        const coreMat = e.animatedParts.coreOrb.material as THREE.MeshStandardMaterial;
        coreMat.emissive.lerp(_colorTemp.setHex(strategyColorHex), 1 - Math.exp(-4 * dt));
      }

      if (e.animatedParts.bossHexShieldMat && e.animatedParts.bossHexShield) {
        e.bossHitPulse = Math.max(0, e.bossHitPulse - dt * 3.4);
        const bossPhaseVal = e.hp <= e.maxHp * 0.5 ? 1.0 : 0.0;
        e.animatedParts.bossHexShield.rotation.y += dt * (bossPhaseVal > 0.5 ? 0.95 : 0.45);
        e.animatedParts.bossHexShieldMat.uniforms.uTime.value = this.elapsed;
        e.animatedParts.bossHexShieldMat.uniforms.uPhase.value = THREE.MathUtils.damp(
          e.animatedParts.bossHexShieldMat.uniforms.uPhase.value as number,
          bossPhaseVal,
          3.2,
          dt,
        );
        e.animatedParts.bossHexShieldMat.uniforms.uHpRatio.value = Math.max(0, e.hp / Math.max(1, e.maxHp));
        e.animatedParts.bossHexShieldMat.uniforms.uHitPulse.value = e.bossHitPulse;
      }

      this.animateEnemyParts(e, dt, hunterPredictedX, e.attackWindup > 0 || e.diveState === 'windup' || e.diveState === 'diving');

      if (e.isBoss) {
        e.bossAttackTimer -= dt;
        const bossPhase = e.hp <= e.maxHp * 0.5 ? 2 : 1;
        // Diegetic hull damage sparks when Act Boss enters Phase 2 (< 50% HP)
        if (bossPhase === 2 && Math.random() < dt * 7.5) {
          this.spawnParticleBurst(
            e.x + (Math.random() - 0.5) * 4.2,
            e.y + (Math.random() - 0.5) * 1.4,
            e.z + 1.2,
            2,
            0xff6b2b,
            6,
            0.75,
          );
        }
        if (e.bossAttackTimer <= 0 && e.attackWindup <= 0) {
          e.attackWindup = bossPhase === 2 ? 0.55 : 0.72;
          e.attackPendingType = Math.random() < 0.55 ? 'boss_sweep' : 'boss_barrage';
          e.bossAttackTimer = bossPhase === 2 ? 2.0 : 2.8;
          this.sound.playBossTelegraph();
        }
      }

      if (e.attackWindup > 0) {
        e.attackWindup -= dt;
        if (e.animatedParts.chargeOrbs) {
          const chargeScale = 1.0 + (1 - Math.max(0, e.attackWindup) / 0.72) * 1.45;
          for (const orb of e.animatedParts.chargeOrbs) {
            orb.scale.setScalar(chargeScale);
            (orb.material as THREE.MeshStandardMaterial).emissive.setHex(0xff3b30);
          }
        }
        if (e.attackWindup <= 0) {
          this.fireEnemyAttack(e, mods.projectileSpeedScale, mods.commanderSyncBoost);
          e.attackPendingType = null;
          if (e.animatedParts.chargeOrbs) {
            for (const orb of e.animatedParts.chargeOrbs) {
              orb.scale.setScalar(1);
              (orb.material as THREE.MeshStandardMaterial).emissive.setHex(0x00e5ff);
            }
          }
        }
      }

      if (e.z >= PLAYER_Z - 1.3) {
        this.damagePlayer();
        e.slotZ -= 7;
        this.formationDropZ = Math.max(0, this.formationDropZ - 4.5);
      }
    }

    this.formationFireTimer -= dt * mods.fireRateScale;
    if (this.formationFireTimer <= 0 && activeAttackers < mods.maxConcurrentAttackers) {
      this.formationFireTimer = this.formationFireInterval * (0.78 + Math.random() * 0.44);
      const candidates = this.enemies.filter((e) => !e.dying && !e.isBoss && e.attackWindup <= 0);
      if (candidates.length > 0) {
        let shooter = candidates[Math.floor(Math.random() * candidates.length)];
        if (mods.suppressTargetX !== null && Math.random() < 0.72) {
          let bestDist = Infinity;
          for (const c of candidates) {
            const d = Math.abs(c.x - mods.suppressTargetX);
            if (d < bestDist) {
              bestDist = d;
              shooter = c;
            }
          }
        }
        shooter.attackWindup = shooter.enemyClass === 'commander' ? 0.55 : 0.34;
        shooter.attackPendingType = shooter.enemyClass === 'commander' ? 'spread' : 'normal';
        if (shooter.enemyClass === 'commander') {
          this.sound.playBossTelegraph();
        }
      }
    }
  }

  private animateEnemyParts(
    e: EnemyEntity,
    dt: number,
    predictedTargetX: number,
    isTelegraphing: boolean,
  ): void {
    if (e.animatedParts.gyroRing) e.animatedParts.gyroRing.rotation.z += dt * 4.0;
    if (e.animatedParts.outerRing) e.animatedParts.outerRing.rotation.z += dt * 1.5;
    if (e.animatedParts.innerRing) {
      e.animatedParts.innerRing.rotation.y -= dt * 2.4;
      e.animatedParts.innerRing.rotation.x += dt * 0.9;
    }
    if (e.animatedParts.wings) {
      const flare = Math.abs(e.dodgeVisualRoll) * 0.45;
      e.animatedParts.wings[0].rotation.z = 0.24 + flare;
      e.animatedParts.wings[1].rotation.z = -0.24 - flare;
    }
    if (e.animatedParts.scannerEye) {
      const dx = predictedTargetX - e.x;
      const aimAngle = THREE.MathUtils.clamp(Math.atan2(dx, Math.max(4, PLAYER_Z - e.z)), -0.8, 0.8);
      e.animatedParts.scannerEye.rotation.y = THREE.MathUtils.damp(
        e.animatedParts.scannerEye.rotation.y,
        aimAngle * 0.65,
        10,
        dt,
      );
    }
    if (e.animatedParts.lockRing) {
      e.animatedParts.lockRing.rotation.z += dt * (isTelegraphing ? 9.5 : 2.2);
      const targetScale = isTelegraphing ? 1.55 : 0.85 + Math.sin(this.elapsed * 4 + e.phaseOffset) * 0.12;
      e.animatedParts.lockRing.scale.setScalar(
        THREE.MathUtils.damp(e.animatedParts.lockRing.scale.x, targetScale, 12, dt),
      );
      const mat = e.animatedParts.lockRing.material as THREE.MeshBasicMaterial;
      mat.opacity = isTelegraphing ? 0.52 : 0.2;
      mat.color.setHex(isTelegraphing ? 0xd93026 : 0xc4581c);
    }
    if (e.animatedParts.hunterThrusters) {
      const flicker = 0.85 + Math.sin(this.elapsed * 38 + e.phaseOffset) * 0.22;
      for (const flame of e.animatedParts.hunterThrusters) {
        flame.scale.set(1, 1, flicker);
      }
    }
  }

  private fireEnemyAttack(e: EnemyEntity, speedScale: number, commanderSyncBoost: boolean): void {
    const baseSpeed = 18.6 * speedScale;
    const isPhase2Boss = e.isBoss && e.hp <= e.maxHp * 0.5;

    if (e.attackPendingType === 'boss_sweep') {
      const angles = isPhase2Boss
        ? [-0.56, -0.37, -0.19, 0, 0.19, 0.37, 0.56]
        : [-0.48, -0.24, 0, 0.24, 0.48];
      for (const a of angles) {
        this.spawnProjectile(
          false,
          e.x + Math.sin(a) * 1.8,
          0.1,
          e.z + 2.8,
          Math.sin(a) * baseSpeed * 0.98,
          Math.cos(a) * baseSpeed * (isPhase2Boss ? 1.08 : 1.0),
          1,
          0xff3b30,
        );
      }
      this.spawnParticleBurst(e.x, 0.25, e.z + 2.5, 12, 0xff5a1f, 8, 0.85);
      return;
    }

    if (e.attackPendingType === 'boss_barrage') {
      const targetX = this.ai.predictHunterTargetX(this.playerX, PLAYER_Z - e.z, baseSpeed * 1.18);
      const dz = Math.max(4, PLAYER_Z - e.z);
      const vxAim = ((targetX - e.x) / dz) * baseSpeed * 1.08;
      this.spawnProjectile(false, e.x - 3.1, 0.1, e.z + 2.7, vxAim * 0.9, baseSpeed * 1.15, 1, 0xff8a2b);
      this.spawnProjectile(false, e.x + 3.1, 0.1, e.z + 2.7, vxAim * 0.9, baseSpeed * 1.15, 1, 0xff8a2b);
      this.spawnProjectile(false, e.x, 0.1, e.z + 2.9, vxAim, baseSpeed * 1.24, 1, 0xff3b30);
      if (isPhase2Boss) {
        this.spawnProjectile(false, e.x - 1.6, 0.1, e.z + 2.8, vxAim * 1.12 - 2.2, baseSpeed * 1.18, 1, 0xe879f9);
        this.spawnProjectile(false, e.x + 1.6, 0.1, e.z + 2.8, vxAim * 1.12 + 2.2, baseSpeed * 1.18, 1, 0xe879f9);
      }
      return;
    }

    if (e.attackPendingType === 'spread') {
      // Tactical Commander Pincer Containment Volley — brackets player strafe lane cleanly
      const pincerShots = computePincerVolleyVectors({
        shooterX: e.x,
        shooterZ: e.z,
        playerX: this.playerX,
        playerVx: this.playerVx,
        projectileSpeed: baseSpeed * (commanderSyncBoost ? 1.08 : 1.0),
      });
      for (let i = 0; i < pincerShots.length; i++) {
        const shot = pincerShots[i];
        this.spawnProjectile(
          false,
          e.x + (i - 1) * 0.65,
          0.1,
          e.z + 1.5,
          shot.vx,
          shot.vz,
          1,
          i === 1 ? 0xff4d6d : 0xffa73b,
        );
      }
      return;
    }

    if (e.enemyClass === 'hunter' || commanderSyncBoost) {
      const targetX = this.ai.predictHunterTargetX(this.playerX, PLAYER_Z - e.z, baseSpeed * 1.08);
      const dz = Math.max(4, PLAYER_Z - e.z);
      const vx = THREE.MathUtils.clamp(((targetX - e.x) / dz) * baseSpeed * 1.05, -10.5, 10.5);
      this.spawnProjectile(
        false,
        e.x,
        0.1,
        e.z + 1.3,
        vx,
        baseSpeed * 1.06,
        1,
        e.enemyClass === 'hunter' ? 0xff6b2b : 0xd946ef,
      );
    } else {
      this.spawnProjectile(false, e.x, 0.1, e.z + 1.1, 0, baseSpeed * 1.14, 1, 0xd946ef);
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.length; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      if (!p.fromPlayer) {
        p.mesh.rotation.y += dt * 7;
        p.mesh.rotation.x += dt * 5;
      }

      if (p.z < -34 || p.z > PLAYER_Z + 6 || Math.abs(p.x) > PLAYFIELD_HALF_WIDTH + 5) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      if (p.fromPlayer) {
        let consumed = false;
        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (e.dying) continue;
          if (p.piercing && p.hitEnemyIds.has(e.id)) continue;
          if (checkCircleCollision2D(p.x, p.z, p.radius, e.x, e.z, e.radius)) {
            this.handleEnemyHit(e, p.damage, false, p.fromWingman, p.wingmanSide);
            if (p.piercing) {
              p.hitEnemyIds.add(e.id);
            } else {
              p.active = false;
              p.mesh.visible = false;
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) {
          for (let j = this.meteors.length - 1; j >= 0; j--) {
            const m = this.meteors[j];
            if (m.hp <= 0) continue;
            const meteorKey = `meteor_${m.id}`;
            if (p.piercing && p.hitEnemyIds.has(meteorKey)) continue;
            if (checkCircleCollision2D(p.x, p.z, p.radius, m.x, m.z, m.radius * 1.12)) {
              this.damageMeteor(m, p.damage, false, p.fromWingman, p.wingmanSide);
              if (p.piercing) {
                p.hitEnemyIds.add(meteorKey);
              } else {
                p.active = false;
                p.mesh.visible = false;
                break;
              }
            }
          }
        }
      } else {
        const hit = checkCircleCollision2D(p.x, p.z, p.radius, this.playerX, PLAYER_Z, 1.32);
        if (hit) {
          p.active = false;
          p.mesh.visible = false;
          this.damagePlayer();
        } else {
          // Check if enemy projectile strikes an active wingman starfighter
          let hitWingman = false;
          for (let wIdx = 0; wIdx < this.wingmen.length; wIdx++) {
            const w = this.wingmen[wIdx];
            if (w.respawnTimer > 0) continue;
            if (checkCircleCollision2D(p.x, p.z, p.radius, w.x, w.z, 1.05)) {
              p.active = false;
              p.mesh.visible = false;
              this.damageWingman(w, 1);
              hitWingman = true;
              break;
            }
          }
          if (!hitWingman && Math.abs(p.z - PLAYER_Z) < 1.3 && Math.abs(p.x - this.playerX) < 3.6) {
            this.ai.recordNearMissAvoidance(dt);
          }
        }
      }
    }
  }

  private handleEnemyHit(
    e: EnemyEntity,
    damage: number,
    fromBeam = false,
    fromWingman = false,
    wingmanSide: WingmanSide | null = null,
  ): void {
    if (!fromBeam && !fromWingman) {
      this.ai.recordShotHit();
    }
    e.hp -= damage;
    e.hitFlashTimer = fromBeam ? 0.025 : 0.065;
    if (!e.isBoss && !fromBeam) {
      e.hitRecoilZ = Math.min(0.95, e.hitRecoilZ + 0.42);
    }
    if (e.isBoss) {
      e.bossHitPulse = fromBeam ? Math.max(e.bossHitPulse, 0.58) : 1.0;
    }

    if (e.hp > 0) {
      if (!fromBeam) {
        this.sound.playEnemyHit();
        this.spawnParticleBurst(e.x, e.y, e.z + 0.5, 7, fromWingman ? 0x34d399 : 0x00f0ff, 8, 0.7);
      }
      return;
    }

    e.dying = true;
    e.deathTimer = 0.3;
    this.ai.recordEnemyDefeated();
    // Kills accelerate homing missile pod reload slightly
    if (this.missileAmmo < getMissileMaxAmmo(this.upgrades)) {
      this.missileRechargeTimer += 0.55;
    }
    if (fromWingman) {
      this.recordWingmanAssist(wingmanSide);
    }

    const { points, nextCombo } = calculateKillScore(e.scoreValue, this.combo);
    this.score += points;
    const creditGain = e.creditValue;
    this.runCredits += creditGain;
    this.totalCreditsEarnedThisRun += creditGain;
    this.combo = nextCombo;
    this.comboDecayTimer = 3.2;
    this.bestScore = Math.max(this.bestScore, Math.round(this.score));

    const ship = getShipSpec(this.selectedShip);
    if (this.buffs.overdriveActiveSec <= 0) {
      const gain = e.isBoss ? 100 : getOverdriveGainPerKill(this.upgrades, ship);
      this.buffs.overdriveCharge = Math.min(100, this.buffs.overdriveCharge + gain);
    }

    const heavy = e.isBoss || e.enemyClass === 'commander';
    this.hitstopTimer = heavy ? 0.06 : 0.032;
    this.trauma = Math.min(1, this.trauma + (heavy ? 0.65 : 0.24));
    this.sound.playExplosion(heavy);

    const burstColor =
      e.enemyClass === 'dodger' ? 0xc084fc : e.enemyClass === 'commander' ? 0xffa73b : 0xff6b2b;
    this.explosionLight.position.set(e.x, e.y + 1.2, e.z);
    this.explosionLight.color.setHex(burstColor);
    this.explosionLightIntensity = heavy ? 42 : 22;

    this.spawnShockwave(e.x, e.y, e.z, burstColor, heavy ? 8.8 : 4.2, heavy ? 0.52 : 0.34);
    this.spawnParticleBurst(e.x, e.y, e.z, heavy ? 36 : 18, burstColor, heavy ? 16 : 11, heavy ? 1.5 : 1.05);
    this.spawnParticleBurst(e.x, e.y, e.z, heavy ? 16 : 7, 0x00f0ff, 13, 0.85);

    this.maybeSpawnPowerUp(e.x, e.z, e.enemyClass === 'commander' && !e.isBoss && Math.random() < 0.22);
    const classMetric =
      e.enemyClass === 'hunter'
        ? 'hunter_kills'
        : e.enemyClass === 'dodger'
          ? 'dodger_kills'
          : 'commander_kills';
    this.advanceBounties({ kills: 1, [classMetric]: 1, score_earned: points });
    this.hudDirty = true;
  }

  private spawnMeteor(
    forcedX?: number,
    forcedZ?: number,
    forcedRadius?: number,
    forcedVx?: number,
    forcedVz?: number,
  ): void {
    const radius = forcedRadius ?? 0.96 + Math.random() * 0.52;
    const x = forcedX ?? (Math.random() - 0.5) * (PLAYFIELD_HALF_WIDTH * 1.68);
    const z = forcedZ ?? -36;
    const y = 0.14;
    // Maximum asteroid meteor velocity right from Level 1 Wave 1
    const vz = forcedVz ?? METEOR_MAX_SPEED_Z - 1.0 + Math.random() * 2.6;
    const centerPull = -x * (0.1 + Math.random() * 0.08);
    const vx =
      forcedVx ??
      THREE.MathUtils.clamp(
        centerPull + (Math.random() - 0.5) * 4.2,
        -METEOR_MAX_LATERAL_SPEED,
        METEOR_MAX_LATERAL_SPEED,
      );

    const rig = createMeteorModel(radius);
    rig.group.position.set(x, y, z);
    rig.group.rotation.y = Math.atan2(vx, vz);
    this.scene.add(rig.group);

    const maxHp = getMeteorMaxHp(radius, this.currentLevelNumber);
    this.meteors.push({
      id: this.meteorIdSeq++,
      x,
      y,
      z,
      vx,
      vz,
      radius,
      hp: maxHp,
      maxHp,
      hitFlashTimer: 0,
      rotSpeedX: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.7),
      rotSpeedY: (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.5),
      mesh: rig.group,
      rockMesh: rig.rockMesh,
      flameTail: rig.flameTail,
      innerTail: rig.innerTail,
      debrisGroup: rig.debrisGroup,
      rockMaterial: rig.rockMaterial,
      dispose: rig.dispose,
    });
  }

  private shatterMeteor(m: MeteorEntity, awardPlayer: boolean): void {
    const idx = this.meteors.indexOf(m);
    if (idx !== -1) {
      this.meteors.splice(idx, 1);
    }
    this.scene.remove(m.mesh);
    m.dispose();

    this.sound.playExplosion(false);
    this.trauma = Math.min(1, this.trauma + 0.24);
    this.explosionLight.position.set(m.x, m.y + 1.1, m.z);
    this.explosionLight.color.setHex(0xff6b2b);
    this.explosionLightIntensity = Math.max(this.explosionLightIntensity, 26);

    this.spawnShockwave(m.x, m.y, m.z, 0xff6b2b, 4.6, 0.38);
    this.spawnParticleBurst(m.x, m.y, m.z, 24, 0xff6b2b, 13, 1.15);
    this.spawnParticleBurst(m.x, m.y, m.z, 12, 0xffe49e, 15, 0.82);

    if (awardPlayer) {
      this.score += 120;
      this.runCredits += 15;
      this.totalCreditsEarnedThisRun += 15;
      this.bestScore = Math.max(this.bestScore, Math.round(this.score));
      if (Math.random() < 0.06) {
        this.maybeSpawnPowerUp(m.x, m.z, true);
      }
      this.advanceBounties({ meteors_shattered: 1, score_earned: 120 });
      this.hudDirty = true;
    }
  }

  private damageMeteor(
    m: MeteorEntity,
    damage: number,
    fromBeam: boolean,
    fromWingman = false,
    wingmanSide: WingmanSide | null = null,
  ): void {
    if (!fromBeam && !fromWingman) {
      this.ai.recordShotHit();
    }
    m.hp -= damage;
    m.hitFlashTimer = fromBeam ? 0.04 : 0.085;
    if (m.hp > 0) {
      if (!fromBeam) {
        this.sound.playEnemyHit();
        this.spawnParticleBurst(m.x, m.y, m.z + m.radius * 0.5, 6, 0xffa73b, 9, 0.72);
      }
      return;
    }
    if (fromWingman) {
      this.recordWingmanAssist(wingmanSide);
    }
    this.shatterMeteor(m, true);
  }

  private updateMeteors(dt: number): void {
    this.meteorSpawnTimer -= dt;
    if (this.meteorSpawnTimer <= 0) {
      const interval = getMeteorSpawnInterval(this.currentLevelNumber);
      this.meteorSpawnTimer = interval * (0.72 + Math.random() * 0.42);
      if (this.meteors.length < 6) {
        this.spawnMeteor();
        // Occasional twin asteroid cluster on higher waves/levels
        if (this.meteors.length < 5 && Math.random() < 0.28) {
          this.spawnMeteor();
        }
      }
    }

    this.meteorSparkAccum += dt;
    const emitEmbers = this.meteorSparkAccum >= 0.05;
    if (emitEmbers) this.meteorSparkAccum = 0;

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m) continue;

      m.x += m.vx * dt;
      m.z += m.vz * dt;
      m.mesh.position.set(m.x, m.y, m.z);
      m.rockMesh.rotation.x += m.rotSpeedX * dt;
      m.rockMesh.rotation.y += m.rotSpeedY * dt;
      m.debrisGroup.rotation.z += dt * 3.2;

      const flicker = 0.88 + Math.sin(this.elapsed * 34 + m.id * 1.7) * 0.2;
      m.flameTail.scale.set(1, 1, flicker);
      m.innerTail.scale.set(1, 1, 0.9 + Math.cos(this.elapsed * 42 + m.id) * 0.18);

      if (m.hitFlashTimer > 0) {
        m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
        m.rockMaterial.emissive.setHex(m.hitFlashTimer > 0 ? 0xffffff : 0xff6a24);
        m.rockMaterial.emissiveIntensity = m.hitFlashTimer > 0 ? 2.8 : 1.65;
      }

      if (emitEmbers) {
        this.spawnParticleBurst(
          m.x - m.vx * 0.08,
          m.y,
          m.z - m.radius * 1.15,
          1,
          Math.random() < 0.5 ? 0xff6b2b : 0xffe49e,
          4.8,
          0.55,
        );
      }

      // 100% lethal catastrophic impact against player starfighter
      if (checkCircleCollision2D(m.x, m.z, m.radius * 0.86, this.playerX, PLAYER_Z, 1.45)) {
        this.shatterMeteor(m, false);
        this.destroyPlayerByMeteor();
        continue;
      }

      // Kinetic impact against active wingmen (wingmen dodge meteors autonomously, but direct hits hurt)
      let hitWingman = false;
      for (let wIdx = 0; wIdx < this.wingmen.length; wIdx++) {
        const w = this.wingmen[wIdx];
        if (w.respawnTimer > 0) continue;
        if (checkCircleCollision2D(m.x, m.z, m.radius * 0.82, w.x, w.z, 1.15)) {
          this.shatterMeteor(m, false);
          this.damageWingman(w, 2);
          hitWingman = true;
          break;
        }
      }
      if (hitWingman) continue;

      // Kinetic impact against alien spacecraft (meteors are true environmental hazards)
      let hitAlien = false;
      for (let j = 0; j < this.enemies.length; j++) {
        const e = this.enemies[j];
        if (e.dying || e.isBoss) continue;
        if (checkCircleCollision2D(m.x, m.z, m.radius * 0.82, e.x, e.z, e.radius)) {
          this.shatterMeteor(m, false);
          this.handleEnemyHit(e, 4, true);
          hitAlien = true;
          break;
        }
      }
      if (hitAlien) continue;

      if (m.z > PLAYER_Z + 9 || Math.abs(m.x) > PLAYFIELD_HALF_WIDTH + 9) {
        this.scene.remove(m.mesh);
        m.dispose();
        this.meteors.splice(i, 1);
      }
    }
  }

  private updatePowerUps(dt: number): void {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.z += 7.4 * dt;
      const hoverY = pu.y + Math.sin(this.elapsed * 4.2 + pu.id) * 0.24;
      pu.mesh.position.set(pu.x, hoverY, pu.z);

      // Multi-axis gyroscopic 3D capsule animation
      pu.coreGroup.rotation.y += dt * 3.1;
      pu.coreGroup.rotation.x = Math.sin(this.elapsed * 2.4 + pu.id) * 0.28;
      pu.outerRing.rotation.z += dt * 2.2;
      pu.outerRing.rotation.y -= dt * 1.4;
      pu.innerRing.rotation.x -= dt * 3.4;
      pu.innerRing.rotation.y += dt * 2.6;
      const pulse = 0.92 + Math.sin(this.elapsed * 6.5 + pu.id) * 0.14;
      pu.beaconMesh.scale.set(pulse, 1, pulse);

      if (checkCircleCollision2D(pu.x, pu.z, 1.0, this.playerX, PLAYER_Z, 1.95)) {
        this.collectPowerUp(pu.type);
        this.scene.remove(pu.mesh);
        pu.dispose();
        this.powerUps.splice(i, 1);
        continue;
      }

      if (pu.z > PLAYER_Z + 5) {
        this.scene.remove(pu.mesh);
        pu.dispose();
        this.powerUps.splice(i, 1);
      }
    }
  }

  private collectPowerUp(type: PowerUpType): void {
    this.sound.playPowerUp();
    this.score += 100;
    this.runCredits += 15;
    this.totalCreditsEarnedThisRun += 15;
    this.spawnShockwave(this.playerX, 0.2, PLAYER_Z, 0x38bdf8, 4.2, 0.32);
    this.spawnParticleBurst(this.playerX, 0.3, PLAYER_Z, 16, 0x38bdf8, 10, 0.9);

    switch (type) {
      case 'rapid_fire':
        this.buffs.rapidFireSec = Math.min(14, this.buffs.rapidFireSec + 7.5);
        break;
      case 'triple_spread':
        this.buffs.tripleSpreadSec = Math.min(14, this.buffs.tripleSpreadSec + 8.0);
        break;
      case 'shield':
        this.buffs.shieldCharges = Math.min(6, this.buffs.shieldCharges + 1);
        break;
      case 'repair':
        this.hp = Math.min(this.maxHp, this.hp + 1);
        break;
      case 'overdrive':
        this.buffs.overdriveCharge = 100;
        break;
    }
    this.advanceBounties({ powerups_collected: 1, score_earned: 100 });
    this.emitHud();
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.PARTICLE_COUNT; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 1 - 2.0 * dt;
      p.vy *= 1 - 2.0 * dt;
      p.vz *= 1 - 1.5 * dt;

      const s = p.scale * (1 - p.age / p.life);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.age * 6, p.age * 8, 0);
      _dummy.scale.setScalar(Math.max(0.01, s));
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }

    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateGameplayCamera(dt: number, speedBoost: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const shake = this.trauma * this.trauma;
    const shakeX = Math.sin(this.elapsed * 57) * 0.8 * shake;
    const shakeY = Math.cos(this.elapsed * 63) * 0.6 * shake;

    if (this.cameraMode === 'cockpit') {
      const targetFov = speedBoost > 1.5 ? 74 : 67;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }

      const targetRoll = THREE.MathUtils.clamp(
        -this.gForceLateral * 0.085 - this.playerVx * 0.0055,
        -0.28,
        0.28,
      );
      const targetPitch = THREE.MathUtils.clamp(
        this.playerRecoilZ * 0.12 - this.gForceSurge * 0.02 + Math.sin(this.elapsed * 4.2) * 0.008,
        -0.1,
        0.1,
      );
      this.cockpitRollRad = THREE.MathUtils.damp(this.cockpitRollRad, targetRoll, 11, dt);
      this.cockpitPitchRad = THREE.MathUtils.damp(this.cockpitPitchRad, targetPitch, 12, dt);

      const alpha = 1 - Math.exp(-16 * dt);
      _camPosTarget.set(
        this.playerX + shakeX * 0.35,
        1.25 + Math.sin(this.elapsed * 3.6) * 0.06 + shakeY * 0.35,
        PLAYER_Z - 0.35 + this.playerRecoilZ * 0.45,
      );
      _camLookTarget.set(
        this.playerX * 0.88 + this.playerVx * 0.06,
        0.38 + this.cockpitPitchRad * 8.5,
        -24,
      );
      this.camera.position.lerp(_camPosTarget, alpha);
      _camLookCurrent.lerp(_camLookTarget, alpha);
      this.camera.lookAt(_camLookCurrent);
      this.camera.rotateZ(this.cockpitRollRad);

      // Physical G-force seat inertia lag on the 3D cockpit struts & combiner
      this.cockpitRig.group.position.set(
        THREE.MathUtils.clamp(-this.gForceLateral * 0.022, -0.075, 0.075),
        THREE.MathUtils.clamp(-this.gForceSurge * 0.012, -0.04, 0.04),
        THREE.MathUtils.clamp(this.gForceSurge * 0.022, -0.04, 0.06),
      );
      this.cockpitRig.group.rotation.set(
        this.cockpitPitchRad * 0.35,
        0,
        -this.cockpitRollRad * 0.24,
      );
      return;
    }

    const targetFov = speedBoost > 1.5 ? 54 : 49;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    const aspect = this.camera.aspect || 1.6;
    const portraitBoost = aspect < 1.1 ? (1.1 - aspect) * 23.5 : 0;

    const alpha = 1 - Math.exp(-5.5 * dt);
    _camPosTarget.set(
      this.playerX * (aspect < 1.0 ? 0.18 : 0.28) + shakeX,
      19.2 + portraitBoost * 0.78 + shakeY,
      33.5 + portraitBoost * 1.15,
    );
    _camLookTarget.set(this.playerX * 0.14, -0.9, -0.8);
    this.camera.position.lerp(_camPosTarget, alpha);
    _camLookCurrent.lerp(_camLookTarget, alpha);
    this.camera.lookAt(_camLookCurrent);
  }

  private buildCockpitRadarBlips(): {
    blips: CockpitRadarBlip[];
    nearestMeteorDist: number | null;
    lockedTarget: CockpitLockedTarget | null;
  } {
    const blips: CockpitRadarBlip[] = [];
    const maxForwardRange = 46;
    const lateralScale = PLAYFIELD_HALF_WIDTH * 1.25;
    let bestTarget: EnemyEntity | null = null;
    let bestTargetScore = Infinity;

    const lockedIds = new Set<string>();
    for (let i = 0; i < this.activeMissileLocks.length; i++) {
      if (this.activeMissileLocks[i].locked || this.activeMissileLocks[i].progress >= 0.4) {
        lockedIds.add(this.activeMissileLocks[i].id);
      }
    }

    for (const e of this.enemies) {
      if (e.dying) continue;
      const dx = THREE.MathUtils.clamp((e.x - this.playerX) / lateralScale, -1, 1);
      const dz = THREE.MathUtils.clamp((PLAYER_Z - e.z) / maxForwardRange, 0, 1);
      const dy = THREE.MathUtils.clamp((e.y - 0.1) / 2.2, -0.6, 1);
      const isManeuvering = e.diveState !== 'formation' || Math.abs(e.dodgeVisualRoll) > 0.18;
      const threatEval = projectRadarTrajectoryThreat({
        contactX: e.x,
        contactZ: e.z,
        vx: e.vx,
        vz: e.vz,
        playerX: this.playerX,
      });
      blips.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        y: Number(dy.toFixed(2)),
        vx: Number(THREE.MathUtils.clamp(e.vx / 16, -1, 1).toFixed(2)),
        vz: Number(THREE.MathUtils.clamp(e.vz / 22, -1, 1).toFixed(2)),
        kind: e.isBoss ? 'boss' : e.enemyClass,
        locked: lockedIds.has(e.id),
        maneuvering: isManeuvering,
        impactThreat: threatEval.threat,
      });

      const forwardDist = PLAYER_Z - e.z;
      if (forwardDist > 1.5) {
        const score = e.isBoss ? -1000 : Math.abs(e.x - this.playerX) * 1.8 + forwardDist * 0.35;
        if (score < bestTargetScore) {
          bestTargetScore = score;
          bestTarget = e;
        }
      }
    }

    let nearestMeteorDist: number | null = null;
    for (const m of this.meteors) {
      if (m.z > PLAYER_Z + 6) continue;
      const dist = Math.hypot(m.x - this.playerX, PLAYER_Z - m.z);
      if (nearestMeteorDist === null || dist < nearestMeteorDist) {
        nearestMeteorDist = dist;
      }
      const dx = THREE.MathUtils.clamp((m.x - this.playerX) / lateralScale, -1, 1);
      const dz = THREE.MathUtils.clamp((PLAYER_Z - m.z) / maxForwardRange, 0, 1);
      const threatEval = projectRadarTrajectoryThreat({
        contactX: m.x,
        contactZ: m.z,
        vx: m.vx,
        vz: m.vz,
        playerX: this.playerX,
        corridorHalfWidth: 4.8,
      });
      blips.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        y: 0.12,
        vx: Number(THREE.MathUtils.clamp(m.vx / 14, -1, 1).toFixed(2)),
        vz: Number(THREE.MathUtils.clamp(m.vz / 26, -1, 1).toFixed(2)),
        kind: 'meteor',
        locked: lockedIds.has(`meteor_${m.id}`),
        impactThreat: threatEval.threat,
      });
    }

    // Track incoming enemy plasma fire vectors on the 3D holographic mini-radar
    let enemyShotCount = 0;
    for (let i = this.PLAYER_PROJ_POOL_END; i < this.projectiles.length && enemyShotCount < 14; i++) {
      const p = this.projectiles[i];
      if (!p.active || p.z > PLAYER_Z + 1.5) continue;
      const dx = THREE.MathUtils.clamp((p.x - this.playerX) / lateralScale, -1, 1);
      const dz = THREE.MathUtils.clamp((PLAYER_Z - p.z) / maxForwardRange, 0, 1);
      blips.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        y: 0.05,
        vx: Number(THREE.MathUtils.clamp(p.vx / 16, -1, 1).toFixed(2)),
        vz: Number(THREE.MathUtils.clamp(p.vz / 24, -1, 1).toFixed(2)),
        kind: 'enemy_shot',
      });
      enemyShotCount += 1;
    }

    // Active in-flight player homing missiles on 3D holographic mini-radar
    for (let i = 0; i < this.missiles.length; i++) {
      const ms = this.missiles[i];
      if (!ms.active) continue;
      const dx = THREE.MathUtils.clamp((ms.x - this.playerX) / lateralScale, -1, 1);
      const dz = THREE.MathUtils.clamp((PLAYER_Z - ms.z) / maxForwardRange, 0, 1);
      blips.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        y: Number(THREE.MathUtils.clamp(ms.y / 2.2, -0.4, 0.8).toFixed(2)),
        vx: Number(THREE.MathUtils.clamp(ms.vx / 24, -1, 1).toFixed(2)),
        vz: Number(THREE.MathUtils.clamp(ms.vz / 32, -1, 1).toFixed(2)),
        kind: 'missile',
      });
    }

    // Friendly autonomous wingmen on Cockpit MFD-01 3D Holographic Tactical Radar
    for (const w of this.wingmen) {
      if (w.respawnTimer > 0) continue;
      const dx = THREE.MathUtils.clamp((w.x - this.playerX) / lateralScale, -1, 1);
      const dz = THREE.MathUtils.clamp((PLAYER_Z - w.z) / maxForwardRange, -0.06, 1);
      blips.push({
        x: Number(dx.toFixed(2)),
        z: Number(dz.toFixed(2)),
        y: 0.1,
        vx: Number(THREE.MathUtils.clamp(w.vx / 18, -1, 1).toFixed(2)),
        vz: Number(THREE.MathUtils.clamp(w.vz / 18, -1, 1).toFixed(2)),
        kind: 'wingman',
      });
    }

    let lockedTarget: CockpitLockedTarget | null = null;
    if (bestTarget) {
      const forwardDist = Math.max(2, PLAYER_Z - bestTarget.z);
      const lateralOffset = bestTarget.x - this.playerX;
      const xNorm = THREE.MathUtils.clamp(lateralOffset / (forwardDist * 0.72), -0.92, 0.92);
      const yNorm = THREE.MathUtils.clamp((bestTarget.y - 0.8) / (forwardDist * 0.55) - 0.06, -0.65, 0.65);
      lockedTarget = {
        label: bestTarget.isBoss ? this.activeBossName : bestTarget.enemyClass.toUpperCase(),
        xNorm: Number(xNorm.toFixed(2)),
        yNorm: Number(yNorm.toFixed(2)),
        distMeters: Math.round(Math.hypot(lateralOffset, forwardDist) * 4),
        hpPct: Math.max(1, Math.round((bestTarget.hp / Math.max(1, bestTarget.maxHp)) * 100)),
        isBoss: bestTarget.isBoss,
      };
    }

    return {
      blips,
      nearestMeteorDist: nearestMeteorDist !== null ? Math.round(nearestMeteorDist) : null,
      lockedTarget,
    };
  }

  private computeAsteroidProximityAlert(): AsteroidProximityAlert | null {
    if (this.phase !== 'playing' || this.meteors.length === 0) return null;
    const ALERT_RANGE_WORLD = 36;
    let closest: MeteorEntity | null = null;
    let closestDist = Infinity;

    for (let i = 0; i < this.meteors.length; i++) {
      const m = this.meteors[i];
      // Only warn about incoming or adjacent asteroids (not ones already well past the ship)
      if (m.hp <= 0 || m.z > PLAYER_Z + 2.5) continue;
      const dist = Math.hypot(m.x - this.playerX, PLAYER_Z - m.z);
      if (dist <= ALERT_RANGE_WORLD && dist < closestDist) {
        closestDist = dist;
        closest = m;
      }
    }

    if (!closest) return null;

    const dx = closest.x - this.playerX;
    const speedWorld = Math.hypot(closest.vx, closest.vz);
    const distanceMeters = Math.max(4, Math.round(closestDist * 5));
    const velocityKps = Number((speedWorld * 1.15).toFixed(1));
    const etaSeconds = Number(Math.max(0.1, closestDist / Math.max(1, speedWorld)).toFixed(1));
    const bearing: AsteroidProximityAlert['bearing'] =
      dx < -3.2 ? 'PORT' : dx > 3.2 ? 'STARBOARD' : 'DEAD AHEAD';
    const isCritical = closestDist < 20 || (Math.abs(dx) < 5.8 && closestDist < 28);
    const urgency = Number(THREE.MathUtils.clamp(1 - closestDist / ALERT_RANGE_WORLD, 0.12, 1).toFixed(2));

    return {
      distanceMeters,
      velocityKps,
      etaSeconds,
      bearing,
      severity: isCritical ? 'critical' : 'caution',
      urgency,
    };
  }

  private emitHud(): void {
    const boss = this.enemies.find((e) => e.isBoss && !e.dying);
    const aliveCount = this.enemies.filter((e) => !e.dying).length;
    const telemetry = this.ai.getSnapshot();
    const levelSpec = getCampaignLevel(this.currentLevelNumber);
    const actSpec = getCampaignAct(levelSpec.actNumber);
    const pilotRank = getPilotLevelFromXp(this.pilotXp);
    const asteroidAlert = this.computeAsteroidProximityAlert();
    const radar =
      this.cameraMode === 'cockpit'
        ? this.buildCockpitRadarBlips()
        : {
            blips: [] as CockpitRadarBlip[],
            nearestMeteorDist: null as number | null,
            lockedTarget: null as CockpitLockedTarget | null,
          };

    const mood = resolveMusicMood({
      phase: this.phase,
      bossActive: Boolean(boss),
      overdriveActive: this.buffs.overdriveActiveSec > 0,
      adaptationStage: telemetry.adaptationStage,
      hunterFormationMode: telemetry.hunterFormationMode,
    });
    this.sound.setMusicMood(mood);

    const speedBoost =
      this.buffs.overdriveActiveSec > 0 ? 1.75 : this.warpBoostTimer > 0 ? 1.95 : 1.15;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      score: Math.round(this.score),
      bestScore: this.bestScore,
      bestSurvivalSeconds: this.bestSurvivalSeconds,
      credits: this.getTotalAvailableCredits(),
      combo: this.combo,
      level: levelSpec.levelNumber,
      levelTitle: levelSpec.title,
      actNumber: actSpec.actNumber,
      actTitle: actSpec.title,
      wave: this.wave,
      totalWaves: this.totalWavesInLevel,
      waveTitle: this.waveTitle,
      pilotLevel: pilotRank.pilotLevel,
      pilotXp: this.pilotXp,
      pilotRankTitle: pilotRank.rankTitle,
      hp: this.hp,
      maxHp: this.maxHp,
      buffs: { ...this.buffs },
      bossActive: Boolean(boss),
      bossName: this.activeBossName,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss && boss.hp <= boss.maxHp * 0.5 ? 2 : 1,
      telemetry,
      upgrades: { ...this.upgrades },
      selectedShip: this.selectedShip,
      ownedShips: [...this.ownedShips],
      shipCustomizations: { ...this.shipCustomizations },
      highestUnlockedLevel: this.highestUnlockedLevel,
      levelStars: { ...this.levelStars },
      muted: this.sound.isMuted(),
      audio: this.sound.getSettings(),
      aiAlert: this.aiAlert ? { ...this.aiAlert } : null,
      asteroidAlert,
      enemiesRemaining: aliveCount,
      bountyBoard: this.bountyBoard,
      keyBindings: { ...this.keyBindings },
      cockpit: {
        cameraMode: this.cameraMode,
        gForceLateral: Number(this.gForceLateral.toFixed(2)),
        gForceSurge: Number(this.gForceSurge.toFixed(2)),
        bankAngleDeg: Number(THREE.MathUtils.radToDeg(this.cockpitRollRad).toFixed(1)),
        weaponHeat: Math.round(this.weaponHeat),
        velocityKps: Number((7.8 * speedBoost + Math.abs(this.playerVx) * 0.14).toFixed(1)),
        playerXNorm: Number(THREE.MathUtils.clamp(this.playerX / PLAYFIELD_HALF_WIDTH, -1, 1).toFixed(2)),
        nearestMeteorDist: radar.nearestMeteorDist,
        radarBlips: radar.blips,
        radarSweepDeg: Math.round(this.radarSweepDeg),
        firingFlash: Number(this.cockpitFiringFlash.toFixed(2)),
        damageAlert: Number(this.cockpitDamageAlert.toFixed(2)),
        survivalSeconds: Math.max(0, Math.round(this.runSurvivalSeconds)),
        lockedTarget: radar.lockedTarget,
      },
      wingmen: this.buildWingmanHudState(),
      missiles: this.buildMissileHudState(),
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.flushPendingProfileWrites();
    window.cancelAnimationFrame(this.frameHandle);
    window.clearTimeout(this.frameHandle);
    window.clearTimeout(this.syncPollHandle);
    this.resizeObserver.disconnect();
    this.unbindEvents();

    this.clearEnemies();
    this.clearProjectilesAndPowerUps();
    this.sound.dispose();
    this.playerRig.dispose();
    for (const w of this.wingmen) w.rig.dispose();
    for (const m of this.missiles) m.rig.dispose();
    this.cockpitRig.dispose();
    this.laserBeamRig.dispose();
    this.aiInterceptMarker.dispose();
    this.envRig.dispose();
    this.hullTextures.dispose();
    for (const g of this.sharedProjGeos) g.dispose();
    this.sharedProjWhiteMat.dispose();
    for (const p of this.projectiles) p.auraMat.dispose();
    this.shockwaveGeo.dispose();
    for (const s of this.shockwaves) s.material.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.renderer.dispose();
  }
}
