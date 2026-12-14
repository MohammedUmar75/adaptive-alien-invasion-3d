import React, { useState } from 'react';
import { MUSIC_MOOD_LABELS } from '../game/audio';
import { formatSurvivalTime } from '../game/leaderboard';
import { formatKeyCodeLabel } from '../game/rules';
import type { HudSnapshot } from '../game/types';
import { CockpitHudOverlay } from './CockpitHudOverlay';
import {
  HullPipIcon,
  OverdriveBoltIcon,
  PauseIcon,
  RestartIcon,
  ShieldHexIcon,
  SoundIcon,
} from './HudIcons';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onSetMusicEnabled: (enabled: boolean) => void;
  onSetMusicVolume: (volume: number) => void;
  onSetSfxVolume: (volume: number) => void;
  onPause: () => void;
  onRestart: () => void;
  onToggleCameraMode: () => void;
  onCycleWingmanFormation: () => void;
  onLaunchMissiles: () => void;
  onActivateOverdrive: () => void;
  onTouchMove: (dir: -1 | 0 | 1) => void;
  onTouchFire: (firing: boolean) => void;
}

const CockpitVisorIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none" aria-hidden="true">
    <path
      d="M3 11.5L5.2 6.5H14.8L17 11.5L14.5 14.5H5.5L3 11.5Z"
      stroke={active ? '#38bdf8' : '#b7d4f2'}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M7 10.5H13M10 8V13"
      stroke={active ? '#7dd3fc' : '#7ea4ce'}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

const HazardAlertIcon: React.FC<{ critical: boolean }> = ({ critical }) => (
  <svg
    viewBox="0 0 20 20"
    className={`w-4 h-4 shrink-0 ${critical ? 'animate-pulse' : ''}`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M10 2.5L18 16.5H2L10 2.5Z"
      stroke={critical ? '#ff4d6d' : '#ff9f43'}
      strokeWidth="1.6"
      strokeLinejoin="round"
      fill={critical ? 'rgba(255,77,109,0.22)' : 'rgba(255,159,67,0.18)'}
    />
    <path
      d="M10 7.5V11.5M10 14H10.01"
      stroke={critical ? '#ffd6de' : '#ffe5c4'}
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const WingmanChevronIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="none" aria-hidden="true">
    <path
      d="M10 3L16.5 14.5L10 11.8L3.5 14.5L10 3Z"
      stroke={color}
      strokeWidth="1.5"
      strokeLinejoin="round"
      fill={`${color}26`}
    />
  </svg>
);

const MissileLockIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="none" aria-hidden="true">
    <path
      d="M10 2.5L17.5 10L10 17.5L2.5 10L10 2.5Z"
      stroke={active ? '#ff6b85' : '#89a9cc'}
      strokeWidth="1.5"
      fill={active ? 'rgba(255,77,109,0.2)' : 'none'}
    />
    <circle cx="10" cy="10" r="2.2" fill={active ? '#ff8a2b' : '#89a9cc'} />
  </svg>
);

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onToggleMute,
  onSetMusicEnabled,
  onSetMusicVolume,
  onSetSfxVolume,
  onPause,
  onRestart,
  onToggleCameraMode,
  onCycleWingmanFormation,
  onLaunchMissiles,
  onActivateOverdrive,
  onTouchMove,
  onTouchFire,
}) => {
  const [audioDrawerOpen, setAudioDrawerOpen] = useState(false);
  const isCockpit = hud.cockpit.cameraMode === 'cockpit';
  const overdriveReady = hud.buffs.overdriveCharge >= 100 && hud.buffs.overdriveActiveSec <= 0;
  const missilesReady = hud.missiles.ammo > 0;
  const asteroidAlert = hud.asteroidAlert;
  const isCriticalAsteroid = asteroidAlert?.severity === 'critical';
  const formationAccent =
    hud.wingmen.formation === 'INTERCEPT'
      ? '#fbbf24'
      : hud.wingmen.formation === 'DEFENSE'
        ? '#38bdf8'
        : '#34d399';

  return (
    <>
      {/* Optional First-Person 3D Holographic Cockpit Overlay & Reactive MFDs */}
      <CockpitHudOverlay hud={hud} />

      {/* Live 3D Screen-Space Homing Missile Target Lock-On Reticles */}
      {hud.phase === 'playing' && hud.missiles.lockedTargets.length > 0 && (
        <div
          className="fixed inset-0 z-[7] pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          {hud.missiles.lockedTargets.map((tgt) => {
            const color = tgt.isBoss ? '#ff3b5c' : tgt.kind === 'meteor' ? '#ff8a2b' : '#ff5c7c';
            const size = tgt.isBoss ? 58 : 42;
            const scale = tgt.locked ? 1 : 1.38 - tgt.progress * 0.38;
            return (
              <div
                key={tgt.id}
                data-testid="missile-lock-reticle"
                data-locked={tgt.locked ? 'true' : 'false'}
                className="absolute -translate-x-1/2 -translate-y-1/2 will-change-transform"
                style={{
                  left: `${tgt.xPct}%`,
                  top: `${tgt.yPct}%`,
                }}
              >
                <div
                  className="relative flex items-center justify-center"
                  style={{
                    width: `${size}px`,
                    height: `${size}px`,
                    transform: `scale(${scale.toFixed(2)})`,
                  }}
                >
                  <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
                    <polygon
                      points="24,3 45,24 24,45 3,24"
                      fill="none"
                      stroke={color}
                      strokeWidth={tgt.locked ? '2.0' : '1.35'}
                      strokeDasharray={tgt.locked ? undefined : '5 3'}
                      opacity={tgt.locked ? '0.96' : '0.72'}
                    />
                    <path
                      d="M 10 15 L 10 10 L 15 10 M 33 10 L 38 10 L 38 15 M 10 33 L 10 38 L 15 38 M 33 38 L 38 38 L 38 33"
                      fill="none"
                      stroke="#eef7ff"
                      strokeWidth="1.2"
                      opacity={tgt.locked ? '0.9' : '0.45'}
                    />
                    {tgt.locked && <circle cx="24" cy="24" r="2.6" fill={color} />}
                  </svg>
                </div>
                <div
                  className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap font-mono-hud text-[8.5px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#050c1b]/80 border"
                  style={{
                    color: tgt.locked ? '#ffe4e9' : '#bae6fd',
                    borderColor: `${color}80`,
                  }}
                >
                  {tgt.locked ? 'LOCK' : `${Math.round(tgt.progress * 100)}%`} · {tgt.label.slice(0, 9)} · {tgt.distMeters}M
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 lg:p-5">
        {/* Top Perimeter Row */}
        <div className="flex flex-col gap-1.5 sm:gap-2">
          <div className="flex items-start justify-between gap-2">
            {/* Top-Left: Hull Vitality Sockets & Campaign Level/Wave */}
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="glass-hud rounded-xl px-3 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-4">
                <div>
                  <div className="text-[9px] sm:text-[10px] font-mono-hud uppercase tracking-widest text-[#8ab4de]">
                    HULL
                  </div>
                  <div
                    className="flex items-center gap-0.5 sm:gap-1 mt-0.5"
                    aria-label={`Hull ${hud.hp} of ${hud.maxHp}`}
                  >
                    {Array.from({ length: Math.min(12, hud.maxHp) }).map((_, idx) => {
                      const scaledHp = hud.maxHp > 12 ? Math.ceil((hud.hp / hud.maxHp) * 12) : hud.hp;
                      const state = idx < scaledHp ? (hud.hp <= 2 ? 'damaged' : 'full') : 'empty';
                      return <HullPipIcon key={idx} state={state} />;
                    })}
                  </div>
                </div>

                <div className="h-6 sm:h-7 w-px bg-sky-300/20" />

                <div className="whitespace-nowrap">
                  <div className="text-[9px] sm:text-[10px] font-mono-hud uppercase tracking-widest text-[#8ab4de]">
                    LVL {hud.level} · <span className="hidden sm:inline">WAVE</span>
                    <span className="sm:hidden">W</span>
                  </div>
                  <div className="hud-numeral text-base sm:text-lg leading-none font-bold text-[#eef7ff]">
                    {hud.wave}
                    <span className="text-[11px] sm:text-xs text-[#7c9ec2] font-normal">
                      /{hud.totalWaves}
                    </span>
                  </div>
                </div>
              </div>

              {/* Overdrive + Live Power-Up Strip */}
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onActivateOverdrive();
                  }}
                  disabled={!overdriveReady}
                  aria-label="Activate Overdrive"
                  className={`pointer-events-auto glass-hud rounded-lg px-2.5 py-1 sm:py-1.5 flex items-center gap-1.5 text-[10px] sm:text-xs font-mono-hud transition-colors ${
                    overdriveReady
                      ? 'cursor-pointer bg-[#3b1b6b]/70 border-[#c084fc]/70 text-[#f3e8ff] hover:bg-[#4c2288]/80'
                      : 'text-[#89a9cc]'
                  }`}
                >
                  <OverdriveBoltIcon />
                  <span>
                    {hud.buffs.overdriveActiveSec > 0
                      ? `OVERDRIVE ${hud.buffs.overdriveActiveSec.toFixed(1)}s`
                      : overdriveReady
                        ? `OVERDRIVE [${formatKeyCodeLabel(hud.keyBindings.overdrive)}]`
                        : `CHARGE ${Math.round(hud.buffs.overdriveCharge)}%`}
                  </span>
                </button>

                {/* Homing Seeker Missile Lock & Launch Trigger Pill */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="missile-launch-btn"
                  disabled={!missilesReady}
                  aria-label={`Launch Homing Missile (${hud.missiles.ammo} of ${hud.missiles.maxAmmo}, ${hud.missiles.lockedCount > 0 ? 'target locked' : 'scanning'})`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onLaunchMissiles();
                  }}
                  className={`pointer-events-auto glass-hud rounded-lg px-2.5 py-1 sm:py-1.5 flex items-center gap-1.5 text-[10px] sm:text-xs font-mono-hud transition-colors ${
                    hud.missiles.painting
                      ? 'cursor-pointer border-[#ff4d6d]/90 bg-[#3a0d1b]/80 text-[#ffd6df]'
                      : missilesReady && hud.missiles.lockedCount > 0
                        ? 'cursor-pointer border-[#ff6b85]/70 bg-[#2b0e19]/65 text-[#ffe1e7] hover:bg-[#3e1323]/80'
                        : missilesReady
                          ? 'cursor-pointer border-[#ff8a2b]/50 text-[#ffd4b0] hover:bg-white/10'
                          : 'text-[#89a9cc]'
                  }`}
                >
                  <MissileLockIcon active={missilesReady && hud.missiles.lockedCount > 0} />
                  <span className="font-bold">
                    MSL {hud.missiles.ammo}/{hud.missiles.maxAmmo}
                  </span>
                  {hud.missiles.lockedCount > 0 && (
                    <span className="text-[9.5px] font-bold text-[#ff758f]">
                      LOCKED
                    </span>
                  )}
                  <span className="text-[9px] opacity-75">
                    [{formatKeyCodeLabel(hud.keyBindings.missileLock)}]
                  </span>
                </button>

                {hud.buffs.shieldCharges > 0 && (
                  <div className="glass-hud rounded-lg border-[#38bdf8]/45 px-2 py-1 flex items-center gap-1 text-[10px] sm:text-xs font-mono-hud text-[#9ee8ff]">
                    <ShieldHexIcon />
                    <span>×{hud.buffs.shieldCharges}</span>
                  </div>
                )}

                {hud.buffs.rapidFireSec > 0 && (
                  <div className="glass-hud rounded-lg border-[#00e5ff]/45 px-2 py-1 text-[10px] sm:text-xs font-mono-hud text-[#7ceeff]">
                    RAPID {hud.buffs.rapidFireSec.toFixed(1)}s
                  </div>
                )}

                {hud.upgrades.laserBeam > 0 && (
                  <div
                    className={`glass-hud rounded-lg px-2 py-1 text-[10px] sm:text-xs font-mono-hud font-bold transition-colors ${
                      hud.buffs.laserBeamActive
                        ? 'border-[#e879f9]/75 text-[#f5d0fe] bg-[#361458]/60'
                        : 'border-[#00e5ff]/45 text-[#7ceeff]'
                    }`}
                  >
                    LASER LV{hud.upgrades.laserBeam}
                    {hud.buffs.laserBeamActive ? ' · FIRING' : ''}
                  </div>
                )}

                {hud.buffs.tripleSpreadSec > 0 && (
                  <div className="glass-hud rounded-lg border-[#ff8a2b]/55 px-2 py-1 text-[10px] sm:text-xs font-mono-hud text-[#ffb366]">
                    SPREAD {hud.buffs.tripleSpreadSec.toFixed(1)}s
                  </div>
                )}

                {/* Autonomous Wingmen Squadron Command & Live Status Pill */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="wingman-formation-btn"
                  aria-label={`Cycle Wingmen Formation (Current: ${hud.wingmen.formationLabel})`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCycleWingmanFormation();
                  }}
                  className="pointer-events-auto glass-hud rounded-lg cursor-pointer hover:bg-white/10 px-2.5 py-1 sm:py-1.5 flex items-center gap-2 text-[10px] sm:text-xs font-mono-hud transition-colors"
                  style={{ borderColor: `${formationAccent}66` }}
                >
                  <WingmanChevronIcon color={formationAccent} />
                  <span className="font-bold tracking-wider" style={{ color: formationAccent }}>
                    WING · {hud.wingmen.formationLabel}
                  </span>
                  <span className="text-[9px] text-[#89a9cc]">
                    [{formatKeyCodeLabel(hud.keyBindings.wingmanOrder)}]
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 pl-1.5 border-l border-sky-300/20">
                    {hud.wingmen.units.map((u) => {
                      const hpPct = Math.round((u.hp / Math.max(1, u.maxHp)) * 100);
                      return (
                        <span key={u.id} className="inline-flex items-center gap-1">
                          <span className="text-[9px] font-bold" style={{ color: u.accentHex }}>
                            {u.shortCode}
                          </span>
                          {u.status === 'respawning' ? (
                            <span className="text-[9px] text-[#ffb366]">{u.respawnSec.toFixed(0)}s</span>
                          ) : (
                            <span className="w-5 h-1.5 rounded-full bg-slate-900/80 overflow-hidden inline-block">
                              <span
                                className="block h-full transition-[width] duration-150"
                                style={{
                                  width: `${hpPct}%`,
                                  backgroundColor: u.accentHex,
                                }}
                              />
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </span>
                </button>
              </div>
            </div>

            {/* Top-Center: Desktop Score, Credits, Boss Bar & Live Asteroid Proximity Alarm */}
            <div className="hidden md:flex flex-col items-center gap-1.5">
              <div className="glass-hud rounded-xl px-5 py-1.5 flex items-baseline gap-4">
                <div className="text-center">
                  <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#8ab4de]">
                    SCORE
                  </div>
                  <div
                    className="hud-numeral text-2xl sm:text-3xl leading-none font-extrabold text-[#eef7ff]"
                    data-testid="hud-score"
                  >
                    {hud.score.toLocaleString()}
                  </div>
                </div>
                <div className="text-center border-l border-sky-300/20 pl-3.5">
                  <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#ffb366]">
                    CREDITS
                  </div>
                  <div className="hud-numeral text-lg leading-none font-bold text-[#ffd09e]">
                    {hud.credits.toLocaleString()}
                  </div>
                </div>
                <div className="text-center border-l border-sky-300/20 pl-3.5">
                  <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#6ee7b7]">
                    TIME
                  </div>
                  <div className="hud-numeral text-lg leading-none font-bold text-[#c2ecff]">
                    {formatSurvivalTime(hud.cockpit.survivalSeconds)}
                  </div>
                </div>
                {hud.combo > 1 && (
                  <div className="text-center border-l border-sky-300/20 pl-3.5">
                    <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#d8b4fe]">
                      COMBO
                    </div>
                    <div className="hud-numeral text-lg leading-none font-bold text-[#f3e8ff]">
                      ×{hud.combo}
                    </div>
                  </div>
                )}
              </div>

              {hud.bossActive && (
                <div className="w-72 lg:w-80 glass-hud rounded-xl border-[#ff4d6d]/60 bg-[#220a18]/65 px-3.5 py-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-hud uppercase tracking-wider text-[#ffb0be] mb-1">
                    <span>
                      {hud.bossName} · P{hud.bossPhase}
                    </span>
                    <span>{Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#ff4d6d] to-[#ff8a2b] transition-[width] duration-150"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Live Asteroid Proximity Alarm with Distance, Closing Velocity, ETA & Bearing */}
              {asteroidAlert && (
                <div
                  data-testid="asteroid-proximity-alarm"
                  role="alert"
                  className={`w-[344px] lg:w-[388px] glass-hud rounded-xl px-3.5 py-2 transition-colors ${
                    isCriticalAsteroid
                      ? 'border-[#ff4d6d]/85 bg-[#2d0914]/78 shadow-[0_0_24px_rgba(255,77,109,0.34)]'
                      : 'border-[#ff9f43]/75 bg-[#271408]/72 shadow-[0_0_18px_rgba(255,159,67,0.24)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-mono-hud text-[10px] font-extrabold uppercase tracking-wider">
                      <HazardAlertIcon critical={isCriticalAsteroid} />
                      <span className={isCriticalAsteroid ? 'text-[#ff9eb0] animate-pulse' : 'text-[#ffd09e]'}>
                        {isCriticalAsteroid ? 'ASTEROID IMPACT ALARM' : 'ASTEROID PROXIMITY ALERT'}
                      </span>
                    </div>
                    <span
                      className={`font-mono-hud text-[10px] font-bold uppercase tracking-wider ${
                        isCriticalAsteroid ? 'text-[#ff6b85]' : 'text-[#ffb366]'
                      }`}
                    >
                      {asteroidAlert.bearing}
                    </span>
                  </div>

                  <div className="mt-1.5 grid grid-cols-3 gap-2 font-mono-hud text-center">
                    <div className="rounded-lg bg-black/35 px-2 py-1 border border-white/10">
                      <div className="text-[8.5px] uppercase tracking-wider text-[#9bb9db]">DISTANCE</div>
                      <div
                        data-testid="asteroid-alarm-distance"
                        className={`hud-numeral text-sm font-extrabold leading-tight ${
                          isCriticalAsteroid ? 'text-[#ff758f]' : 'text-[#ffd09e]'
                        }`}
                      >
                        {asteroidAlert.distanceMeters} M
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/35 px-2 py-1 border border-white/10">
                      <div className="text-[8.5px] uppercase tracking-wider text-[#9bb9db]">VELOCITY</div>
                      <div
                        data-testid="asteroid-alarm-velocity"
                        className="hud-numeral text-sm font-extrabold leading-tight text-[#fff1e6]"
                      >
                        {asteroidAlert.velocityKps.toFixed(1)} KM/S
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/35 px-2 py-1 border border-white/10">
                      <div className="text-[8.5px] uppercase tracking-wider text-[#9bb9db]">ETA</div>
                      <div className="hud-numeral text-sm font-extrabold leading-tight text-[#ffb366]">
                        {asteroidAlert.etaSeconds.toFixed(1)}s
                      </div>
                    </div>
                  </div>

                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-75 ${
                        isCriticalAsteroid
                          ? 'bg-gradient-to-r from-[#ff8a2b] via-[#ff4d6d] to-[#ff1e4d]'
                          : 'bg-gradient-to-r from-[#fbbf24] to-[#ff7a2b]'
                      }`}
                      style={{ width: `${Math.round(asteroidAlert.urgency * 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right: Cockpit Toggle + Utility Buttons (No AI Boxes While Driving) */}
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <div className="relative flex items-center gap-1 sm:gap-1.5 pointer-events-auto">
                {/* Optional First-Person 3D Holographic Cockpit Camera Toggle */}
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="toggle-cockpit-btn"
                  aria-label={isCockpit ? 'Switch to Chase Camera View' : 'Switch to 3D Cockpit Camera View'}
                  aria-pressed={isCockpit}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleCameraMode();
                  }}
                  className={`glass-hud rounded-lg cursor-pointer h-8 sm:h-9 px-2.5 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono-hud font-bold uppercase tracking-wider transition-colors ${
                    isCockpit
                      ? 'border-[#38bdf8]/75 bg-[#0c2d52]/75 text-[#c8f0ff]'
                      : 'text-[#b7d4f2] hover:bg-white/10'
                  }`}
                >
                  <CockpitVisorIcon active={isCockpit} />
                  <span className="hidden sm:inline">{isCockpit ? 'COCKPIT' : 'CHASE'}</span>
                  <span className="text-[9px] opacity-70">[{formatKeyCodeLabel(hud.keyBindings.cockpit)}]</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Audio mixer controls"
                  aria-expanded={audioDrawerOpen}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setAudioDrawerOpen((prev) => !prev);
                  }}
                  className={`glass-hud rounded-lg cursor-pointer w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center transition-colors ${
                    audioDrawerOpen ? 'border-[#38bdf8]/75 bg-[#0e2d52]/75' : 'hover:bg-white/10'
                  }`}
                >
                  <SoundIcon muted={hud.muted} />
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Pause game"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  className="glass-hud rounded-lg cursor-pointer hover:bg-white/10 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center transition-colors"
                >
                  <PauseIcon />
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Restart level"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="glass-hud rounded-lg cursor-pointer hover:bg-white/10 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center transition-colors"
                >
                  <RestartIcon />
                </button>

                {/* Floating Glass Adaptive Soundtrack & SFX Mixer */}
                {audioDrawerOpen && (
                  <div className="absolute right-0 top-full mt-2 z-30 pointer-events-auto w-64 sm:w-72 max-w-[calc(100vw-1.25rem)] glass-modal rounded-xl p-3.5 text-xs">
                    <div className="flex items-center justify-between text-[10px] font-mono-hud uppercase tracking-widest text-[#8ab4de] pb-2 border-b border-sky-300/15">
                      <span>ADAPTIVE AUDIO</span>
                      <span className="text-[#38bdf8]">{MUSIC_MOOD_LABELS[hud.audio.currentMood]}</span>
                    </div>

                    <div className="mt-3 space-y-3 font-mono-hud">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#b4d3f2]">SOUNDTRACK</span>
                        <button
                          type="button"
                          onClick={() => onSetMusicEnabled(!hud.audio.musicEnabled)}
                          className={`cursor-pointer rounded-md px-2.5 py-0.5 text-[10px] font-bold border transition-colors ${
                            hud.audio.musicEnabled
                              ? 'bg-[#38bdf8] text-[#040712] border-[#38bdf8]'
                              : 'bg-white/5 text-[#88a8cc] border-sky-300/20'
                          }`}
                        >
                          {hud.audio.musicEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <label className="block">
                        <div className="flex justify-between text-[10px] text-[#8ab4de] mb-1">
                          <span>MUSIC VOLUME</span>
                          <span className="text-[#eef7ff]">{Math.round(hud.audio.musicVolume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audio.musicVolume * 100)}
                          onChange={(e) => onSetMusicVolume(Number(e.target.value) / 100)}
                          className="w-full accent-[#38bdf8] cursor-pointer"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between text-[10px] text-[#8ab4de] mb-1">
                          <span>SFX VOLUME</span>
                          <span className="text-[#eef7ff]">{Math.round(hud.audio.sfxVolume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(hud.audio.sfxVolume * 100)}
                          onChange={(e) => onSetSfxVolume(Number(e.target.value) / 100)}
                          className="w-full accent-[#ff8a2b] cursor-pointer"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={onToggleMute}
                        className="glass-card rounded-lg w-full cursor-pointer py-1.5 text-[11px] font-bold hover:bg-white/10 text-[#eef7ff] transition-colors"
                      >
                        {hud.muted
                          ? `UNMUTE ALL AUDIO [${formatKeyCodeLabel(hud.keyBindings.mute)}]`
                          : `MUTE ALL AUDIO [${formatKeyCodeLabel(hud.keyBindings.mute)}]`}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Compact Score, Boss & Asteroid Proximity Alarm Strip (< md only) */}
          <div className="flex md:hidden flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="glass-hud rounded-lg px-3 py-1 flex items-baseline gap-2.5">
                <span className="text-[9px] font-mono-hud uppercase tracking-widest text-[#8ab4de]">
                  SCORE
                </span>
                <span className="hud-numeral text-base font-extrabold text-[#eef7ff]">
                  {hud.score.toLocaleString()}
                </span>
                <span className="text-[10px] font-mono-hud text-[#ffd09e]">
                  {hud.credits.toLocaleString()} CR
                </span>
              </div>
              {hud.bossActive && (
                <div className="flex-1 glass-hud rounded-lg border-[#ff4d6d]/60 bg-[#220a18]/65 px-2.5 py-1">
                  <div className="flex justify-between text-[9px] font-mono-hud text-[#ffb0be] mb-0.5">
                    <span>BOSS P{hud.bossPhase}</span>
                    <span>{Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
                    <div
                      className="h-full bg-[#ff4d6d]"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {asteroidAlert && (
              <div
                role="alert"
                className={`glass-hud rounded-lg px-3 py-1.5 flex items-center justify-between gap-2 font-mono-hud text-[10px] ${
                  isCriticalAsteroid
                    ? 'border-[#ff4d6d]/85 bg-[#2d0914]/78 text-[#ff9eb0]'
                    : 'border-[#ff9f43]/75 bg-[#271408]/72 text-[#ffd09e]'
                }`}
              >
                <span className="flex items-center gap-1.5 font-bold uppercase">
                  <HazardAlertIcon critical={isCriticalAsteroid} />
                  <span>ASTEROID {asteroidAlert.bearing}</span>
                </span>
                <span className="font-bold text-[#eef7ff]">
                  {asteroidAlert.distanceMeters}M · {asteroidAlert.velocityKps.toFixed(1)} KM/S
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Row: Mobile Touch Controls Only (Clean Unobstructed Viewport) */}
        <div className={`flex flex-col gap-2 ${isCockpit ? 'md:items-center md:pb-14' : ''}`}>
          <div className="flex md:hidden items-center justify-between gap-3 pointer-events-auto pb-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Move Left"
                onPointerDown={() => onTouchMove(-1)}
                onPointerUp={() => onTouchMove(0)}
                onPointerLeave={() => onTouchMove(0)}
                onPointerCancel={() => onTouchMove(0)}
                className="glass-hud rounded-xl w-14 h-12 text-[#eef7ff] font-display font-bold text-lg active:bg-[#38bdf8] active:text-[#040712]"
              >
                ◀
              </button>
              <button
                type="button"
                aria-label="Move Right"
                onPointerDown={() => onTouchMove(1)}
                onPointerUp={() => onTouchMove(0)}
                onPointerLeave={() => onTouchMove(0)}
                onPointerCancel={() => onTouchMove(0)}
                className="glass-hud rounded-xl w-14 h-12 text-[#eef7ff] font-display font-bold text-lg active:bg-[#38bdf8] active:text-[#040712]"
              >
                ▶
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Launch Homing Missiles"
                disabled={!missilesReady}
                onClick={onLaunchMissiles}
                className={`glass-hud rounded-xl px-3.5 h-12 font-display font-bold text-xs tracking-wider ${
                  missilesReady
                    ? 'border-[#ff6b85]/75 text-[#ffd6df] active:bg-[#ff4d6d] active:text-[#040712]'
                    : 'text-[#7c9ec2] opacity-60'
                }`}
              >
                MSL {hud.missiles.ammo}
              </button>
              <button
                type="button"
                aria-label="Fire Weapons"
                onPointerDown={() => onTouchFire(true)}
                onPointerUp={() => onTouchFire(false)}
                onPointerLeave={() => onTouchFire(false)}
                onPointerCancel={() => onTouchFire(false)}
                className="rounded-xl px-6 h-12 bg-gradient-to-r from-[#ff8a2b] to-[#ff6b2b] text-[#040712] font-display font-bold text-sm tracking-wider shadow-lg active:brightness-110"
              >
                FIRE
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

