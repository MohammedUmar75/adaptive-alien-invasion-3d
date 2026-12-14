import type {
  DecalPatternId,
  EmblemId,
  PaintPresetId,
  ShipCustomization,
  ShipPalette,
  ShipSpec,
} from './types';

export interface EmblemCatalogEntry {
  id: EmblemId;
  name: string;
  code: string;
  description: string;
}

export interface DecalCatalogEntry {
  id: DecalPatternId;
  name: string;
  description: string;
}

export interface PaintPresetEntry {
  id: PaintPresetId;
  name: string;
  tag: string;
  primaryHex: string;
  armorHex: string;
  accentHex: string;
  palette: ShipPalette | null; // null = use ship's factory palette
}

export interface SwatchOption {
  id: string;
  label: string;
  hex: string;
}

export const EMBLEM_CATALOG: readonly EmblemCatalogEntry[] = [
  { id: 'none', name: 'Clean Hull', code: 'NONE', description: 'Factory unmarked dorsal fuselage' },
  { id: 'aegis_shield', name: 'Aegis Shield', code: 'AEG', description: 'Orbital Defense Directorate crest' },
  { id: 'falcon_wings', name: 'Falcon Wings', code: 'FLC', description: 'High-altitude interceptor wing insignia' },
  { id: 'nova_star', name: 'Solar Star', code: 'SOL', description: '8-point starfighter command emblem' },
  { id: 'apex_chevron', name: 'Apex Chevrons', code: 'APX', description: 'Triple strike-wing tactical chevrons' },
  { id: 'vanguard_skull', name: 'Iron Vanguard', code: 'VGD', description: 'Armored helm emblem of deep-space raiders' },
  { id: 'phoenix_crest', name: 'Phoenix Crest', code: 'PHX', description: 'Swept thermal wing emblem for ace pilots' },
  { id: 'orbital_compass', name: 'Orbital Compass', code: 'ORB', description: 'Precision telemetry crosshair insignia' },
];

export const DECAL_CATALOG: readonly DecalCatalogEntry[] = [
  { id: 'none', name: 'No Livery Stripes', description: 'Unbroken metallic aerospace hull finish' },
  { id: 'twin_stripes', name: 'Twin Racing Stripes', description: 'Twin centerline interceptor fuselage bands' },
  { id: 'stealth_chevron', name: 'Stealth V-Chevron', description: 'Forward swept tactical strike markings' },
  { id: 'wingtip_hazard', name: 'Wingtip Hazard', description: 'High-contrast diagonal wingtip caution bars' },
  { id: 'digital_splinter', name: 'Splinter Camo', description: 'Angular low-observable geometric hull facets' },
  { id: 'solar_flare', name: 'Afterburner Trim', description: 'Swept aerodynamic wing-root speed pinstripes' },
];

export const PAINT_PRESETS: readonly PaintPresetEntry[] = [
  {
    id: 'factory',
    name: 'Factory Livery',
    tag: 'OEM',
    primaryHex: '#94a3b8',
    armorHex: '#1e293b',
    accentHex: '#00e5ff',
    palette: null,
  },
  {
    id: 'titanium_white',
    name: 'Titanium Ghost',
    tag: 'ORBITAL',
    primaryHex: '#eef4fc',
    armorHex: '#1e2b42',
    accentHex: '#00e5ff',
    palette: {
      primary: 0xeef4fc,
      armor: 0x1e2b42,
      glow: 0x00e5ff,
      accent: 0x38bdf8,
      canopy: 0x0b1f38,
    },
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Sovereign',
    tag: 'STEALTH',
    primaryHex: '#1d2432',
    armorHex: '#0c1018',
    accentHex: '#f5b942',
    palette: {
      primary: 0x1d2432,
      armor: 0x0c1018,
      glow: 0xf5b942,
      accent: 0xfacc15,
      canopy: 0x1a1508,
    },
  },
  {
    id: 'cobalt_ace',
    name: 'Cobalt Interceptor',
    tag: 'NAVAL',
    primaryHex: '#2563eb',
    armorHex: '#0f1c3d',
    accentHex: '#38f2ff',
    palette: {
      primary: 0x2563eb,
      armor: 0x0f1c3d,
      glow: 0x38f2ff,
      accent: 0x93c5fd,
      canopy: 0x071936,
    },
  },
  {
    id: 'crimson_valkyrie',
    name: 'Crimson Valkyrie',
    tag: 'STRIKE',
    primaryHex: '#dc2626',
    armorHex: '#1f1118',
    accentHex: '#ff8a2b',
    palette: {
      primary: 0xdc2626,
      armor: 0x1f1118,
      glow: 0xff7b29,
      accent: 0xfbbf24,
      canopy: 0x26090e,
    },
  },
  {
    id: 'emerald_recon',
    name: 'Emerald Recon',
    tag: 'SPEC-OPS',
    primaryHex: '#0f9f74',
    armorHex: '#0b2220',
    accentHex: '#34d399',
    palette: {
      primary: 0x0f9f74,
      armor: 0x0b2220,
      glow: 0x34d399,
      accent: 0x6ee7b7,
      canopy: 0x06201c,
    },
  },
  {
    id: 'midnight_plasma',
    name: 'Midnight Plasma',
    tag: 'APEX',
    primaryHex: '#4f2d9c',
    armorHex: '#150d2b',
    accentHex: '#e879f9',
    palette: {
      primary: 0x4f2d9c,
      armor: 0x150d2b,
      glow: 0xd946ef,
      accent: 0xf0abfc,
      canopy: 0x1d0936,
    },
  },
  {
    id: 'burnished_bronze',
    name: 'Burnished Bronze',
    tag: 'VETERAN',
    primaryHex: '#b46936',
    armorHex: '#241712',
    accentHex: '#fde047',
    palette: {
      primary: 0xb46936,
      armor: 0x241712,
      glow: 0xff9f43,
      accent: 0xfde047,
      canopy: 0x1e140c,
    },
  },
];

export const DECAL_COLOR_SWATCHES: readonly SwatchOption[] = [
  { id: 'ice_white', label: 'Ice White', hex: '#f8fafc' },
  { id: 'solar_gold', label: 'Solar Gold', hex: '#facc15' },
  { id: 'ion_cyan', label: 'Ion Cyan', hex: '#00e5ff' },
  { id: 'signal_crimson', label: 'Crimson', hex: '#ef4444' },
  { id: 'afterburner', label: 'Amber', hex: '#ff7b29' },
  { id: 'plasma_violet', label: 'Plasma', hex: '#c084fc' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'graphite', label: 'Graphite', hex: '#1e293b' },
];

export const GLOW_COLOR_SWATCHES: readonly SwatchOption[] = [
  { id: 'factory', label: 'Auto', hex: 'factory' },
  { id: 'cyan', label: 'Ion Cyan', hex: '#00e5ff' },
  { id: 'amber', label: 'Solar Amber', hex: '#ff7b29' },
  { id: 'violet', label: 'Singularity', hex: '#c084fc' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'crimson', label: 'Crimson', hex: '#ff3b30' },
  { id: 'gold', label: 'Gold', hex: '#facc15' },
];

export const DEFAULT_SHIP_CUSTOMIZATION: ShipCustomization = {
  emblemId: 'none',
  decalPattern: 'none',
  paintPreset: 'factory',
  emblemColorHex: '#f8fafc',
  decalColorHex: '#00e5ff',
  glowColorHex: 'factory',
  callsign: '',
};

const VALID_EMBLEMS = new Set<EmblemId>(EMBLEM_CATALOG.map((e) => e.id));
const VALID_DECALS = new Set<DecalPatternId>(DECAL_CATALOG.map((d) => d.id));
const VALID_PAINTS = new Set<PaintPresetId>(PAINT_PRESETS.map((p) => p.id));
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function sanitizeCallsign(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, '')
    .trim()
    .slice(0, 10);
}

export function sanitizeShipCustomization(input?: Partial<ShipCustomization> | null): ShipCustomization {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_SHIP_CUSTOMIZATION };
  }
  const emblemId: EmblemId = VALID_EMBLEMS.has(input.emblemId as EmblemId)
    ? (input.emblemId as EmblemId)
    : 'none';
  const decalPattern: DecalPatternId = VALID_DECALS.has(input.decalPattern as DecalPatternId)
    ? (input.decalPattern as DecalPatternId)
    : 'none';
  const paintPreset: PaintPresetId = VALID_PAINTS.has(input.paintPreset as PaintPresetId)
    ? (input.paintPreset as PaintPresetId)
    : 'factory';
  const emblemColorHex =
    typeof input.emblemColorHex === 'string' && HEX_COLOR_RE.test(input.emblemColorHex)
      ? input.emblemColorHex.toLowerCase()
      : DEFAULT_SHIP_CUSTOMIZATION.emblemColorHex;
  const decalColorHex =
    typeof input.decalColorHex === 'string' && HEX_COLOR_RE.test(input.decalColorHex)
      ? input.decalColorHex.toLowerCase()
      : DEFAULT_SHIP_CUSTOMIZATION.decalColorHex;
  const glowColorHex =
    input.glowColorHex === 'factory'
      ? 'factory'
      : typeof input.glowColorHex === 'string' && HEX_COLOR_RE.test(input.glowColorHex)
        ? input.glowColorHex.toLowerCase()
        : 'factory';

  return {
    emblemId,
    decalPattern,
    paintPreset,
    emblemColorHex,
    decalColorHex,
    glowColorHex,
    callsign: sanitizeCallsign(input.callsign),
  };
}

export function isDefaultCustomization(custom?: ShipCustomization | null): boolean {
  if (!custom) return true;
  return (
    custom.emblemId === 'none' &&
    custom.decalPattern === 'none' &&
    custom.paintPreset === 'factory' &&
    custom.glowColorHex === 'factory' &&
    custom.callsign.length === 0
  );
}

export function hasActiveDecalArtwork(custom?: ShipCustomization | null): boolean {
  if (!custom) return false;
  return (
    custom.emblemId !== 'none' ||
    custom.decalPattern !== 'none' ||
    custom.callsign.trim().length > 0
  );
}

export function hexToInt(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

export function intToHex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

/**
 * Resolves effective 3D PBR palette + accent hex for a starfighter, merging factory colors
 * with any player-configured Paint Preset and Engine Glow override.
 */
export function resolveShipPalette(
  spec: ShipSpec,
  custom?: ShipCustomization | null,
): { palette: ShipPalette; accentHex: string } {
  const clean = custom ? sanitizeShipCustomization(custom) : null;
  const preset = clean ? PAINT_PRESETS.find((p) => p.id === clean.paintPreset) : null;
  const basePalette: ShipPalette = preset?.palette ? { ...preset.palette } : { ...spec.palette };
  let accentHex = preset?.palette ? preset.accentHex : spec.accentHex;

  if (clean && clean.glowColorHex !== 'factory' && HEX_COLOR_RE.test(clean.glowColorHex)) {
    const glowInt = hexToInt(clean.glowColorHex);
    basePalette.glow = glowInt;
    basePalette.accent = glowInt;
    accentHex = clean.glowColorHex;
  }

  return { palette: basePalette, accentHex };
}

/**
 * Draws a crisp vector squadron emblem centered at (cx, cy) with given radius onto a 2D canvas.
 */
export function drawEmblemOnCanvas(
  ctx: CanvasRenderingContext2D,
  emblemId: EmblemId,
  cx: number,
  cy: number,
  radius: number,
  colorHex: string,
  outlineHex = '#040814',
): void {
  if (emblemId === 'none') return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = outlineHex;
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.lineJoin = 'miter';

  const r = radius;

  switch (emblemId) {
    case 'aegis_shield': {
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.82, -r * 0.62);
      ctx.lineTo(r * 0.68, r * 0.28);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.68, r * 0.28);
      ctx.lineTo(-r * 0.82, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner split chevron cutout
      ctx.fillStyle = outlineHex;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.56);
      ctx.lineTo(r * 0.42, -r * 0.2);
      ctx.lineTo(0, r * 0.56);
      ctx.lineTo(-r * 0.42, -r * 0.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colorHex;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.34);
      ctx.lineTo(r * 0.22, -r * 0.14);
      ctx.lineTo(0, r * 0.28);
      ctx.lineTo(-r * 0.22, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'falcon_wings': {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.12, -r * 0.2);
        ctx.lineTo(side * r * 1.04, -r * 0.68);
        ctx.lineTo(side * r * 0.82, -r * 0.15);
        ctx.lineTo(side * r * 0.96, r * 0.02);
        ctx.lineTo(side * r * 0.58, r * 0.38);
        ctx.lineTo(side * r * 0.16, r * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Center fuselage dart
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.96);
      ctx.lineTo(r * 0.22, r * 0.12);
      ctx.lineTo(0, r * 0.86);
      ctx.lineTo(-r * 0.22, r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'nova_star': {
      const spikes = 8;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const rad = i % 2 === 0 ? (i % 4 === 0 ? r : r * 0.72) : r * 0.32;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = outlineHex;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'apex_chevron': {
      const offsets = [-r * 0.44, 0, r * 0.44];
      for (const oy of offsets) {
        ctx.beginPath();
        ctx.moveTo(0, oy - r * 0.46);
        ctx.lineTo(r * 0.88, oy + r * 0.08);
        ctx.lineTo(r * 0.88, oy + r * 0.34);
        ctx.lineTo(0, oy - r * 0.16);
        ctx.lineTo(-r * 0.88, oy + r * 0.34);
        ctx.lineTo(-r * 0.88, oy + r * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'vanguard_skull': {
      // Angular armored tactical visor-skull
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.94);
      ctx.lineTo(r * 0.72, -r * 0.56);
      ctx.lineTo(r * 0.76, r * 0.18);
      ctx.lineTo(r * 0.44, r * 0.54);
      ctx.lineTo(r * 0.34, r * 0.92);
      ctx.lineTo(-r * 0.34, r * 0.92);
      ctx.lineTo(-r * 0.44, r * 0.54);
      ctx.lineTo(-r * 0.76, r * 0.18);
      ctx.lineTo(-r * 0.72, -r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Visor eye sockets
      ctx.fillStyle = outlineHex;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.14, -r * 0.08);
        ctx.lineTo(s * r * 0.54, -r * 0.24);
        ctx.lineTo(s * r * 0.46, r * 0.16);
        ctx.lineTo(s * r * 0.16, r * 0.12);
        ctx.closePath();
        ctx.fill();
      }
      // Jaw vent bars
      for (let gx = -0.22; gx <= 0.22; gx += 0.14) {
        ctx.fillRect(gx * r - r * 0.03, r * 0.48, r * 0.06, r * 0.34);
      }
      break;
    }

    case 'phoenix_crest': {
      // Swept flame-wing crest
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.08, r * 0.62);
        ctx.lineTo(s * r * 0.98, -r * 0.72);
        ctx.lineTo(s * r * 0.88, -r * 0.12);
        ctx.lineTo(s * r * 0.68, -r * 0.22);
        ctx.lineTo(s * r * 0.74, r * 0.32);
        ctx.lineTo(s * r * 0.46, r * 0.18);
        ctx.lineTo(s * r * 0.36, r * 0.76);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Crown spire
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.98);
      ctx.lineTo(r * 0.24, -r * 0.18);
      ctx.lineTo(0, r * 0.92);
      ctx.lineTo(-r * 0.24, -r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'orbital_compass': {
      ctx.lineWidth = r * 0.14;
      ctx.strokeStyle = colorHex;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, Math.PI * 2);
      ctx.stroke();

      // 4 cardinal compass needles
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.16, -r * 0.22);
        ctx.lineTo(-r * 0.16, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = outlineHex;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Generates a high-resolution transparent 512x512 dorsal decal & livery canvas
 * mapped directly onto the 3D starfighter's top wing & fuselage surface.
 * UV layout: top of canvas (y=0) = nose (-Z), bottom (y=512) = aft engines (+Z),
 * left/right (x=0..512) = port to starboard wingtips.
 */
export function renderShipDecalCanvas(custom: ShipCustomization): HTMLCanvasElement {
  const clean = sanitizeShipCustomization(custom);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, 512, 512);

  // 1. Hull Livery Pattern
  ctx.save();
  ctx.fillStyle = clean.decalColorHex;
  ctx.strokeStyle = clean.decalColorHex;

  switch (clean.decalPattern) {
    case 'twin_stripes': {
      ctx.globalAlpha = 0.9;
      ctx.fillRect(218, 36, 22, 430);
      ctx.fillRect(272, 36, 22, 430);
      // Thin outer pinstripes
      ctx.globalAlpha = 0.65;
      ctx.fillRect(204, 62, 6, 384);
      ctx.fillRect(302, 62, 6, 384);
      break;
    }
    case 'stealth_chevron': {
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(256, 70);
      ctx.lineTo(476, 330);
      ctx.lineTo(444, 364);
      ctx.lineTo(256, 146);
      ctx.lineTo(68, 364);
      ctx.lineTo(36, 330);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(256, 178);
      ctx.lineTo(426, 376);
      ctx.lineTo(404, 396);
      ctx.lineTo(256, 224);
      ctx.lineTo(108, 396);
      ctx.lineTo(86, 376);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'wingtip_hazard': {
      ctx.globalAlpha = 0.9;
      // Diagonal high-vis caution stripes on port & starboard outer wings
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.beginPath();
        if (side === -1) {
          ctx.rect(24, 240, 118, 170);
        } else {
          ctx.rect(370, 240, 118, 170);
        }
        ctx.clip();
        for (let i = -240; i < 480; i += 34) {
          ctx.beginPath();
          ctx.moveTo(side === -1 ? 20 : 366, 240 + i);
          ctx.lineTo(side === -1 ? 148 : 494, 240 + i - 68);
          ctx.lineTo(side === -1 ? 148 : 494, 240 + i - 50);
          ctx.lineTo(side === -1 ? 20 : 366, 240 + i + 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      // Subtle nose trim stripe
      ctx.fillRect(246, 44, 20, 90);
      break;
    }
    case 'digital_splinter': {
      ctx.globalAlpha = 0.72;
      const polys: Array<Array<[number, number]>> = [
        [[110, 265], [190, 232], [208, 315], [134, 345]],
        [[402, 265], [322, 232], [304, 315], [378, 345]],
        [[58, 340], [148, 312], [170, 390], [82, 410]],
        [[454, 340], [364, 312], [342, 390], [430, 410]],
        [[212, 118], [256, 72], [300, 118], [274, 176], [238, 176]],
      ];
      for (const poly of polys) {
        ctx.beginPath();
        poly.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'solar_flare': {
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 10;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + side * 26, 86);
        ctx.quadraticCurveTo(256 + side * 124, 224, 256 + side * 224, 368);
        ctx.stroke();

        ctx.lineWidth = 5;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(256 + side * 44, 130);
        ctx.quadraticCurveTo(256 + side * 138, 254, 256 + side * 204, 392);
        ctx.stroke();
        ctx.lineWidth = 10;
        ctx.globalAlpha = 0.9;
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();

  // 2. Wing Squadron Emblems + Dorsal Center Crest
  if (clean.emblemId !== 'none') {
    // Primary central dorsal emblem aft of cockpit
    drawEmblemOnCanvas(ctx, clean.emblemId, 256, 332, 62, clean.emblemColorHex);
    // Flanking smaller wing insignias on port & starboard wings
    drawEmblemOnCanvas(ctx, clean.emblemId, 118, 342, 36, clean.emblemColorHex);
    drawEmblemOnCanvas(ctx, clean.emblemId, 394, 342, 36, clean.emblemColorHex);
  }

  // 3. Stenciled Wing Callsign / Tail Number
  if (clean.callsign.length > 0) {
    ctx.save();
    ctx.font = '900 19px "Orbitron", "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = 'rgba(4, 8, 20, 0.94)';
    ctx.fillStyle = clean.emblemColorHex;

    // Port wing stencil (centered cleanly on wing panel)
    ctx.save();
    ctx.translate(114, 294);
    ctx.rotate(-0.22);
    ctx.strokeText(clean.callsign, 0, 0);
    ctx.fillText(clean.callsign, 0, 0);
    ctx.restore();

    // Starboard wing stencil (centered cleanly on wing panel)
    ctx.save();
    ctx.translate(398, 294);
    ctx.rotate(0.22);
    ctx.strokeText(clean.callsign, 0, 0);
    ctx.fillText(clean.callsign, 0, 0);
    ctx.restore();
    ctx.restore();
  }

  return canvas;
}
