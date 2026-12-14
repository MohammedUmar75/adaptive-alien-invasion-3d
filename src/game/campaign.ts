import type { CampaignAct, CampaignLevelSpec } from './types';

export const CAMPAIGN_ACTS: CampaignAct[] = [
  {
    actNumber: 1,
    title: 'ACT I · FIRST CONTACT',
    sectorName: 'Low Earth Orbit — Defense Grid Alpha',
    yearStamp: '2150.03 // DAY 1–4',
    levelStart: 1,
    levelEnd: 5,
    accentHex: '#00e5ff',
    summary: 'An unknown alien fleet drops out of hyperspace above Earth. Their formations seem classic at first—until ALIEN CORE begins recording every pilot maneuver.',
    chroniclePrologue:
      'On March 14, 2150, seventy thousand orbital satellites went dark in a single heartbeat. Emerging from a violet tear above the Pacific rim, the first alien vanguard lined up in eerie, geometric ranks reminiscent of ancient arcade simulations. Earth Defense Command scrambled the Aegis squadron expecting mindless drones. Within ninety seconds of first contact, telemetry officers noticed something chilling: the invaders were not marching randomly—they were measuring our reflexes, logging our favorite flight lanes, and rewriting their own attack doctrine mid-battle.',
  },
  {
    actNumber: 2,
    title: 'ACT II · LUNAR BASTION',
    sectorName: 'Sea of Tranquility — Tycho Shipyards',
    yearStamp: '2150.04 // DAY 12–19',
    levelStart: 6,
    levelEnd: 10,
    accentHex: '#38bdf8',
    summary: 'Pushed back toward the Moon, Earth fleets defend the Tycho orbital dockyards while ALIEN CORE unleashes coordinated Hunter flanking traps.',
    chroniclePrologue:
      'Earth orbit held, but at staggering cost. Realizing humanity’s starfighters were forged in the low-gravity foundries of Tycho Crater, ALIEN CORE redirected its second armada straight at the Moon. Scout intercepts confirmed the enemy intelligence had preserved combat logs from Earth orbit: Hunter interceptors now anticipated pilot strafing habits before thrusters even fired, curving entire formations into lethal flank traps across the lunar horizon.',
  },
  {
    actNumber: 3,
    title: 'ACT III · MARTIAN FRONTIER',
    sectorName: 'Olympus Orbital Ring & Asteroid Belt',
    yearStamp: '2150.06 // DAY 38–52',
    levelStart: 11,
    levelEnd: 15,
    accentHex: '#ff8a2b',
    summary: 'Among the shattered iron belts of Mars, hyper-agile Dodger squadrons decode humanity’s weapon cadence and phase-shift around railgun volleys.',
    chroniclePrologue:
      'With Lunar Shipyards secured, Earth Command launched a counter-offensive toward the Martian refueling rings. The alien hive responded with an evolutionary leap: translucent violet Dodger interceptors wired directly into ALIEN CORE’s ballistics predictor. Every rapid-fire trigger pull fed the enemy network more timing data, allowing Dodgers to phase-slip sideways milliseconds before plasma impact while Commanders orchestrated sweeping crossfire nets.',
  },
  {
    actNumber: 4,
    title: 'ACT IV · JOVIAN STORM',
    sectorName: 'Europa Jump Relay — Jupiter Magnetosphere',
    yearStamp: '2150.08 // DAY 74–91',
    levelStart: 16,
    levelEnd: 20,
    accentHex: '#c084fc',
    summary: 'Deep inside Jupiter’s radiation belts, ALIEN CORE deploys synchronized Pincer Envelopments to crush Earth’s forward expedition.',
    chroniclePrologue:
      'Captured telemetry beacons pointed outward to Europa, where ALIEN CORE had hijacked humanity’s deep-space jump relay to summon endless reinforcements. Inside Jupiter’s violent magnetic storms, sensor interference crippled fleet communications—forcing lone ace pilots to rely on raw instinct. Here, ALIEN CORE debuted its deadliest formation doctrine: Twin Pincer Envelopments that sealed off both outer flanks while suppressing the center corridor.',
  },
  {
    actNumber: 5,
    title: 'ACT V · SATURN RIFT',
    sectorName: 'Titan Citadel — The Ring-Gate Singularity',
    yearStamp: '2150.10 // DAY 118–140',
    levelStart: 21,
    levelEnd: 25,
    accentHex: '#fbbf24',
    summary: 'Breaching Saturn’s icy rings, humanity confronts the alien invasion gate guarded by Predictive Sync Commanders and Apex Hunter Legions.',
    chroniclePrologue:
      'Through the Europa jump bridge lay Saturn—and the colossal obsidian Ring-Gate through which the armada poured. Beneath the golden haze of Titan, ALIEN CORE abandoned all restraint. Commander dreadnoughts began broadcasting live predicted coordinates across every Hunter and Dodger in real time, turning entire fleets into a single synchronized mind. Breaking through Titan Citadel meant surviving an adversary that knew your habits better than you did.',
  },
  {
    actNumber: 6,
    title: 'ACT VI · THE SINGULARITY CORE',
    sectorName: 'Deep Void — ALIEN CORE Dyson Nexus',
    yearStamp: '2150.12 // DAY 165–180',
    levelStart: 26,
    levelEnd: 30,
    accentHex: '#f472b6',
    summary: 'Beyond the Ring-Gate lies the living neural heart of ALIEN CORE. Survive five final gauntlets and shatter ALIEN CORE PRIME to save Earth forever.',
    chroniclePrologue:
      'One final warp jump carried Earth’s finest starfighter beyond the solar rim into a starless abyss lit only by a fractured Dyson sphere: the birthplace of ALIEN CORE. Every maneuver you ever flew, every lane you ever camped, every trigger rhythm from Earth to Saturn was etched into its crystalline memory banks. Five inner defense rings stand between humanity’s last ace and ALIEN CORE PRIME. Outthink the machine that learns—or watch Earth fall into eternal night.',
  },
];

interface LevelSeed {
  title: string;
  sectorCode: string;
  bossName: string;
  aiFocusTag: string;
  storyBriefing: string;
  storyDebriefing: string;
}

const LEVEL_SEEDS: LevelSeed[] = [
  // ACT I (Levels 1-5)
  {
    title: 'Silent Orbit',
    sectorCode: 'LEO-01',
    bossName: 'Vanguard Scout Lead',
    aiFocusTag: 'Baseline Observation',
    storyBriefing:
      '2150.03.14 — Orbital Defense Grid Alpha is under sudden assault. Unknown triangular silhouettes have locked into an eerie marching formation above the Pacific. Launch immediately, clear the vanguard waves, and watch closely: sensor logs show the invaders recording your flight trajectory.',
    storyDebriefing:
      'First wave neutralized. Post-battle diagnostics reveal an unsettling anomaly: the destroyed alien craft transmitted encrypted movement telemetry back into deep orbit milliseconds before detonation.',
  },
  {
    title: 'Telemetry Echo',
    sectorCode: 'LEO-02',
    bossName: 'Hunter Pack Alpha',
    aiFocusTag: 'Velocity Tracking',
    storyBriefing:
      'The second wave has dropped out of high thermosphere carrying heavy Hunter interceptors. Unlike standard drones, their forward amber optic scanners visibly swivel to track your lateral drift. Vary your horizontal rhythm so they cannot predict your intercept lane.',
    storyDebriefing:
      'Hunter pack shattered. Orbital analysts confirm the alien network—now codenamed ALIEN CORE—has begun constructing a live kinematic model of Earth starfighter thrusters.',
  },
  {
    title: 'Shattered Meridian',
    sectorCode: 'LEO-03',
    bossName: 'Twin Vanguard Commanders',
    aiFocusTag: 'Lane Flush Pressure',
    storyBriefing:
      'Two shielded Commander cruisers have entered equatorial airspace to coordinate a sustained orbital push. If you linger in one defensive corridor for more than a few seconds, ALIEN CORE will redirect converging fire directly onto your position.',
    storyDebriefing:
      'Twin Commanders destroyed over the Atlantic relay. Debris analysis confirms zero organic pilots aboard—every ship is a neural node of a distributed war intelligence.',
  },
  {
    title: 'Phase Signal',
    sectorCode: 'LEO-04',
    bossName: 'Dodger Swarm Zero',
    aiFocusTag: 'Cadence Evasion',
    storyBriefing:
      'Violet Dodger interceptors have joined the invasion grid. Armed with micro-phase thrusters, they listen to your firing cadence and sidestep incoming plasma bolts. Time your shots and trap them against the outer perimeter rails.',
    storyDebriefing:
      'Dodger formations cleared from upper atmosphere. Earth Defense Command warns that ALIEN CORE is adapting faster with each engagement—prepare for a capital threat.',
  },
  {
    title: 'Siege of Grid Alpha',
    sectorCode: 'LEO-05',
    bossName: 'ORBITAL HARBINGER',
    aiFocusTag: 'Act I Boss · Flank Lock',
    storyBriefing:
      'Red alert across every hemisphere. A colossal Commander Dreadnought—designated ORBITAL HARBINGER—has descended to break Earth’s planetary defense ring. Its wing escorts use your previous movement logs to herd you into its five-bolt plasma sweeps.',
    storyDebriefing:
      'ORBITAL HARBINGER obliterated! Earth’s skies breathe again, but long-range radar catches a massive alien fleet pivoting toward the Lunar Shipyards at Tycho Crater. Set course for the Moon.',
  },

  // ACT II (Levels 6-10)
  {
    title: 'Tranquility Perimeter',
    sectorCode: 'LUN-06',
    bossName: 'Lunar Picket Wing',
    aiFocusTag: 'Directional Flank Trap',
    storyBriefing:
      'Welcome to Lunar orbit. ALIEN CORE arrived hours ahead of our main fleet, deploying Hunter squadrons that immediately remember your preferred strafing direction. Expect formations to shift sharply ahead of your travel vector.',
    storyDebriefing:
      'Outer lunar perimeter reclaimed. Tycho dockyard engineers report power restored to the Tier II Starfighter bays—earned credits can now unlock stealth-class frames.',
  },
  {
    title: 'Crater Shadow',
    sectorCode: 'LUN-07',
    bossName: 'Tycho Hunter Phalanx',
    aiFocusTag: 'Acceleration Lead',
    storyBriefing:
      'Enemy Hunters are now using second-order acceleration lookahead, firing where you will be a full second later rather than where you are now. Sharp counter-strafes right after their lock ring flares orange will throw their targeting off.',
    storyDebriefing:
      'Hunter phalanx broken above Mare Imbrium. Salvaged neural cores show ALIEN CORE is sharing your flight profile across the entire Lunar theatre.',
  },
  {
    title: 'Foundry Defense',
    sectorCode: 'LUN-08',
    bossName: 'Siege Commanders',
    aiFocusTag: 'Anti-Camp Suppression',
    storyBriefing:
      'ALIEN CORE has launched a direct assault on Tycho Shipyard’s zero-G hull foundries. Commanders are locking onto stationary defense lanes and raining triple-spread volleys to force our ships out of cover.',
    storyDebriefing:
      'Foundries saved! Shipyard telemetry reports heavy titanium armor plating intact across all orbital launch rails.',
  },
  {
    title: 'Dark Side Ambush',
    sectorCode: 'LUN-09',
    bossName: 'Eclipse Interceptor Wing',
    aiFocusTag: 'Evasive Scatter',
    storyBriefing:
      'Moving around the lunar far side to cut off the enemy supply train, our interceptor walked straight into an ambushing Dodger-Hunter hybrid wing. High trigger spam will trigger immediate sinusoidal phase weaving.',
    storyDebriefing:
      'Ambush turned into a rout. Ahead in the lunar shadow hovers the mastermind coordinating the Tycho blockade.',
  },
  {
    title: 'Tycho Reckoning',
    sectorCode: 'LUN-10',
    bossName: 'VANGUARD ARBITER',
    aiFocusTag: 'Act II Boss · Adaptive Barrage',
    storyBriefing:
      'VANGUARD ARBITER—a heavily gilded alien Commander battleship—has anchored directly above Tycho Crater. It actively adjusts its barrage lead based on your accuracy and survival streak. Break its shields and free the Moon.',
    storyDebriefing:
      'VANGUARD ARBITER falls in a cascade of golden plasma! Decoded jump coordinates from its wreckage point straight to the Martian asteroid belt. Humanity goes on the offensive.',
  },

  // ACT III (Levels 11-15)
  {
    title: 'Red Horizon',
    sectorCode: 'MRS-11',
    bossName: 'Phobos Vanguard',
    aiFocusTag: 'Phase-Weave Doctrine',
    storyBriefing:
      'Entering high Martian orbit. Crimson dust storms below mirror the chaos in space: ALIEN CORE has entrenched Dodger swarms across the orbital elevator lanes. Watch for glowing violet wing flares signaling imminent evasive dashes.',
    storyDebriefing:
      'Martian orbital elevator secured. Colonial fleet crews deliver salvaged credits and warn of dense enemy formations deeper in the iron belt.',
  },
  {
    title: 'Iron Trench',
    sectorCode: 'MRS-12',
    bossName: 'Belt Raider Wing',
    aiFocusTag: 'Pincer Corridor',
    storyBriefing:
      'Narrow asteroid corridors leave little room for error. ALIEN CORE is splitting its Hunter squadrons into opposing wing jaws—a tactical Pincer Envelopment designed to squeeze you toward the center rail.',
    storyDebriefing:
      'Pincer jaws dismantled! Your adaptability forced ALIEN CORE to recalculate three times mid-battle.',
  },
  {
    title: 'Deimos Relay',
    sectorCode: 'MRS-13',
    bossName: 'Signal Commanders',
    aiFocusTag: 'Predictive Relay Sync',
    storyBriefing:
      'ALIEN CORE has converted the Deimos communications tower into a tactical relay. While Commanders remain alive on field, they broadcast your predicted lane coordinates to every Hunter in formation. Prioritize Commanders early.',
    storyDebriefing:
      'Deimos Relay silenced. Without Commander broadcasts, the remaining drones scattered into chaos.',
  },
  {
    title: 'Valles Crossfire',
    sectorCode: 'MRS-14',
    bossName: 'Apex Skirmishers',
    aiFocusTag: 'Dual-Axis Evasion',
    storyBriefing:
      'Above Valles Marineris, elite Dodger wings are pairing with lead-tracking Hunters to create overlapping hazard zones. Save your Overdrive Singularity for moments when the formation compresses low.',
    storyDebriefing:
      'Valles airspace cleared! One massive alien carrier remains anchored above Olympus Mons, projecting an artificial jammer across the inner planets.',
  },
  {
    title: 'Olympus Fracture',
    sectorCode: 'MRS-15',
    bossName: 'PHOBOS WEAVER',
    aiFocusTag: 'Act III Boss · Phase Dreadnought',
    storyBriefing:
      'PHOBOS WEAVER commands the entire Martian blockade. Flanked by hyper-evasive Dodgers and predictive Hunters, it switches attack cadence the moment its hull drops below fifty percent. Hold nothing back.',
    storyDebriefing:
      'PHOBOS WEAVER shattered above Olympus Mons! The Martian colonies erupt in celebration as deep-space telemetry unlocks the jump corridor to Jupiter’s Europa Relay.',
  },

  // ACT IV (Levels 16-20)
  {
    title: 'Magnetosphere Breach',
    sectorCode: 'JOV-16',
    bossName: 'Jovian Storm Guard',
    aiFocusTag: 'Twin Pincer Envelopment',
    storyBriefing:
      'Exiting warp inside Jupiter’s radiation belts. Violet lightning crackles across the void as ALIEN CORE deploys full Twin Pincer Envelopments—closing both wings inward to trap predictable horizontal sweeps.',
    storyDebriefing:
      'Outer radiation belt penetrated. Ship hull sensors held firm despite intense magnetic flux.',
  },
  {
    title: 'Ice Moon Corridor',
    sectorCode: 'JOV-17',
    bossName: 'Europa Hunter Swarm',
    aiFocusTag: 'High-Lead Interception',
    storyBriefing:
      'Skimming above Europa’s fractured ice plains, an ultra-aggressive Hunter pack has locked onto our engine heat signature. Notice the glowing holographic intercept marker sliding along your defense rail—that is where ALIEN CORE expects you next.',
    storyDebriefing:
      'Hunter swarm dismantled! By baiting the intercept marker and reversing last second, you broke their neural prediction loop.',
  },
  {
    title: 'Io Crucible',
    sectorCode: 'JOV-18',
    bossName: 'Volcanic Citadel',
    aiFocusTag: 'Sustained Suppression',
    storyBriefing:
      'Above volcanic Io, three Commander gunships rotate suppression zones across Left, Center, and Right lanes. Keep moving continuously—any dwell over three seconds triggers heavy convergent fire.',
    storyDebriefing:
      'Commander triad eliminated. The path to the Europa Jump Relay is almost open.',
  },
  {
    title: 'Storm Wall',
    sectorCode: 'JOV-19',
    bossName: 'Tempest Phalanx',
    aiFocusTag: 'Neural Diamond Sync',
    storyBriefing:
      'ALIEN CORE has assembled an armored Diamond Phalanx right in front of the Europa Jump Gate. Dodgers shield the outer rim while Commanders anchor the core. Crack the diamond tip to break their geometry.',
    storyDebriefing:
      'Storm Wall breached! The Europa Jump Relay towers ahead, guarded by Jupiter’s supreme alien overseer.',
  },
  {
    title: 'Europa Sovereign',
    sectorCode: 'JOV-20',
    bossName: 'EUROPA SOVEREIGN',
    aiFocusTag: 'Act IV Boss · Pincer Overlord',
    storyBriefing:
      'EUROPA SOVEREIGN—a fortress-class alien dreadnought wired directly into the jump relay—blocks our route to Saturn. It synchronizes every escort’s aim with your live flight habits. Shatter it to seize the relay.',
    storyDebriefing:
      'EUROPA SOVEREIGN destroyed! The jump bridge stabilizes in brilliant cyan light, locking onto the colossal alien Ring-Gate orbiting Saturn.',
  },

  // ACT V (Levels 21-25)
  {
    title: 'Cassini Threshold',
    sectorCode: 'SAT-21',
    bossName: 'Ring-Gate Sentinels',
    aiFocusTag: 'Apex Neural Sync',
    storyBriefing:
      'Welcome to Saturn’s golden rings. ALIEN CORE now treats you as an Apex-tier threat from the very first second of combat, scaling Hunter prediction and Dodger reaction speed to elite parameters.',
    storyDebriefing:
      'Cassini outer rings secured. Ice shards glitter across our canopy as Titan Citadel looms on the horizon.',
  },
  {
    title: 'Methane Veil',
    sectorCode: 'SAT-22',
    bossName: 'Titan Stalker Pack',
    aiFocusTag: 'Predictive Sync Wave',
    storyBriefing:
      'Descending through Titan’s upper golden haze, Commanders and Hunters are operating under full Predictive Sync—coordinating cross-lane volleys to eliminate safe pockets. Equip higher-tier starfighters or upgrade shields.',
    storyDebriefing:
      'Stalker pack broken! Your combat data is rewriting Earth Command’s entire tactical doctrine.',
  },
  {
    title: 'Ring-Gate Gauntlet',
    sectorCode: 'SAT-23',
    bossName: 'Obsidian Vanguard',
    aiFocusTag: 'Multi-Vector Flank',
    storyBriefing:
      'The alien Ring-Gate pulses with violet warp energy, pouring fresh formations into the trench. ALIEN CORE alternates between Evasive Scatter and Flank Trap mid-wave to keep you guessing.',
    storyDebriefing:
      'Gauntlet survived! Only two perimeter defense rings stand between us and the Ring-Gate interior.',
  },
  {
    title: 'Chronos Bastion',
    sectorCode: 'SAT-24',
    bossName: 'Temporal Guard',
    aiFocusTag: 'Overclocked Cadence',
    storyBriefing:
      'Elite alien interceptors forged with golden hull trim guard the Citadel gates. Their fire cadence accelerates whenever your hull sits at high integrity—stay sharp and trigger Overdrive to pierce stacked rows.',
    storyDebriefing:
      'Bastion walls cracked wide open. Ahead, the Ring-Gate guardian awakens.',
  },
  {
    title: 'Citadel of Titan',
    sectorCode: 'SAT-25',
    bossName: 'CHRONOS DREADNOUGHT',
    aiFocusTag: 'Act V Boss · Apex Commander',
    storyBriefing:
      'CHRONOS DREADNOUGHT commands the Saturn Ring-Gate. Backed by synchronized Hunters and phase-shifting Dodgers, it deploys relentless five-beam sweeps and predicted target barrages. Defeat it to enter the alien home void.',
    storyDebriefing:
      'CHRONOS DREADNOUGHT vaporized! The Saturn Ring-Gate opens before your nose—beyond lies the dark Dyson Nexus where ALIEN CORE was born.',
  },

  // ACT VI (Levels 26-30)
  {
    title: 'Beyond the Gate',
    sectorCode: 'VOID-26',
    bossName: 'Nexus Outer Guard',
    aiFocusTag: 'Full Memory Recall',
    storyBriefing:
      'You have crossed into the starless Dyson Void. ALIEN CORE greets you using every flight habit stored across your entire campaign—left/right lane balance, strafe tempo, and shot rhythm. Break your own habits to survive.',
    storyDebriefing:
      'Outer Dyson perimeter pierced. The artificial sunless core glows menacingly in the distance.',
  },
  {
    title: 'Neural Spire',
    sectorCode: 'VOID-27',
    bossName: 'Cortex Defenders',
    aiFocusTag: 'Hyper-Adaptive Pincer',
    storyBriefing:
      'Towering crystalline data spires feed real-time calculations to the defending armada. Hunters lock into rapid pincer jaws while Dodgers slip past conventional bursts. Precision and mobility are everything.',
    storyDebriefing:
      'First Neural Spire collapsed! ALIEN CORE’s outer processing relays flicker across the void.',
  },
  {
    title: 'Mirror Protocol',
    sectorCode: 'VOID-28',
    bossName: 'Shadow Fleet',
    aiFocusTag: 'Predictive Mirror Sync',
    storyBriefing:
      'ALIEN CORE has enacted Mirror Protocol: every lateral movement you make triggers an immediate formation counter-shift. Bait the enemy left, dash right, and unload Overdrive down the seam.',
    storyDebriefing:
      'Mirror Protocol shattered! Even an evolving machine cannot match human improvisation under fire.',
  },
  {
    title: 'Threshold of Omega',
    sectorCode: 'VOID-29',
    bossName: 'Praetorian Commanders',
    aiFocusTag: 'Apex Gauntlet',
    storyBriefing:
      'The final inner ring before the Singularity Core. Four waves of Praetorian Commanders, Apex Hunters, and Phase Dodgers stand in absolute lockstep. Clear the sanctum to expose ALIEN CORE PRIME.',
    storyDebriefing:
      'Sanctum breached. The Dyson shell parts before your starfighter—ALIEN CORE PRIME has risen for the final reckoning of 2150.',
  },
  {
    title: 'ALIEN CORE PRIME',
    sectorCode: 'CORE-30',
    bossName: 'ALIEN CORE PRIME · OMEGA',
    aiFocusTag: 'Final Boss · Singularity AI',
    storyBriefing:
      'FINAL MISSION — Earth’s fate hangs in the balance. ALIEN CORE PRIME combines every adaptive strategy learned across thirty battles—Flank Traps, Zone Convergence, Pincer Envelopment, and Apex Overclock. End the invasion once and for all.',
    storyDebriefing:
      'SINGULARITY SHATTERED! Across Saturn, Jupiter, Mars, the Moon, and Earth, every remaining alien node falls silent simultaneously. The year 2150 is saved—you are humanity’s legendary Apex Defender.',
  },
];

export const CAMPAIGN_LEVELS: CampaignLevelSpec[] = LEVEL_SEEDS.map((seed, idx) => {
  const levelNumber = idx + 1;
  const actNumber = Math.floor(idx / 5) + 1;
  const isActBoss = levelNumber % 5 === 0;
  const waveCount = isActBoss ? (levelNumber >= 15 ? 4 : 3) : levelNumber >= 11 ? 4 : 3;
  const difficultyBase = Number((1.08 + idx * 0.044).toFixed(2));
  // Tight, earned credit progression across the 30 levels
  const clearCreditBonus = Math.round(145 + idx * 58 + (isActBoss ? 260 + actNumber * 90 : 0));
  const clearXpReward = Math.round(160 + idx * 72 + (isActBoss ? 360 : 0));

  return {
    levelNumber,
    actNumber,
    sectorCode: seed.sectorCode,
    title: seed.title,
    waveCount,
    hasActBoss: isActBoss,
    bossName: seed.bossName,
    aiFocusTag: seed.aiFocusTag,
    difficultyBase,
    clearCreditBonus,
    clearXpReward,
    storyBriefing: seed.storyBriefing,
    storyDebriefing: seed.storyDebriefing,
  };
});

export function getCampaignLevel(levelNumber: number): CampaignLevelSpec {
  const clamped = Math.max(1, Math.min(CAMPAIGN_LEVELS.length, Math.round(levelNumber)));
  return CAMPAIGN_LEVELS[clamped - 1];
}

export function getCampaignAct(actNumber: number): CampaignAct {
  const clamped = Math.max(1, Math.min(CAMPAIGN_ACTS.length, Math.round(actNumber)));
  return CAMPAIGN_ACTS[clamped - 1];
}

const PILOT_RANK_TITLES = [
  'ORBITAL CADET',
  'SECTOR ENSIGN',
  'FLIGHT LIEUTENANT',
  'SQUADRON CAPTAIN',
  'WING COMMANDER',
  'STARLIGHT ACE',
  'SOLAR VANGUARD',
  'JOVIAN MARSHAL',
  'TITAN ADMIRAL',
  'OMEGA LEGEND',
];

export function getPilotLevelFromXp(xp: number): {
  pilotLevel: number;
  rankTitle: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safeXp;
  let needed = 200;

  while (level < 100 && remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(200 + (level - 1) * 95 + Math.pow(level - 1, 1.35) * 14);
  }

  const rankIdx = Math.min(PILOT_RANK_TITLES.length - 1, Math.floor((level - 1) / 10));
  return {
    pilotLevel: level,
    rankTitle: PILOT_RANK_TITLES[rankIdx],
    xpIntoLevel: remaining,
    xpForNextLevel: needed,
  };
}
