import React, { useEffect, useRef } from 'react';
import {
  DECAL_CATALOG,
  DECAL_COLOR_SWATCHES,
  DEFAULT_SHIP_CUSTOMIZATION,
  drawEmblemOnCanvas,
  EMBLEM_CATALOG,
  GLOW_COLOR_SWATCHES,
  intToHex,
  isDefaultCustomization,
  PAINT_PRESETS,
  renderShipDecalCanvas,
  resolveShipPalette,
  sanitizeCallsign,
  sanitizeShipCustomization,
} from '../game/customization';
import { getShipSpec } from '../game/ships';
import type { EmblemId, ShipCustomization, ShipId } from '../game/types';

interface EmblemThumbProps {
  emblemId: EmblemId;
  colorHex: string;
}

const EmblemThumb: React.FC<EmblemThumbProps> = ({ emblemId, colorHex }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (emblemId === 'none') {
      ctx.strokeStyle = '#33537d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(24, 24, 14, 0, Math.PI * 2);
      ctx.moveTo(14, 34);
      ctx.lineTo(34, 14);
      ctx.stroke();
      return;
    }

    drawEmblemOnCanvas(ctx, emblemId, 24, 24, 17, colorHex, '#050b18');
  }, [emblemId, colorHex]);

  return <canvas ref={canvasRef} width={48} height={48} className="w-9 h-9 shrink-0" />;
};

interface ShipCustomizationStudioProps {
  ownedShips: ShipId[];
  selectedShip: ShipId;
  activeShipId: ShipId;
  onSelectStudioShip: (shipId: ShipId) => void;
  onEquipShip: (shipId: ShipId) => void;
  shipCustomizations: Record<ShipId, ShipCustomization>;
  onUpdateCustomization: (shipId: ShipId, custom: ShipCustomization) => void;
  onResetCustomization: (shipId: ShipId) => void;
}

export const ShipCustomizationStudio: React.FC<ShipCustomizationStudioProps> = ({
  ownedShips,
  selectedShip,
  activeShipId,
  onSelectStudioShip,
  onEquipShip,
  shipCustomizations,
  onUpdateCustomization,
  onResetCustomization,
}) => {
  const targetShipId = ownedShips.includes(activeShipId) ? activeShipId : selectedShip;
  const spec = getShipSpec(targetShipId);
  const current = sanitizeShipCustomization(
    shipCustomizations[targetShipId] ?? DEFAULT_SHIP_CUSTOMIZATION,
  );
  const { palette, accentHex } = resolveShipPalette(spec, current);
  const isFactory = isDefaultCustomization(current);
  const isEquipped = targetShipId === selectedShip;

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle orbital engineering blueprint grid
    ctx.fillStyle = '#040915';
    ctx.fillRect(0, 0, w, h);

    const radialBg = ctx.createRadialGradient(w / 2, h / 2, 18, w / 2, h / 2, w * 0.56);
    radialBg.addColorStop(0, `${accentHex}22`);
    radialBg.addColorStop(1, 'rgba(4,9,21,0)');
    ctx.fillStyle = radialBg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(30, 58, 102, 0.34)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Precision crosshair axis lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(w / 2, 12);
    ctx.lineTo(w / 2, h - 12);
    ctx.moveTo(12, h / 2);
    ctx.lineTo(w - 12, h / 2);
    ctx.stroke();

    const primaryHex = intToHex(palette.primary);
    const armorHex = intToHex(palette.armor);
    const glowHex = intToHex(palette.glow);
    const canopyHex = intToHex(palette.canopy);

    // Scale coordinates from 512x512 decal space into 320x320 blueprint
    const sx = w / 512;
    const sy = h / 512;

    ctx.save();
    ctx.scale(sx, sy);

    // Thruster exhaust cones behind engines
    for (const ex of [214, 298]) {
      const exhaustGrad = ctx.createLinearGradient(ex, 412, ex, 494);
      exhaustGrad.addColorStop(0, '#ffffff');
      exhaustGrad.addColorStop(0.28, glowHex);
      exhaustGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = exhaustGrad;
      ctx.beginPath();
      ctx.moveTo(ex - 16, 412);
      ctx.lineTo(ex + 16, 412);
      ctx.lineTo(ex, 496);
      ctx.closePath();
      ctx.fill();
    }

    // Swept delta wings (dark armor composite)
    ctx.fillStyle = armorHex;
    ctx.strokeStyle = '#6487b3';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(256, 168);
    ctx.lineTo(356, 232);
    ctx.lineTo(476, 366);
    ctx.lineTo(444, 416);
    ctx.lineTo(318, 358);
    ctx.lineTo(194, 358);
    ctx.lineTo(68, 416);
    ctx.lineTo(36, 366);
    ctx.lineTo(156, 232);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing-mounted twin railgun pods
    ctx.fillStyle = '#9bb2cc';
    ctx.fillRect(120, 198, 16, 128);
    ctx.fillRect(376, 198, 16, 128);
    ctx.fillStyle = glowHex;
    ctx.fillRect(122, 182, 12, 22);
    ctx.fillRect(378, 182, 12, 22);

    // Sculpted center fuselage (metallic primary hull)
    const hullGrad = ctx.createLinearGradient(184, 40, 328, 430);
    hullGrad.addColorStop(0, primaryHex);
    hullGrad.addColorStop(0.5, primaryHex);
    hullGrad.addColorStop(1, armorHex);
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = 'rgba(226, 244, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(256, 28);
    ctx.lineTo(294, 146);
    ctx.lineTo(324, 236);
    ctx.lineTo(336, 386);
    ctx.lineTo(296, 424);
    ctx.lineTo(216, 424);
    ctx.lineTo(176, 386);
    ctx.lineTo(188, 236);
    ctx.lineTo(218, 146);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward stealth canards
    ctx.fillStyle = '#a8bdd6';
    ctx.beginPath();
    ctx.moveTo(198, 152);
    ctx.lineTo(148, 186);
    ctx.lineTo(160, 204);
    ctx.lineTo(206, 184);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(314, 152);
    ctx.lineTo(364, 186);
    ctx.lineTo(352, 204);
    ctx.lineTo(306, 184);
    ctx.closePath();
    ctx.fill();

    // Composite the exact procedural 512x512 decal canvas clipped to the starfighter silhouette
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(256, 28);
    ctx.lineTo(294, 146);
    ctx.lineTo(356, 232);
    ctx.lineTo(476, 366);
    ctx.lineTo(444, 416);
    ctx.lineTo(336, 386);
    ctx.lineTo(296, 424);
    ctx.lineTo(216, 424);
    ctx.lineTo(176, 386);
    ctx.lineTo(68, 416);
    ctx.lineTo(36, 366);
    ctx.lineTo(156, 232);
    ctx.lineTo(218, 146);
    ctx.closePath();
    ctx.clip();

    const decalLayer = renderShipDecalCanvas(current);
    ctx.drawImage(decalLayer, 0, 0);
    ctx.restore();

    // Armored glass cockpit canopy (drawn over decals so canopy always stays crystal clear)
    const canopyGrad = ctx.createLinearGradient(232, 165, 280, 275);
    canopyGrad.addColorStop(0, glowHex);
    canopyGrad.addColorStop(0.42, canopyHex);
    canopyGrad.addColorStop(1, '#040a14');
    ctx.fillStyle = canopyGrad;
    ctx.strokeStyle = glowHex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(256, 156);
    ctx.quadraticCurveTo(286, 198, 276, 266);
    ctx.lineTo(256, 278);
    ctx.lineTo(236, 266);
    ctx.quadraticCurveTo(226, 198, 256, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Port & Starboard navigation strobes
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(52, 386, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(460, 386, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }, [current, palette, accentHex]);

  const applyPatch = (patch: Partial<ShipCustomization>) => {
    onUpdateCustomization(targetShipId, sanitizeShipCustomization({ ...current, ...patch }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-4">
      {/* Left Column: Owned Ship Selector & Live Top-Down Blueprint Preview */}
      <div className="flex flex-col gap-3">
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between text-[10px] font-mono-hud uppercase tracking-widest text-[#8ab4de] mb-2">
            <span>UNLOCKED STARFIGHTER</span>
            <span className="text-[#7dd3fc]">{ownedShips.length} OWNED</span>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
            {ownedShips.map((sid) => {
              const s = getShipSpec(sid);
              const active = sid === targetShipId;
              const hasCustom = Boolean(shipCustomizations[sid]);
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => onSelectStudioShip(sid)}
                  className={`rounded-md cursor-pointer px-2.5 py-1 text-[10px] font-mono-hud font-bold transition-colors ${
                    active
                      ? 'bg-[#38bdf8] text-[#040915]'
                      : 'glass-card text-[#b4d2f0] hover:text-[#ffffff]'
                  }`}
                >
                  #{String(s.index).padStart(3, '0')} {s.name.split(' ')[0]}
                  {hasCustom ? ' *' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Dorsal Hull Blueprint Preview */}
        <div className="glass-card rounded-xl p-3 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <div className="min-w-0">
              <div className="font-display text-sm font-extrabold text-[#eef7ff] truncate">
                {spec.name}
              </div>
              <div className="text-[10px] font-mono-hud uppercase text-[#8ab4de]">
                {spec.className} · TIER {spec.tier}
              </div>
            </div>
            <span className="shrink-0 rounded-md font-mono-hud text-[9px] font-bold px-2 py-0.5 border border-[#34d399]/50 bg-emerald-500/15 text-[#6ee7b7]">
              LIVE 3D SYNC
            </span>
          </div>

          <div className="relative w-full max-w-[300px] aspect-square rounded-lg overflow-hidden border border-sky-300/20 bg-[#040915]">
            <canvas
              ref={previewCanvasRef}
              width={320}
              height={320}
              aria-label={`Live livery preview for ${spec.name}`}
              className="w-full h-full block"
            />
            <div className="absolute bottom-1.5 left-2 right-2 flex items-center justify-between text-[9px] font-mono-hud text-[#8ab4de] pointer-events-none">
              <span>DORSAL TOP VIEW</span>
              <span className="text-[#eef7ff] font-bold">
                {current.callsign ? `CALLSIGN: ${current.callsign}` : 'NO CALLSIGN'}
              </span>
            </div>
          </div>

          <div className="w-full mt-3 grid grid-cols-2 gap-2">
            {!isEquipped ? (
              <button
                type="button"
                onClick={() => onEquipShip(targetShipId)}
                className="rounded-lg cursor-pointer bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#040915] font-mono-hud text-[11px] font-bold py-2 transition-colors"
              >
                EQUIP IN HANGAR
              </button>
            ) : (
              <div className="rounded-lg bg-[#38bdf8]/15 border border-[#38bdf8]/50 text-[#7dd3fc] font-mono-hud text-[11px] font-bold py-2 text-center">
                ACTIVE IN 3D SPACE
              </div>
            )}

            <button
              type="button"
              disabled={isFactory}
              onClick={() => onResetCustomization(targetShipId)}
              className="glass-card rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-white/10 text-[#cde3fa] font-mono-hud text-[11px] font-bold py-2 transition-colors"
            >
              RESET FACTORY
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Paint, Emblem, Decal Pattern, Color Swatches & Callsign Studio */}
      <div className="flex flex-col gap-3">
        {/* 1. Metallic Hull Paint Livery */}
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#eef7ff]">
              1. METALLIC HULL LIVERY
            </span>
            <span className="text-[10px] font-mono-hud text-[#8ab4de]">
              PBR CLEARCOAT FINISH
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PAINT_PRESETS.map((preset) => {
              const active = current.paintPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPatch({ paintPreset: preset.id })}
                  className={`rounded-lg cursor-pointer text-left p-2 border transition-colors ${
                    active
                      ? 'bg-[#10305a]/75 border-[#38bdf8]'
                      : 'bg-white/[0.04] hover:bg-white/10 border-sky-300/15'
                  }`}
                >
                  <div className="flex items-center gap-1 mb-1.5">
                    <span
                      className="h-3 flex-1 rounded-sm border border-white/20"
                      style={{ backgroundColor: preset.primaryHex }}
                    />
                    <span
                      className="h-3 w-4 rounded-sm border border-white/15"
                      style={{ backgroundColor: preset.armorHex }}
                    />
                    <span
                      className="h-3 w-2.5 rounded-sm"
                      style={{ backgroundColor: preset.accentHex }}
                    />
                  </div>
                  <div className="font-mono-hud text-[10px] font-bold text-[#eef7ff] truncate">
                    {preset.name}
                  </div>
                  <div className="font-mono-hud text-[9px] text-[#8ab4de]">{preset.tag}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Squadron Emblem Selection */}
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#eef7ff]">
              2. SQUADRON EMBLEM INSIGNIA
            </span>
            <span className="text-[10px] font-mono-hud text-[#7dd3fc]">
              DORSAL + WING CRESTS
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {EMBLEM_CATALOG.map((emblem) => {
              const active = current.emblemId === emblem.id;
              return (
                <button
                  key={emblem.id}
                  type="button"
                  onClick={() => applyPatch({ emblemId: emblem.id })}
                  className={`rounded-lg cursor-pointer flex items-center gap-2 p-2 border text-left transition-colors ${
                    active
                      ? 'bg-[#10305a]/75 border-[#38bdf8]'
                      : 'bg-white/[0.04] hover:bg-white/10 border-sky-300/15'
                  }`}
                >
                  <EmblemThumb emblemId={emblem.id} colorHex={current.emblemColorHex} />
                  <div className="min-w-0">
                    <div className="font-mono-hud text-[10px] font-bold text-[#eef7ff] truncate">
                      {emblem.name}
                    </div>
                    <div className="font-mono-hud text-[9px] text-[#8ab4de]">{emblem.code}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Hull Decal Stripes & Camo Patterns */}
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#eef7ff]">
              3. HULL DECAL PATTERN
            </span>
            <span className="text-[10px] font-mono-hud text-[#8ab4de]">
              AEROSPACE MARKINGS
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DECAL_CATALOG.map((decal) => {
              const active = current.decalPattern === decal.id;
              return (
                <button
                  key={decal.id}
                  type="button"
                  onClick={() => applyPatch({ decalPattern: decal.id })}
                  className={`rounded-lg cursor-pointer p-2 border text-left transition-colors ${
                    active
                      ? 'bg-[#10305a]/75 border-[#ff8a2b]'
                      : 'bg-white/[0.04] hover:bg-white/10 border-sky-300/15'
                  }`}
                >
                  <div className="font-mono-hud text-[10px] font-bold text-[#eef7ff]">
                    {decal.name}
                  </div>
                  <div className="text-[10px] text-[#9bc0e6] leading-tight mt-0.5 line-clamp-1">
                    {decal.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Color Swatches & Stenciled Wing Callsign */}
        <div className="glass-card rounded-xl p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono-hud font-bold uppercase tracking-wider text-[#b4d2f0] mb-1.5">
                EMBLEM INK COLOR
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DECAL_COLOR_SWATCHES.map((sw) => {
                  const active = current.emblemColorHex === sw.hex;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      aria-label={`Emblem color ${sw.label}`}
                      onClick={() => applyPatch({ emblemColorHex: sw.hex })}
                      className={`rounded-md cursor-pointer w-7 h-7 border-2 transition-transform ${
                        active ? 'border-[#38bdf8] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-mono-hud font-bold uppercase tracking-wider text-[#b4d2f0] mb-1.5">
                DECAL STRIPE COLOR
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DECAL_COLOR_SWATCHES.map((sw) => {
                  const active = current.decalColorHex === sw.hex;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      aria-label={`Decal stripe color ${sw.label}`}
                      onClick={() => applyPatch({ decalColorHex: sw.hex })}
                      className={`rounded-md cursor-pointer w-7 h-7 border-2 transition-transform ${
                        active ? 'border-[#ff8a2b] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono-hud font-bold uppercase tracking-wider text-[#b4d2f0] mb-1.5">
                THRUSTER &amp; CANOPY PLASMA GLOW
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GLOW_COLOR_SWATCHES.map((sw) => {
                  const active = current.glowColorHex === sw.hex;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      aria-label={`Thruster glow ${sw.label}`}
                      onClick={() => applyPatch({ glowColorHex: sw.hex })}
                      className={`rounded-md cursor-pointer h-7 px-2 border text-[10px] font-mono-hud font-bold transition-colors ${
                        active
                          ? 'border-[#38bdf8] bg-[#10305a]/80 text-[#ffffff]'
                          : 'border-sky-300/20 bg-white/[0.04] text-[#b4d2f0]'
                      }`}
                    >
                      {sw.hex === 'factory' ? (
                        'AUTO'
                      ) : (
                        <span className="flex items-center gap-1">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: sw.hex }}
                          />
                          {sw.label.split(' ')[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="wing-callsign-input"
                className="block text-[10px] font-mono-hud font-bold uppercase tracking-wider text-[#b4d2f0] mb-1.5"
              >
                WING CALLSIGN STENCIL (MAX 10)
              </label>
              <input
                id="wing-callsign-input"
                type="text"
                maxLength={10}
                value={current.callsign}
                onChange={(e) => applyPatch({ callsign: sanitizeCallsign(e.target.value) })}
                placeholder="e.g. ACE-01"
                className="w-full rounded-lg bg-white/[0.05] border border-sky-300/20 focus:border-[#38bdf8] outline-none px-3 py-1.5 text-xs font-mono-hud font-bold tracking-widest uppercase text-[#eef7ff] placeholder:text-[#6884a6]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
