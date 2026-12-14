import React from 'react';
import { resolveShipPalette } from '../game/customization';
import { formatSurvivalTime } from '../game/leaderboard';
import { formatKeyCodeLabel } from '../game/rules';
import { getShipSpec } from '../game/ships';
import type { HudSnapshot } from '../game/types';

interface CockpitHudOverlayProps {
  hud: HudSnapshot;
}

const BLIP_COLORS = {
  hunter: '#ff9f43',
  dodger: '#c084fc',
  commander: '#fb7185',
  boss: '#ff3b5c',
  meteor: '#ff6a2b',
  wingman: '#34d399',
  enemy_shot: '#ff5268',
  missile: '#38bdf8',
} as const;

/**
 * Projects normalized tactical coordinates (x: -1..1, z: -0.06..1 forward, y: -0.6..1 altitude)
 * onto an angled 3D holographic radar plane inside a 210x160 SVG viewport.
 * Returns both the floor footprint (fx, fy) and the elevated 3D contact coordinate (px, py).
 */
function projectHolo3D(
  xNorm: number,
  zNorm: number,
  yNorm = 0,
): { fx: number; fy: number; px: number; py: number; persp: number } {
  const zClamped = Math.max(-0.08, Math.min(1.06, zNorm));
  // Foreshortened perspective scale: contacts near far edge narrow toward vanishing center
  const persp = 1.0 - zClamped * 0.42;
  const fx = 105 + xNorm * 88 * persp;
  const fy = 132 - zClamped * 94;
  const altLift = (8 + Math.max(-0.4, yNorm) * 14) * persp;
  return {
    fx,
    fy,
    px: fx,
    py: fy - altLift,
    persp,
  };
}

export const CockpitHudOverlay: React.FC<CockpitHudOverlayProps> = ({ hud }) => {
  const c = hud.cockpit;
  if (c.cameraMode !== 'cockpit') return null;

  const ship = getShipSpec(hud.selectedShip);
  const resolved = resolveShipPalette(ship, hud.shipCustomizations[hud.selectedShip]);
  const shipLaserHex = `#${resolved.palette.glow.toString(16).padStart(6, '0')}`;
  const gLat = c.gForceLateral;
  const gSurge = c.gForceSurge;
  const bankDeg = c.bankAngleDeg;
  const totalG = Math.hypot(1 + gSurge * 0.45, gLat);
  const meteorCount = c.radarBlips.filter((b) => b.kind === 'meteor').length;
  const threatCount = c.radarBlips.filter((b) => b.impactThreat).length;
  const enemyCount = c.radarBlips.filter(
    (b) => b.kind === 'hunter' || b.kind === 'dodger' || b.kind === 'commander' || b.kind === 'boss',
  ).length;

  const hullPct = Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100);
  const heatPct = Math.round(c.weaponHeat);
  const heatColor =
    heatPct >= 78 ? '#ff4d6d' : heatPct >= 48 ? '#ff9f43' : '#38bdf8';

  const cockpitKeyLabel = formatKeyCodeLabel(hud.keyBindings.cockpit);
  const missileKeyLabel = formatKeyCodeLabel(hud.keyBindings.missileLock);
  const dangerGlowOpacity = Math.max(c.damageAlert * 0.72, hullPct <= 30 ? 0.34 : 0);
  const muzzleGlowOpacity = Math.min(0.65, c.firingFlash * 0.52);

  // Compositor-only G-force tilt & parallax inertia transforms
  const combinerTransform = `translate3d(${(-gLat * 5.6).toFixed(1)}px, ${(gSurge * 5.8).toFixed(1)}px, 0) rotate(${(bankDeg * 0.46).toFixed(2)}deg)`;
  const leftMfdTransform = `perspective(920px) rotateY(13deg) rotateX(7deg) translate3d(${(-gLat * 3.4).toFixed(1)}px, ${(gSurge * 4.0).toFixed(1)}px, 0) rotate(${(bankDeg * 0.18).toFixed(2)}deg)`;
  const rightMfdTransform = `perspective(920px) rotateY(-13deg) rotateX(7deg) translate3d(${(-gLat * 3.4).toFixed(1)}px, ${(gSurge * 4.0).toFixed(1)}px, 0) rotate(${(bankDeg * 0.18).toFixed(2)}deg)`;
  const glareshieldTransform = `translate3d(${(-gLat * 2.4).toFixed(1)}px, ${(gSurge * 2.6).toFixed(1)}px, 0)`;

  // Elliptical 3D holographic radar sweep fan coordinates (centered at holo origin 105, 132)
  const sweepAngle = ((c.radarSweepDeg % 180) - 90) * (Math.PI / 180);
  const sweepSpread = 0.28;
  const sweepRx = 92;
  const sweepRy = 94;
  const sx1 = 105 + Math.sin(sweepAngle) * sweepRx;
  const sy1 = 132 - Math.cos(sweepAngle) * sweepRy;
  const sx2 = 105 + Math.sin(sweepAngle - sweepSpread) * sweepRx;
  const sy2 = 132 - Math.cos(sweepAngle - sweepSpread) * sweepRy;

  // Dynamic target lock coordinates inside combiner viewBox (420x300)
  const lock = c.lockedTarget;
  const lockX = lock ? 210 + lock.xNorm * 142 : 210;
  const lockY = lock ? 150 - lock.yNorm * 88 : 150;

  // Lateral G-vector bar offset (-1..1)
  const latVectorPct = Math.max(-1, Math.min(1, gLat / 2.2));

  return (
    <div
      data-testid="cockpit-hud-overlay"
      className="fixed inset-0 z-[5] pointer-events-none select-none overflow-hidden"
    >
      {/* Canopy Peripheral Glass Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 66% at 50% 48%, rgba(56, 189, 248, 0.0) 54%, rgba(8, 22, 46, 0.28) 82%, rgba(3, 8, 20, 0.62) 100%)',
        }}
      />

      {/* Canopy Muzzle Flash Bounce Illumination */}
      {muzzleGlowOpacity > 0.02 && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={{
            opacity: muzzleGlowOpacity,
            background: hud.buffs.laserBeamActive
              ? 'radial-gradient(ellipse 65% 40% at 50% 88%, rgba(232, 121, 249, 0.34), rgba(56, 189, 248, 0.0) 70%)'
              : 'radial-gradient(ellipse 60% 35% at 50% 90%, rgba(56, 189, 248, 0.28), rgba(56, 189, 248, 0.0) 68%)',
          }}
        />
      )}

      {/* Red Hull-Impact / Critical Integrity Alert Strobe Vignette */}
      {dangerGlowOpacity > 0.02 && (
        <div
          className="absolute inset-0 transition-opacity duration-100"
          style={{
            opacity: dangerGlowOpacity,
            background:
              'radial-gradient(ellipse 68% 62% at 50% 50%, rgba(255, 59, 77, 0) 52%, rgba(255, 59, 77, 0.36) 100%)',
          }}
        />
      )}

      {/* Center Holographic Flight Combiner (Artificial Horizon + Pitch Ladder + Dynamic Target Lock + Reticle) */}
      <div
        className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[310px] sm:w-[440px] h-[255px] sm:h-[330px] transition-transform duration-100 ease-out will-change-transform"
        style={{ transform: combinerTransform }}
      >
        <svg
          viewBox="0 0 420 300"
          className="w-full h-full overflow-visible drop-shadow-[0_0_8px_rgba(56,189,248,0.45)]"
          aria-hidden="true"
        >
          {/* Outer Holographic Combiner Frame & Corner Calibrations */}
          <path
            d="M 52 34 L 30 34 L 30 78 M 368 34 L 390 34 L 390 78 M 52 266 L 30 266 L 30 222 M 368 266 L 390 266 L 390 222"
            fill="none"
            stroke="rgba(125, 211, 252, 0.48)"
            strokeWidth="1.5"
          />

          {/* Top Compass / Lane Heading Tape */}
          <g opacity="0.78">
            <line x1="115" y1="28" x2="305" y2="28" stroke="rgba(125,211,252,0.5)" strokeWidth="1" />
            {[-3, -2, -1, 0, 1, 2, 3].map((tick) => {
              const tx = 210 + tick * 28 - c.playerXNorm * 28;
              return (
                <g key={tick} transform={`translate(${tx.toFixed(1)}, 28)`}>
                  <line x1="0" y1="0" x2="0" y2={tick === 0 ? -8 : -4.5} stroke="#7dd3fc" strokeWidth="1.2" />
                  {tick % 2 === 0 && (
                    <text
                      x="0"
                      y="-11"
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="7.5"
                      fill="#93c5fd"
                    >
                      {String((360 + tick * 15) % 360).padStart(3, '0')}
                    </text>
                  )}
                </g>
              );
            })}
            <polygon points="210,31 206,37 214,37" fill="#38bdf8" />
          </g>

          {/* Dynamic Counter-Rotating Horizon & Pitch Ladder */}
          <g transform={`translate(210 150) rotate(${(-bankDeg * 0.72).toFixed(2)})`}>
            <line x1="-116" y1="0" x2="-46" y2="0" stroke="rgba(56,189,248,0.75)" strokeWidth="1.4" />
            <line x1="-46" y1="0" x2="-46" y2="7" stroke="rgba(56,189,248,0.75)" strokeWidth="1.4" />
            <line x1="46" y1="0" x2="116" y2="0" stroke="rgba(56,189,248,0.75)" strokeWidth="1.4" />
            <line x1="46" y1="0" x2="46" y2="7" stroke="rgba(56,189,248,0.75)" strokeWidth="1.4" />

            {[-42, -21, 21, 42].map((py) => (
              <g key={py} opacity={Math.abs(py) > 25 ? 0.44 : 0.66}>
                <line
                  x1="-58"
                  y1={py}
                  x2="-26"
                  y2={py}
                  stroke="#7dd3fc"
                  strokeWidth="1"
                  strokeDasharray={py > 0 ? '4 3' : undefined}
                />
                <line
                  x1="26"
                  y1={py}
                  x2="58"
                  y2={py}
                  stroke="#7dd3fc"
                  strokeWidth="1"
                  strokeDasharray={py > 0 ? '4 3' : undefined}
                />
              </g>
            ))}
          </g>

          {/* Dynamic Projected Target Lock-On Brackets */}
          {lock && (
            <g transform={`translate(${lockX.toFixed(1)}, ${lockY.toFixed(1)})`}>
              <path
                d="M -22 -14 L -22 -22 L -14 -22 M 14 -22 L 22 -22 L 22 -14 M -22 14 L -22 22 L -14 22 M 14 22 L 22 22 L 22 14"
                fill="none"
                stroke={lock.isBoss ? '#ff4d6d' : '#ff9f43'}
                strokeWidth="1.6"
              />
              <circle
                cx="0"
                cy="0"
                r="2.4"
                fill={lock.isBoss ? '#ff4d6d' : '#ff9f43'}
              />
              <text
                x="26"
                y="-12"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8"
                fontWeight="700"
                fill={lock.isBoss ? '#ffb0be' : '#ffd09e'}
              >
                LOCK · {lock.label.slice(0, 10)}
              </text>
              <text
                x="26"
                y="-2"
                fontFamily="JetBrains Mono, monospace"
                fontSize="7.5"
                fill="#bae6fd"
              >
                {lock.distMeters}M · {lock.hpPct}%
              </text>
              <rect x="26" y="3" width="44" height="3" rx="1.5" fill="rgba(15,23,42,0.75)" />
              <rect
                x="26"
                y="3"
                width={(44 * lock.hpPct) / 100}
                height="3"
                rx="1.5"
                fill={lock.isBoss ? '#ff4d6d' : '#ff9f43'}
              />
            </g>
          )}

          {/* Central Weapon Aiming Reticle synced to Ship Laser Signature */}
          <g transform="translate(210 150)">
            <circle
              cx="0"
              cy="0"
              r={hud.buffs.laserBeamActive ? '26' : '20'}
              fill="none"
              stroke={shipLaserHex}
              strokeWidth="1.4"
              strokeDasharray="10 7"
              opacity="0.92"
            />
            <polygon
              points="0,-9 9,0 0,9 -9,0"
              fill="none"
              stroke={hud.buffs.overdriveActiveSec > 0 ? '#f8fafc' : '#e0f7ff'}
              strokeWidth="1.35"
            />
            <circle cx="0" cy="0" r="2.2" fill={shipLaserHex} />
            <line x1="-32" y1="0" x2="-15" y2="0" stroke="#7dd3fc" strokeWidth="1.2" opacity="0.72" />
            <line x1="15" y1="0" x2="32" y2="0" stroke="#7dd3fc" strokeWidth="1.2" opacity="0.72" />
            <line x1="0" y1="-26" x2="0" y2="-15" stroke="#7dd3fc" strokeWidth="1.1" opacity="0.6" />
            <line x1="0" y1="15" x2="0" y2="26" stroke="#7dd3fc" strokeWidth="1.1" opacity="0.6" />
          </g>

          {/* Left Speed Tape & Right G-Load Readout */}
          <g fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#bae6fd">
            <rect x="-14" y="126" width="58" height="52" rx="6" fill="rgba(4,12,28,0.62)" stroke="rgba(56,189,248,0.36)" strokeWidth="1" />
            <text x="-6" y="140" fontSize="8.5" opacity="0.82">VEL</text>
            <text x="-6" y="157" fontWeight="700" fontSize="13.5" fill="#eef7ff">
              {c.velocityKps.toFixed(1)}
            </text>
            <text x="-6" y="170" fontSize="8" opacity="0.72">KM/S</text>

            <rect x="376" y="126" width="58" height="52" rx="6" fill="rgba(4,12,28,0.62)" stroke="rgba(56,189,248,0.36)" strokeWidth="1" />
            <text x="384" y="140" fontSize="8.5" opacity="0.82">LOAD</text>
            <text
              x="384"
              y="157"
              fontWeight="700"
              fontSize="13.5"
              fill={Math.abs(gLat) > 1.4 ? '#ffb366' : '#eef7ff'}
            >
              {totalG.toFixed(1)}G
            </text>
            <text x="384" y="170" fontSize="8" opacity="0.72">
              {bankDeg >= 0 ? `+${bankDeg.toFixed(0)}°` : `${bankDeg.toFixed(0)}°`}
            </text>
          </g>

          {/* Lower Lateral Vector Balance Bar inside Combiner */}
          <g transform="translate(150 250)">
            <line x1="0" y1="0" x2="120" y2="0" stroke="rgba(125,211,252,0.3)" strokeWidth="2" />
            <line x1="60" y1="-4" x2="60" y2="4" stroke="rgba(125,211,252,0.7)" strokeWidth="1.2" />
            <rect
              x={latVectorPct >= 0 ? 60 : 60 + latVectorPct * 54}
              y="-2.5"
              width={Math.max(4, Math.abs(latVectorPct) * 54)}
              height="5"
              rx="2"
              fill={Math.abs(gLat) > 1.3 ? '#ff9f43' : '#38bdf8'}
            />
          </g>
        </svg>
      </div>

      {/* Bottom-Left Reactive Glass MFD: 3D Holographic Tactical Mini-Radar with Live Trajectory Vectors */}
      <div
        data-testid="cockpit-mfd-left"
        className="hidden md:block absolute left-4 lg:left-6 bottom-4 lg:bottom-5 w-[246px] lg:w-[282px] glass-mfd cockpit-scanlines rounded-xl p-3 transition-transform duration-100 ease-out will-change-transform"
        style={{ transform: leftMfdTransform }}
      >
        <div className="flex items-center justify-between text-[9px] font-mono-hud uppercase tracking-widest text-[#7dd3fc] pb-1.5 border-b border-sky-300/15">
          <span>MFD-01 · 3D HOLO RADAR</span>
          <span className="flex items-center gap-1.5">
            {threatCount > 0 && (
              <span className="text-[#ff5c7c] font-bold animate-pulse">TRAJ WARN</span>
            )}
            <span className="text-[#e0f7ff]">{enemyCount} TGT</span>
          </span>
        </div>

        <div
          data-testid="cockpit-holo-radar"
          className="relative mt-2 aspect-[1.32/1] w-full rounded-lg bg-[#020a18]/82 border border-sky-300/25 overflow-hidden shadow-[inset_0_0_24px_rgba(56,189,248,0.16)]"
        >
          <svg viewBox="0 0 210 160" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id="holoEmitterGlow" cx="50%" cy="84%" r="72%">
                <stop offset="0%" stopColor="rgba(56,189,248,0.28)" />
                <stop offset="55%" stopColor="rgba(14,165,233,0.08)" />
                <stop offset="100%" stopColor="rgba(2,8,20,0)" />
              </radialGradient>
              <linearGradient id="holoSweepGrad" x1="50%" y1="100%" x2="50%" y2="0%">
                <stop offset="0%" stopColor="rgba(56,189,248,0.38)" />
                <stop offset="100%" stopColor="rgba(56,189,248,0.04)" />
              </linearGradient>
              <linearGradient id="holoCorridorDanger" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,77,109,0.04)" />
                <stop offset="100%" stopColor="rgba(255,77,109,0.34)" />
              </linearGradient>
            </defs>

            {/* Holographic Emitter Base Glow */}
            <ellipse cx="105" cy="132" rx="94" ry="44" fill="url(#holoEmitterGlow)" />

            {/* 3D Tilted Perspective Tactical Grid (Converging Depth Lanes + Range Arcs) */}
            <g stroke="rgba(56,189,248,0.22)" strokeWidth="0.9" fill="none">
              {/* Tilted elliptical range arcs */}
              <path d="M 73 132 A 32 15 0 0 1 137 132" />
              <path d="M 43 132 A 62 30 0 0 1 167 132" strokeOpacity="0.85" />
              <path d="M 15 132 A 90 46 0 0 1 195 132" strokeOpacity="0.65" />
              <path d="M 28 72 Q 105 30 182 72" strokeDasharray="3 3" strokeOpacity="0.48" />

              {/* Perspective lane depth lines converging toward horizon */}
              <line x1="105" y1="132" x2="105" y2="26" strokeOpacity="0.5" />
              <line x1="105" y1="132" x2="46" y2="38" strokeOpacity="0.4" />
              <line x1="105" y1="132" x2="164" y2="38" strokeOpacity="0.4" />
              <line x1="105" y1="132" x2="16" y2="74" strokeOpacity="0.32" />
              <line x1="105" y1="132" x2="194" y2="74" strokeOpacity="0.32" />

              {/* Baseline holographic emitter ring */}
              <ellipse cx="105" cy="132" rx="92" ry="18" stroke="rgba(125,211,252,0.32)" strokeWidth="1" />
              <line x1="13" y1="132" x2="197" y2="132" stroke="rgba(125,211,252,0.35)" strokeWidth="0.9" />
            </g>

            {/* Red Impact Corridor Highlight when an asteroid or diving enemy threatens player plane */}
            {threatCount > 0 && (
              <polygon
                points="82,42 128,42 142,136 68,136"
                fill="url(#holoCorridorDanger)"
                stroke="rgba(255,77,109,0.55)"
                strokeWidth="0.9"
                strokeDasharray="3 2"
              />
            )}

            {/* Live 3D Holographic Sweep Fan */}
            <path
              d={`M 105 132 L ${sx1.toFixed(1)} ${sy1.toFixed(1)} L ${sx2.toFixed(1)} ${sy2.toFixed(1)} Z`}
              fill="url(#holoSweepGrad)"
            />
            <line
              x1="105"
              y1="132"
              x2={sx1.toFixed(1)}
              y2={sy1.toFixed(1)}
              stroke="rgba(125,211,252,0.72)"
              strokeWidth="1.2"
            />

            {/* Range Labels on Holo Axis */}
            <g fontFamily="JetBrains Mono, monospace" fontSize="6.5" fill="rgba(125,211,252,0.68)">
              <text x="108" y="96">60M</text>
              <text x="108" y="62">120M</text>
              <text x="108" y="34">180M</text>
            </g>

            {/* 3D Projected Contacts, Vertical Altitude Drop-Stems & Real-Time Trajectory Vectors */}
            {c.radarBlips.map((blip, i) => {
              const p = projectHolo3D(blip.x, blip.z, blip.y ?? 0);
              const col = BLIP_COLORS[blip.kind];
              const vx = blip.vx ?? 0;
              const vz = blip.vz ?? 0;

              // Project predicted future endpoint along real-time velocity vector
              const leadScale =
                blip.kind === 'meteor'
                  ? 0.34
                  : blip.kind === 'enemy_shot'
                    ? 0.22
                    : blip.kind === 'missile'
                      ? 0.24
                      : blip.maneuvering
                        ? 0.3
                        : 0.16;
              const future = projectHolo3D(
                Math.max(-1.1, Math.min(1.1, blip.x + vx * leadScale * 1.4)),
                Math.max(-0.04, Math.min(1.05, blip.z - vz * leadScale)),
                blip.y ?? 0,
              );
              const hasVector = Math.hypot(future.px - p.px, future.py - p.py) >= 2.2;

              if (blip.kind === 'enemy_shot') {
                return (
                  <g key={`es-${i}`} opacity="0.88">
                    <line
                      x1={p.px.toFixed(1)}
                      y1={p.py.toFixed(1)}
                      x2={future.px.toFixed(1)}
                      y2={future.py.toFixed(1)}
                      stroke={col}
                      strokeWidth="1.35"
                      strokeLinecap="round"
                    />
                    <circle cx={p.px.toFixed(1)} cy={p.py.toFixed(1)} r="1.4" fill="#ffd6de" />
                  </g>
                );
              }

              if (blip.kind === 'missile') {
                return (
                  <g key={`ms-${i}`}>
                    <line
                      x1={p.fx.toFixed(1)}
                      y1={p.fy.toFixed(1)}
                      x2={p.px.toFixed(1)}
                      y2={p.py.toFixed(1)}
                      stroke="rgba(56,189,248,0.45)"
                      strokeWidth="0.7"
                    />
                    {hasVector && (
                      <line
                        x1={p.px.toFixed(1)}
                        y1={p.py.toFixed(1)}
                        x2={future.px.toFixed(1)}
                        y2={future.py.toFixed(1)}
                        stroke="#7dd3fc"
                        strokeWidth="1.2"
                        strokeDasharray="2 2"
                      />
                    )}
                    <polygon
                      points={`${p.px},${p.py - 3.6} ${p.px + 2.6},${p.py + 2.6} ${p.px - 2.6},${p.py + 2.6}`}
                      fill="#38bdf8"
                      stroke="#ffffff"
                      strokeWidth="0.6"
                    />
                  </g>
                );
              }

              return (
                <g key={`c-${i}`}>
                  {/* 3D Holographic Altitude Drop-Stem & Floor Footprint */}
                  <line
                    x1={p.fx.toFixed(1)}
                    y1={p.fy.toFixed(1)}
                    x2={p.px.toFixed(1)}
                    y2={p.py.toFixed(1)}
                    stroke={col}
                    strokeOpacity={blip.impactThreat ? '0.85' : '0.45'}
                    strokeWidth="0.8"
                  />
                  <ellipse
                    cx={p.fx.toFixed(1)}
                    cy={p.fy.toFixed(1)}
                    rx={(blip.kind === 'boss' ? 5.2 : 2.6) * p.persp}
                    ry={(blip.kind === 'boss' ? 2.1 : 1.1) * p.persp}
                    fill={col}
                    fillOpacity="0.28"
                  />

                  {/* Predicted Velocity Trajectory Arrow */}
                  {hasVector && (
                    <g>
                      <line
                        x1={p.px.toFixed(1)}
                        y1={p.py.toFixed(1)}
                        x2={future.px.toFixed(1)}
                        y2={future.py.toFixed(1)}
                        stroke={blip.impactThreat ? '#ff3b5c' : col}
                        strokeWidth={blip.kind === 'meteor' || blip.maneuvering ? '1.6' : '1.0'}
                        strokeDasharray={blip.kind === 'meteor' ? undefined : '2.5 1.8'}
                        opacity={blip.impactThreat ? '0.96' : '0.78'}
                      />
                      <circle
                        cx={future.px.toFixed(1)}
                        cy={future.py.toFixed(1)}
                        r={blip.kind === 'meteor' ? '1.8' : '1.2'}
                        fill={blip.impactThreat ? '#ff3b5c' : col}
                      />
                    </g>
                  )}

                  {/* Impact Threat Warning Ring on Radar Floor */}
                  {blip.impactThreat && (
                    <circle
                      cx={p.px.toFixed(1)}
                      cy={p.py.toFixed(1)}
                      r="7.5"
                      fill="none"
                      stroke="#ff3b5c"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  )}

                  {/* Missile Lock-On Diamond Overlay */}
                  {blip.locked && (
                    <polygon
                      points={`${p.px},${p.py - 6.5} ${p.px + 6.5},${p.py} ${p.px},${p.py + 6.5} ${p.px - 6.5},${p.py}`}
                      fill="none"
                      stroke="#ff4d6d"
                      strokeWidth="1.2"
                    />
                  )}

                  {/* Contact 3D Icon */}
                  {blip.kind === 'boss' ? (
                    <g transform={`translate(${p.px.toFixed(1)}, ${p.py.toFixed(1)})`}>
                      <circle cx="0" cy="0" r="6" fill="none" stroke={col} strokeWidth="1.4" />
                      <circle cx="0" cy="0" r="2.8" fill={col} />
                    </g>
                  ) : blip.kind === 'meteor' ? (
                    <polygon
                      points={`${p.px},${p.py - 4.4} ${p.px + 4.4},${p.py} ${p.px},${p.py + 4.4} ${p.px - 4.4},${p.py}`}
                      fill={blip.impactThreat ? '#ff3b5c' : col}
                      stroke="#ffe5cc"
                      strokeWidth="0.7"
                    />
                  ) : blip.kind === 'wingman' ? (
                    <polygon
                      points={`${p.px},${p.py - 4.5} ${p.px - 3.6},${p.py + 3.4} ${p.px},${p.py + 1.4} ${p.px + 3.6},${p.py + 3.4}`}
                      fill={col}
                      stroke="#d1fae5"
                      strokeWidth="0.7"
                    />
                  ) : (
                    <circle
                      cx={p.px.toFixed(1)}
                      cy={p.py.toFixed(1)}
                      r={blip.kind === 'commander' ? '3.5' : blip.maneuvering ? '3.1' : '2.4'}
                      fill={col}
                      stroke={blip.maneuvering ? '#fff5e0' : undefined}
                      strokeWidth={blip.maneuvering ? '0.8' : undefined}
                    />
                  )}
                </g>
              );
            })}

            {/* Player Starfighter Holographic Origin Marker */}
            <g transform="translate(105, 132)">
              <polygon points="0,-7 -5.5,5 0,2.2 5.5,5" fill="#38bdf8" stroke="#e0f7ff" strokeWidth="0.9" />
            </g>
          </svg>
        </div>

        <div className="mt-2 flex items-center justify-between text-[9px] font-mono-hud text-[#93c5fd]">
          <span>
            METEORS:{' '}
            <strong className={meteorCount > 0 ? 'text-[#ff8a2b]' : 'text-[#e0f7ff]'}>
              {meteorCount}
            </strong>
          </span>
          <span>
            LOCK:{' '}
            <strong className={hud.missiles.lockedCount > 0 ? 'text-[#ff6b85]' : 'text-[#e0f7ff]'}>
              {hud.missiles.lockedCount > 0 ? '1/1' : 'SCAN'}
            </strong>
          </span>
          <span>
            PROX:{' '}
            <strong className={hud.asteroidAlert ? 'text-[#ff758f]' : 'text-[#6ee7b7]'}>
              {hud.asteroidAlert ? `${hud.asteroidAlert.distanceMeters}M` : 'CLEAR'}
            </strong>
          </span>
        </div>
      </div>

      {/* Bottom-Right Reactive Glass MFD: Ship Systems & Reactor Avionics */}
      <div
        data-testid="cockpit-mfd-right"
        className="hidden md:block absolute right-4 lg:right-6 bottom-4 lg:bottom-5 w-[216px] lg:w-[248px] glass-mfd cockpit-scanlines rounded-xl p-3 transition-transform duration-100 ease-out will-change-transform"
        style={{ transform: rightMfdTransform }}
      >
        <div className="flex items-center justify-between text-[9px] font-mono-hud uppercase tracking-widest text-[#7dd3fc] pb-1.5 border-b border-sky-300/15">
          <span>MFD-02 · SYSTEMS</span>
          <span className="text-[#e0f7ff] truncate max-w-[130px]">
            #{String(ship.index).padStart(3, '0')} {ship.name}
          </span>
        </div>

        <div className="mt-2 space-y-2 font-mono-hud text-[10px]">
          <div>
            <div className="flex justify-between text-[#93c5fd] mb-0.5">
              <span>HULL INTEGRITY</span>
              <span className={hullPct <= 35 ? 'text-[#fb7185] font-bold' : 'text-[#e0f7ff]'}>{hullPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${hullPct}%`,
                  backgroundColor: hullPct <= 35 ? '#fb7185' : '#38bdf8',
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[#93c5fd] mb-0.5">
              <span>WEAPON THERMAL</span>
              <span style={{ color: heatColor }}>{heatPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden">
              <div
                className="h-full transition-[width] duration-100"
                style={{ width: `${heatPct}%`, backgroundColor: heatColor }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[#93c5fd] mb-0.5">
              <span>OVERDRIVE CORE</span>
              <span className="text-[#d8b4fe]">{Math.round(hud.buffs.overdriveCharge)}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden">
              <div
                className="h-full bg-[#c084fc] transition-[width] duration-150"
                style={{ width: `${Math.min(100, Math.round(hud.buffs.overdriveCharge))}%` }}
              />
            </div>
          </div>

          {/* Ship Reactor & Laser Signature Matrix */}
          <div className="pt-1.5 border-t border-sky-300/15">
            <div className="flex items-center justify-between text-[9px] text-[#7dd3fc] mb-1">
              <span>WEAPON BUS</span>
              <span className="inline-flex items-center gap-1.5 text-[#eef7ff]">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: shipLaserHex }}
                />
                {hud.upgrades.laserBeam > 0 ? `BEAM LV${hud.upgrades.laserBeam}` : 'PULSE RAIL'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-1 text-[9px] text-[#93c5fd]">
              <div className="flex justify-between">
                <span>MISSILES</span>
                <strong className="text-[#ff9b6a]">
                  {hud.missiles.ammo}/{hud.missiles.maxAmmo}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>SHIELD</span>
                <strong className="text-[#eef7ff]">×{hud.buffs.shieldCharges}</strong>
              </div>
              <div className="flex justify-between">
                <span>G-LOAD</span>
                <strong className="text-[#eef7ff]">{totalG.toFixed(1)}G</strong>
              </div>
              <div className="flex justify-between">
                <span>CLASS</span>
                <strong className="text-[#eef7ff]">T{ship.tier}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Center Glareshield Telemetry Bar with Sortie Survival Timer & Missile Status */}
      <div
        data-testid="cockpit-glareshield-bar"
        className="hidden md:flex absolute left-1/2 bottom-4 -translate-x-1/2 items-center gap-3 glass-hud rounded-xl px-4 py-1.5 font-mono-hud text-[10px] text-[#bae6fd] transition-transform duration-100 ease-out"
        style={{ transform: glareshieldTransform }}
      >
        <span className="text-[#38bdf8] font-bold tracking-wider">COCKPIT HUD</span>
        <span className="h-3 w-px bg-sky-300/20" />
        <span>
          TIME <strong className="text-[#6ee7b7]">{formatSurvivalTime(c.survivalSeconds)}</strong>
        </span>
        <span>
          MSL{' '}
          <strong className={hud.missiles.ammo > 0 ? 'text-[#ff9b6a]' : 'text-[#8cb2d9]'}>
            {hud.missiles.ammo}/{hud.missiles.maxAmmo}
          </strong>{' '}
          <span className="text-[#8cb2d9]">[{missileKeyLabel}]</span>
        </span>
        <span>
          WING <strong className="text-[#34d399]">{hud.wingmen.formationLabel}</strong>
        </span>
        <span className="h-3 w-px bg-sky-300/20" />
        <span className="text-[#8cb2d9]">[{cockpitKeyLabel}] CHASE</span>
      </div>
    </div>
  );
};
