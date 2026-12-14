import type {
  ShipChassisType,
  ShipId,
  ShipPalette,
  ShipSpec,
  ShipWeaponStyle,
} from './types';

interface TierBlueprint {
  tier: number;
  className: string;
  chassis: ShipChassisType;
  weaponStyle: ShipWeaponStyle;
  artStyle: 'interceptor' | 'dreadnought';
  baseCostStart: number;
  baseCostStep: number;
  baseHp: number;
  speedBase: number;
  fireRateBase: number;
  damageBonus: number;
  startingShields: number;
  overdriveChargeMult: number;
  names: string[];
  roleTaglines: string[];
}

const TIER_BLUEPRINTS: TierBlueprint[] = [
  {
    tier: 1,
    className: 'Orbital Interceptor',
    chassis: 'interceptor',
    weaponStyle: 'twin',
    artStyle: 'interceptor',
    baseCostStart: 0,
    baseCostStep: 520,
    baseHp: 5,
    speedBase: 1.0,
    fireRateBase: 1.0,
    damageBonus: 0,
    startingShields: 0,
    overdriveChargeMult: 1.0,
    names: [
      'Starhawk Vanguard',
      'Cobalt Kestrel',
      'Iron Falcon',
      'Solaris Dart',
      'Silver Talon',
      'Crimson Sabre',
      'Polaris Lynx',
      'Orbital Hornet',
      'Apex Viper',
      'Meridian Strider',
    ],
    roleTaglines: [
      'Balanced twin-railgun orbital defense interceptor.',
      'Light atmospheric dart tuned for crisp lateral maneuvers.',
      'High-reliability colony picket fighter with reinforced nose cone.',
      'Agile sector patrol interceptor built for Hunter evasion.',
      'Rapid-scramble orbital lance with tuned twin capacitors.',
    ],
  },
  {
    tier: 2,
    className: 'Stealth Phantom',
    chassis: 'phantom',
    weaponStyle: 'angled_twin',
    artStyle: 'interceptor',
    baseCostStart: 5800,
    baseCostStep: 980,
    baseHp: 5,
    speedBase: 1.16,
    fireRateBase: 1.12,
    damageBonus: 0,
    startingShields: 1,
    overdriveChargeMult: 1.12,
    names: [
      'Obsidian Wraith',
      'Shadow Krait',
      'Void Specter',
      'Drift Mirage',
      'Silent Revenant',
      'Nightfall Raven',
      'Umbra Scythe',
      'Nebula Zephyr',
      'Lunar Eclipse',
      'Aether Phantom',
    ],
    roleTaglines: [
      'Forward-swept stealth striker with converging plasma lances.',
      'Low-signature scout engineered to confuse enemy tracking sensors.',
      'High-strafe covert interceptor with integrated barrier cell.',
      'Scythe-winged flank breaker designed to counter encirclement traps.',
      'Slipstream ghost frame built for erratic vector reversals.',
    ],
  },
  {
    tier: 3,
    className: 'Vanguard Cruiser',
    chassis: 'vanguard',
    weaponStyle: 'heavy_triple',
    artStyle: 'dreadnought',
    baseCostStart: 16800,
    baseCostStep: 2150,
    baseHp: 7,
    speedBase: 0.98,
    fireRateBase: 1.02,
    damageBonus: 1,
    startingShields: 1,
    overdriveChargeMult: 1.15,
    names: [
      'Helios Bastion',
      'Tycho Ironclad',
      'Aegis Bulwark',
      'Vanguard Centurion',
      'Orion Fortress',
      'Valiant Citadel',
      'Sentinel Paladin',
      'Starborn Crusader',
      'Ares Guardian',
      'Solstice Hammer',
    ],
    roleTaglines: [
      'Twin-pontoon armored cruiser mounting heavy triple plasma tubes.',
      'Lunar bastion gunship built to absorb sustained barrage fire.',
      'Frontline formation breaker with reinforced forward prow armor.',
      'Heavy orbital defender carrying twin capacitor shield banks.',
      'Siege-class catamaran forged in Tycho Orbital Dockyards.',
    ],
  },
  {
    tier: 4,
    className: 'Railgun Lancer',
    chassis: 'lancer',
    weaponStyle: 'angled_twin',
    artStyle: 'interceptor',
    baseCostStart: 39500,
    baseCostStep: 4400,
    baseHp: 6,
    speedBase: 1.18,
    fireRateBase: 1.18,
    damageBonus: 1,
    startingShields: 1,
    overdriveChargeMult: 1.22,
    names: [
      'Hyperion Halberd',
      'Crimson Javelin',
      'Artemis Longbow',
      'Valkyr Spearhead',
      'Neptune Trident',
      'Martian Rapier',
      'Astral Glaive',
      'Viper Stiletto',
      'Tharsis Ballista',
      'Zenith Pike',
    ],
    roleTaglines: [
      'Needle-nosed magnetic accelerator built to snipe evasive wings.',
      'Extended twin-coil sniper frame delivering ultra-fast plasma slugs.',
      'Martian frontier interceptor engineered for pinpoint precision.',
      'High-velocity rail platform with minimal recoil stabilization.',
      'Armor-piercing skirmisher calibrated against heavy Commander hulls.',
    ],
  },
  {
    tier: 5,
    className: 'Deep-Space Corsair',
    chassis: 'corsair',
    weaponStyle: 'plasma_fan',
    artStyle: 'dreadnought',
    baseCostStart: 84000,
    baseCostStep: 7200,
    baseHp: 7,
    speedBase: 1.14,
    fireRateBase: 1.16,
    damageBonus: 1,
    startingShields: 2,
    overdriveChargeMult: 1.26,
    names: [
      'Ceres Corsair',
      'Blackstar Marauder',
      'Belt Privateer',
      'Drift Raider',
      'Solar Tempest',
      'Ion Hurricane',
      'Vortex Cyclone',
      'Rimworld Typhoon',
      'Void Maelstrom',
      'Rogue Cutlass',
    ],
    roleTaglines: [
      'Wide-wing belt raider spraying sweeping five-arc plasma fans.',
      'Asteroid trench fighter built for brutal close-range skirmishes.',
      'Outlaw frontier gunship upgraded with military fusion coils.',
      'Multi-barrel crowd sweeper lethal against wide formations.',
      'Triple-thruster assault ship with overclocked lateral boosters.',
    ],
  },
  {
    tier: 6,
    className: 'Aegis Sentinel',
    chassis: 'sentinel',
    weaponStyle: 'heavy_triple',
    artStyle: 'dreadnought',
    baseCostStart: 158000,
    baseCostStep: 12200,
    baseHp: 8,
    speedBase: 1.06,
    fireRateBase: 1.18,
    damageBonus: 2,
    startingShields: 2,
    overdriveChargeMult: 1.3,
    names: [
      'Jovian Warden',
      'Europa Sentinel',
      'Titan Arbiter',
      'Astral Templar',
      'Caelum Justicar',
      'Sovereign Archon',
      'Imperium Monarch',
      'Starlight Legion',
      'Pendragon Excalibur',
      'Ganymede Aegis',
    ],
    roleTaglines: [
      'Heavy Jovian shield-bearer with multi-layer reactive plating.',
      'Command escort warship capable of enduring Apex Overclock fire.',
      'Reinforced orbital frigate with synchronized triple rail batteries.',
      'High-endurance defensive frame forged for Europa Relay sieges.',
      'Armored flagship interceptor with hardened Overdrive conduits.',
    ],
  },
  {
    tier: 7,
    className: 'Valkyrie Quad-Wing',
    chassis: 'valkyrie',
    weaponStyle: 'quad_rail',
    artStyle: 'interceptor',
    baseCostStart: 280000,
    baseCostStep: 21000,
    baseHp: 7,
    speedBase: 1.24,
    fireRateBase: 1.26,
    damageBonus: 2,
    startingShields: 2,
    overdriveChargeMult: 1.38,
    names: [
      'Celestial Valkyrie',
      'Radiant Seraph',
      'Solar Phoenix',
      'Stormwing Griffin',
      'Starlight Pegasus',
      'Borealis Aurora',
      'Cassini Celestia',
      'Equinox Solstice',
      'Horizon Zenith',
      'Vanguard Astral',
    ],
    roleTaglines: [
      'Experimental X-wing quad-rail ace fighter with rapid Overdrive synthesis.',
      'Four-wing synchronized interceptor dominating wide attack corridors.',
      'High-agility shock fighter built to outpace adaptive Hunter squads.',
      'Luminous reactor-ring striker delivering relentless four-bolt salvos.',
      'Elite Saturn Rift squadron frame prized by veteran wing leaders.',
    ],
  },
  {
    tier: 8,
    className: 'Quantum Wraith',
    chassis: 'wraith',
    weaponStyle: 'plasma_fan',
    artStyle: 'interceptor',
    baseCostStart: 485000,
    baseCostStep: 36000,
    baseHp: 8,
    speedBase: 1.3,
    fireRateBase: 1.3,
    damageBonus: 2,
    startingShields: 3,
    overdriveChargeMult: 1.44,
    names: [
      'Quantum Ghost',
      'Chronos Rift',
      'Singularity Paradox',
      'Null Vector',
      'Tachyon Blade',
      'Neutron Lancer',
      'Deepfield Quasar',
      'Magnetar Pulsar',
      'Eventide Entropy',
      'Zero Horizon',
    ],
    roleTaglines: [
      'Phase-shifted reverse-engineered alien alloy striker with five-bolt arc.',
      'Tachyon thruster frame that breaks predictive trajectory locks.',
      'Ring-stabilized void hunter harvesting dark-energy Overdrive charges.',
      'Hypersonic evasion ship constructed from salvaged Commander cores.',
      'Zero-inertia experimental craft with triple regenerating shields.',
    ],
  },
  {
    tier: 9,
    className: 'Eclipse Titan',
    chassis: 'titan',
    weaponStyle: 'quad_rail',
    artStyle: 'dreadnought',
    baseCostStart: 850000,
    baseCostStep: 62000,
    baseHp: 9,
    speedBase: 1.18,
    fireRateBase: 1.34,
    damageBonus: 3,
    startingShields: 3,
    overdriveChargeMult: 1.5,
    names: [
      'Eclipse Titan',
      'Iron Colossus',
      'Abyssal Leviathan',
      'Starbreaker Behemoth',
      'Dread Juggernaut',
      'Helios Hyperion',
      'Prime Atlas',
      'Sovereign Kronos',
      'Aegis Olympus',
      'Obsidian Nemesis',
    ],
    roleTaglines: [
      'Colossal siege interceptor carrying quad heavy fusion accelerators.',
      'Triple-hull dreadnought killer engineered to crack Dyson Citadels.',
      'Over-armored strike cruiser bristling with orbital defense rails.',
      'Heavy-caliber warship that shatters Commander shields on impact.',
      'Deep-void assault flagship with quad-reactor Overdrive capacitors.',
    ],
  },
  {
    tier: 10,
    className: 'Omega Apex Prime',
    chassis: 'omega',
    weaponStyle: 'hyper_lance',
    artStyle: 'dreadnought',
    baseCostStart: 1480000,
    baseCostStep: 145000,
    baseHp: 10,
    speedBase: 1.34,
    fireRateBase: 1.42,
    damageBonus: 4,
    startingShields: 4,
    overdriveChargeMult: 1.65,
    names: [
      'Omega Sovereign',
      'Apex Archangel',
      'Genesis Starlance',
      'Aeterna Infinitum',
      'Eclipse Seraphim',
      'Celestial Starforge',
      'Astral Hypernova',
      'Abyss Voidwalker',
      'Radiant Ascendant',
      'Sovereign Eternity Prime',
    ],
    roleTaglines: [
      'Mythic Dyson-era prototype firing hyper-lance piercing rail salvos.',
      'Ultimate planetary defense pinnacle forged to break the siege forever.',
      'Tri-ring gravitational starfighter with maximum hull, shields, and speed.',
      'Sovereign apex prototype commanding unmatched four-lane plasma annihilation.',
      'The final masterpiece of Earth Orbital Command — unmatched in the galaxy.',
    ],
  },
];

// Grounded, aerospace-grade realistic hull palettes (toned down brightness so hulls read like painted titanium/composite)
const PALETTE_SWATCHES: Array<{ accentHex: string; palette: ShipPalette; hueShiftDeg: number }> = [
  // 0: Weathered Orbital Ceramic & Ion Cyan
  { accentHex: '#00e5ff', hueShiftDeg: 0, palette: { primary: 0xb8c6d8, armor: 0x16243a, glow: 0x00e5ff, accent: 0x38bdf8, canopy: 0x08213d } },
  // 1: Deep Naval Cobalt & Glacier Ion
  { accentHex: '#38f2ff', hueShiftDeg: 20, palette: { primary: 0x1f4ca8, armor: 0x0c1730, glow: 0x38f2ff, accent: 0x60a5fa, canopy: 0x061633 } },
  // 2: Crimson Strike Red & Solar Amber
  { accentHex: '#ff5e2b', hueShiftDeg: 155, palette: { primary: 0xb02334, armor: 0x1e1017, glow: 0xff5e2b, accent: 0xf59e0b, canopy: 0x2b0b12 } },
  // 3: Spec-Ops Viridian & Emerald Plasma
  { accentHex: '#10b981', hueShiftDeg: 295, palette: { primary: 0x137a5d, armor: 0x0a1c1e, glow: 0x10b981, accent: 0x34d399, canopy: 0x061f1a } },
  // 4: Stealth Carbon Slate & Burnished Gold
  { accentHex: '#f5b942', hueShiftDeg: 195, palette: { primary: 0x232d3d, armor: 0x0b1018, glow: 0xf5b942, accent: 0xfbbf24, canopy: 0x241908 } },
  // 5: Imperial Violet & Hyper-Magenta
  { accentHex: '#d946ef', hueShiftDeg: 68, palette: { primary: 0x522a99, armor: 0x150c28, glow: 0xd946ef, accent: 0xe879f9, canopy: 0x1e0936 } },
  // 6: Brushed Brass Gold & Charcoal Armor
  { accentHex: '#fbbf24', hueShiftDeg: 215, palette: { primary: 0xb38a3b, armor: 0x1c1713, glow: 0xf59e0b, accent: 0xfcd34d, canopy: 0x261808 } },
  // 7: Brushed Titanium Grey & Electric Blue
  { accentHex: '#3b82f6', hueShiftDeg: 325, palette: { primary: 0x92a4ba, armor: 0x182336, glow: 0x3b82f6, accent: 0x60a5fa, canopy: 0x0a1a38 } },
  // 8: Anodized Garnet Rose & Plasma Coral
  { accentHex: '#f43f5e', hueShiftDeg: 135, palette: { primary: 0xb83552, armor: 0x21101d, glow: 0xf43f5e, accent: 0xfb7185, canopy: 0x2b0c1c } },
  // 9: Tactical Gunmetal & Arctic Teal
  { accentHex: '#22d3ee', hueShiftDeg: 95, palette: { primary: 0x33465e, armor: 0x0d1521, glow: 0x22d3ee, accent: 0x38bdf8, canopy: 0x072030 } },
  // 10: Oxide Copper & Deep Seafoam
  { accentHex: '#14b8a6', hueShiftDeg: 175, palette: { primary: 0x9c522c, armor: 0x1a1517, glow: 0x14b8a6, accent: 0x2dd4bf, canopy: 0x0b2121 } },
  // 11: Sandblasted Ivory & Ruby Ace
  { accentHex: '#ef4444', hueShiftDeg: 345, palette: { primary: 0xbeb7ae, armor: 0x211b22, glow: 0xef4444, accent: 0xf87171, canopy: 0x240c14 } },
];

function buildShipCatalog(): ShipSpec[] {
  const catalog: ShipSpec[] = [];
  let index = 1;

  for (let t = 0; t < TIER_BLUEPRINTS.length; t++) {
    const bp = TIER_BLUEPRINTS[t];
    for (let s = 0; s < 10; s++) {
      const id = index === 1 ? 'aegis_01' : `ship_${String(index).padStart(3, '0')}`;
      const name = bp.names[s];

      const swatch = PALETTE_SWATCHES[(s + t * 5) % PALETTE_SWATCHES.length];
      const subProgress = s / 9; // 0..1 within tier
      const cost =
        index === 1
          ? 0
          : index === 100
            ? 2800000
            : Math.round((bp.baseCostStart + (t === 0 ? s + 1 : s) * bp.baseCostStep) / 50) * 50;

      const baseHp = bp.baseHp + (s >= 6 ? 1 : 0);
      const speedMult = Number((bp.speedBase + subProgress * 0.09).toFixed(2));
      const fireRateMult = Number((bp.fireRateBase + subProgress * 0.08).toFixed(2));
      const damageBonus = bp.damageBonus + (s === 9 && t >= 2 ? 1 : 0);
      const startingShields = Math.min(4, bp.startingShields + (s >= 8 && t >= 1 ? 1 : 0));
      const overdriveChargeMult = Number((bp.overdriveChargeMult + subProgress * 0.08).toFixed(2));
      const tagline = bp.roleTaglines[s % bp.roleTaglines.length];

      catalog.push({
        id,
        index,
        name,
        tier: bp.tier,
        className: bp.className,
        chassis: bp.chassis,
        tagline,
        cost,
        baseHp,
        speedMult,
        fireRateMult,
        damageBonus,
        startingShields,
        overdriveChargeMult,
        weaponStyle: bp.weaponStyle,
        accentHex: swatch.accentHex,
        palette: swatch.palette,
        artStyle: bp.artStyle,
        hueShiftDeg: swatch.hueShiftDeg,
      });

      index += 1;
    }
  }

  return catalog;
}

export const SHIP_CATALOG: ShipSpec[] = buildShipCatalog();

const SHIP_MAP = new Map<ShipId, ShipSpec>(SHIP_CATALOG.map((s) => [s.id, s]));

export const STARTER_SHIP_ID: ShipId = SHIP_CATALOG[0].id;

export function isValidShipId(val: unknown): val is ShipId {
  return typeof val === 'string' && SHIP_MAP.has(val);
}

export function getShipSpec(shipId: ShipId): ShipSpec {
  return SHIP_MAP.get(shipId) ?? SHIP_CATALOG[0];
}
