import React, { useState } from 'react';
import { NANO_BANANA_ASSETS } from '../game/assets';
import { getCampaignLevel } from '../game/campaign';
import {
  getShipSpec,
  getUpgradeCost,
  ORDNANCE_COSTS,
  UPGRADE_MAX_LEVEL,
} from '../game/rules';
import {
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_SHIPS,
  type HudSnapshot,
  type OrdnanceKey,
  type RunSummary,
  type ShipCustomization,
  type ShipId,
  type UpgradeLevels,
} from '../game/types';
import { StarIcon } from './HudIcons';
import { ShipCustomizationStudio } from './ShipCustomizationStudio';
import { ShipHangarView } from './ShipHangarView';

const ResilientArtBanner: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = 'h-28' }) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br from-[#0d1c3d] via-[#091229] to-[#1a1038] ${className}`}
    >
      {!failed && (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-center opacity-85"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#071126] via-[#071126]/45 to-transparent pointer-events-none" />
    </div>
  );
};

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onOpenControls: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onOpenControls,
  onRestart,
  onMainMenu,
}) => (
  <div
    className="fixed inset-0 z-30 glass-backdrop flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label="Game Paused"
  >
    <div className="w-full max-w-md glass-modal rounded-2xl overflow-hidden">
      <div className="relative">
        <ResilientArtBanner
          src={NANO_BANANA_ASSETS.spaceNebulaSkybox}
          alt="Deep space orbital nebula backdrop"
          className="h-24"
        />
        <div className="absolute inset-x-0 bottom-0 px-6 pb-3">
          <div className="font-mono-hud text-xs uppercase tracking-widest text-[#7dd3fc]">
            LEVEL {hud.level} · {hud.levelTitle.toUpperCase()}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[#eef7ff]">
            MISSION PAUSED
          </h2>
        </div>
      </div>

      <div className="p-6 pt-4">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="glass-card rounded-xl p-2.5">
            <div className="text-[10px] font-mono-hud text-[#8ab4de]">WAVE</div>
            <div className="hud-numeral text-xl font-bold text-[#eef7ff]">
              {hud.wave}/{hud.totalWaves}
            </div>
          </div>
          <div className="glass-card rounded-xl p-2.5">
            <div className="text-[10px] font-mono-hud text-[#8ab4de]">SCORE</div>
            <div className="hud-numeral text-xl font-bold text-[#38bdf8]">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div className="glass-card rounded-xl p-2.5">
            <div className="text-[10px] font-mono-hud text-[#8ab4de]">HULL</div>
            <div className="hud-numeral text-xl font-bold text-[#6ee7b7]">
              {hud.hp}/{hud.maxHp}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-sm tracking-wider py-3 transition-all"
          >
            RESUME MISSION
          </button>
          <button
            type="button"
            onClick={onOpenControls}
            className="glass-card rounded-xl cursor-pointer border-[#38bdf8]/45 hover:bg-white/10 text-[#c2ecff] font-display font-bold text-xs tracking-wider py-2.5 transition-colors"
          >
            CONTROLS PANEL
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 text-[#eef7ff] font-display font-bold text-xs tracking-wider py-2.5 transition-colors"
            >
              RESTART LEVEL
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 text-[#b4d2f0] font-display font-bold text-xs tracking-wider py-2.5 transition-colors"
            >
              MAIN MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);

interface ShipHangarModalProps {
  open: boolean;
  credits: number;
  selectedShip: ShipId;
  ownedShips: ShipId[];
  shipCustomizations: Record<ShipId, ShipCustomization>;
  onSelectOrBuyShip: (shipId: ShipId) => void;
  onUpdateShipCustomization: (shipId: ShipId, custom: ShipCustomization) => void;
  onResetShipCustomization: (shipId: ShipId) => void;
  onClose: () => void;
}

export const ShipHangarModal: React.FC<ShipHangarModalProps> = ({
  open,
  credits,
  selectedShip,
  ownedShips,
  shipCustomizations,
  onSelectOrBuyShip,
  onUpdateShipCustomization,
  onResetShipCustomization,
  onClose,
}) => {
  const [hangarTab, setHangarTab] = useState<'fleet' | 'studio'>('fleet');
  const [studioShipId, setStudioShipId] = useState<ShipId>(selectedShip);

  if (!open) return null;

  const activeSpec = getShipSpec(selectedShip);
  const customizedCount = Object.keys(shipCustomizations).length;

  return (
    <div
      className="fixed inset-0 z-40 glass-backdrop flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="100-Ship Orbital Starfighter Hangar"
    >
      <div className="w-full max-w-5xl glass-modal rounded-2xl p-4 sm:p-6 max-h-[92vh] flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-sky-300/15 shrink-0">
          <div>
            <div className="font-mono-hud text-[11px] uppercase tracking-widest text-[#7dd3fc]">
              EARTH ORBITAL FLEET · {ownedShips.length}/{TOTAL_SHIPS} OWNED · ACTIVE: {activeSpec.name}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff] mt-0.5">
              STARFIGHTER HANGAR &amp; LIVERY STUDIO
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#ffb366]">
                BANKED CREDITS
              </div>
              <div className="hud-numeral text-xl sm:text-2xl font-bold text-[#ffd09e]">
                {credits.toLocaleString()} CR
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-xs tracking-wider px-4 py-2 transition-all"
            >
              DONE
            </button>
          </div>
        </div>

        {/* Hangar Navigation Tabs */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-300/15 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHangarTab('fleet')}
              className={`rounded-lg cursor-pointer px-4 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                hangarTab === 'fleet'
                  ? 'bg-[#38bdf8] text-[#040915]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              100-SHIP FLEET ({ownedShips.length}/{TOTAL_SHIPS})
            </button>
            <button
              type="button"
              onClick={() => {
                setStudioShipId((prev) => (ownedShips.includes(prev) ? prev : selectedShip));
                setHangarTab('studio');
              }}
              className={`rounded-lg cursor-pointer px-4 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                hangarTab === 'studio'
                  ? 'bg-[#ff8a2b] text-[#040915]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              EMBLEM &amp; DECAL STUDIO{customizedCount > 0 ? ` (${customizedCount})` : ''}
            </button>
          </div>

          <p className="text-[11px] font-mono-hud text-[#95b9de]">
            {hangarTab === 'fleet'
              ? 'Equip or unlock starfighters across 10 engineering tiers.'
              : 'Personalize unlocked starfighters with live 3D paint, emblems, decals, and callsigns.'}
          </p>
        </div>

        <div className="mt-3 overflow-y-auto flex-1 pr-0.5">
          {hangarTab === 'fleet' ? (
            <ShipHangarView
              credits={credits}
              selectedShip={selectedShip}
              ownedShips={ownedShips}
              shipCustomizations={shipCustomizations}
              onSelectOrBuyShip={onSelectOrBuyShip}
              onCustomizeShip={(sid) => {
                setStudioShipId(sid);
                setHangarTab('studio');
              }}
            />
          ) : (
            <ShipCustomizationStudio
              ownedShips={ownedShips}
              selectedShip={selectedShip}
              activeShipId={studioShipId}
              onSelectStudioShip={setStudioShipId}
              onEquipShip={onSelectOrBuyShip}
              shipCustomizations={shipCustomizations}
              onUpdateCustomization={onUpdateShipCustomization}
              onResetCustomization={onResetShipCustomization}
            />
          )}
        </div>
      </div>
    </div>
  );
};

interface ArmoryModalProps {
  hud: HudSnapshot;
  onBuyUpgrade: (key: keyof UpgradeLevels) => void;
  onBuyOrdnance: (key: OrdnanceKey) => void;
  onSelectOrBuyShip: (shipId: ShipId) => void;
  onNextWave: () => void;
}

const UPGRADE_ITEMS: Array<{
  key: keyof UpgradeLevels;
  name: string;
  desc: string;
  featured?: boolean;
}> = [
  {
    key: 'laserBeam',
    name: 'HYPER-ION LASER BEAM',
    desc: 'Unlocks continuous piercing plasma beam (Lv 1+) — higher tiers widen core & scorch DPS',
    featured: true,
  },
  {
    key: 'missilePod',
    name: 'SEEKER MISSILE POD',
    desc: 'Expands homing missile capacity, warhead damage, blast splash radius & reload speed',
    featured: true,
  },
  {
    key: 'wingmen',
    name: 'WINGMAN SQUADRON',
    desc: 'Boosts VIPER-2 & SPECTRE-3 cadence, hull armor, and unlocks twin-linked plasma bolts (Lv 2+)',
  },
  { key: 'fireRate', name: 'PLASMA CAPACITOR', desc: 'Faster railgun fire cadence' },
  { key: 'weaponPower', name: 'RAILGUN OVERCHARGE', desc: 'Higher plasma & laser damage output' },
  { key: 'thrusters', name: 'ION THRUSTERS', desc: 'Sharper lateral strafing agility' },
  { key: 'hull', name: 'AEGIS HULL PLATING', desc: '+1 Max Hull & instant repair' },
  { key: 'shieldCore', name: 'REACTIVE SHIELD MATRIX', desc: 'Regenerating energy shields each wave' },
  { key: 'overdriveAmp', name: 'OVERDRIVE SINGULARITY', desc: 'Faster charge & longer supercharged beam' },
];

const ORDNANCE_ITEMS: Array<{ key: OrdnanceKey; name: string; desc: string; tag: string }> = [
  {
    key: 'hull_patch',
    name: 'NANITE HULL PATCH',
    desc: 'Instantly restore +2 Hull integrity before deploying into the next wave.',
    tag: '+2 HULL',
  },
  {
    key: 'shield_cell',
    name: 'REACTIVE SHIELD CELL',
    desc: 'Load +1 orbital deflector charge to absorb an enemy plasma impact.',
    tag: '+1 SHIELD',
  },
  {
    key: 'overdrive_core',
    name: 'OVERDRIVE CAPACITOR',
    desc: 'Inject +50% Overdrive charge into your piercing hyper-railgun core.',
    tag: '+50% CHARGE',
  },
];

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  hud,
  onBuyUpgrade,
  onBuyOrdnance,
  onSelectOrBuyShip,
  onNextWave,
}) => {
  const [tab, setTab] = useState<'upgrades' | 'ordnance' | 'ships'>('upgrades');
  const levelSpec = getCampaignLevel(hud.level);
  const nextIsBoss = levelSpec.hasActBoss && hud.wave + 1 === hud.totalWaves;

  return (
    <div
      className="fixed inset-0 z-30 glass-backdrop flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Orbital Armory and Hangar"
    >
      <div className="w-full max-w-3xl glass-modal rounded-2xl p-5 sm:p-6 max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="font-mono-hud text-xs uppercase tracking-widest text-[#6ee7b7]">
              LEVEL {hud.level} · WAVE {hud.wave}/{hud.totalWaves} NEUTRALIZED
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff] mt-0.5">
              ORBITAL ARMORY &amp; FLEET HANGAR
            </h2>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono-hud uppercase tracking-widest text-[#ffb366]">
              AVAILABLE CREDITS
            </div>
            <div className="hud-numeral text-xl sm:text-2xl font-bold text-[#ffd09e]">
              {hud.credits.toLocaleString()} CR
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-b border-sky-300/15 pb-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setTab('upgrades')}
            className={`rounded-lg cursor-pointer px-3.5 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
              tab === 'upgrades'
                ? 'bg-[#38bdf8] text-[#040915]'
                : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
            }`}
          >
            UPGRADES ({UPGRADE_ITEMS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ordnance')}
            className={`rounded-lg cursor-pointer px-3.5 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
              tab === 'ordnance'
                ? 'bg-[#c084fc] text-[#040915]'
                : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
            }`}
          >
            ORDNANCE (3)
          </button>
          <button
            type="button"
            onClick={() => setTab('ships')}
            className={`rounded-lg cursor-pointer px-3.5 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
              tab === 'ships'
                ? 'bg-[#ff8a2b] text-[#040915]'
                : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
            }`}
          >
            HANGAR ({hud.ownedShips.length}/{TOTAL_SHIPS})
          </button>
        </div>

        <div className="mt-3.5 overflow-y-auto flex-1 pr-0.5">
          {tab === 'upgrades' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {UPGRADE_ITEMS.map((item) => {
                const level = hud.upgrades[item.key];
                const maxLv = UPGRADE_MAX_LEVEL[item.key];
                const maxed = level >= maxLv;
                const cost = getUpgradeCost(item.key, level);
                const canAfford = !maxed && hud.credits >= cost;

                return (
                  <div
                    key={item.key}
                    className={`glass-card rounded-xl px-3.5 py-3 flex flex-col justify-between gap-2 ${
                      item.featured ? 'sm:col-span-2 border-[#c084fc]/55 bg-[#1b123a]/45' : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="font-display text-xs font-bold text-[#eef7ff]">
                            {item.name}
                          </div>
                          {item.featured && (
                            <span className="font-mono-hud text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#c084fc]/20 border border-[#c084fc]/45 text-[#f3e8ff]">
                              CONTINUOUS BEAM
                            </span>
                          )}
                        </div>
                        <span className="font-mono-hud text-[11px] text-[#7dd3fc]">
                          LV {level}/{maxLv}
                        </span>
                      </div>
                      <div className="text-xs text-[#9bc0e6] mt-0.5">{item.desc}</div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(item.key)}
                      className={`rounded-lg w-full font-mono-hud text-xs font-bold py-1.5 transition-colors ${
                        maxed
                          ? 'bg-emerald-500/15 text-[#6ee7b7] border border-emerald-400/30 cursor-default'
                          : canAfford
                            ? 'cursor-pointer bg-[#ff8a2b] hover:bg-[#ffa85c] text-[#040915]'
                            : 'bg-white/5 text-[#6884a6] cursor-not-allowed'
                      }`}
                    >
                      {maxed ? 'MAXED' : `UPGRADE · ${cost.toLocaleString()} CR`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'ordnance' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ORDNANCE_ITEMS.map((ord) => {
                const cost = ORDNANCE_COSTS[ord.key];
                const atCap =
                  (ord.key === 'hull_patch' && hud.hp >= hud.maxHp) ||
                  (ord.key === 'shield_cell' && hud.buffs.shieldCharges >= 6) ||
                  (ord.key === 'overdrive_core' && hud.buffs.overdriveCharge >= 100);
                const canAfford = !atCap && hud.credits >= cost;

                return (
                  <div
                    key={ord.key}
                    className="glass-card rounded-xl p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="font-mono-hud text-[10px] font-bold text-[#d8b4fe]">
                        {ord.tag}
                      </div>
                      <div className="font-display text-sm font-bold text-[#eef7ff] mt-0.5">
                        {ord.name}
                      </div>
                      <p className="text-xs text-[#9bc0e6] mt-1 leading-snug">{ord.desc}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyOrdnance(ord.key)}
                      className={`rounded-lg w-full font-mono-hud text-xs font-bold py-2 transition-colors ${
                        atCap
                          ? 'bg-emerald-500/15 text-[#6ee7b7] cursor-default'
                          : canAfford
                            ? 'cursor-pointer bg-[#c084fc] hover:bg-[#d8b4fe] text-[#040915]'
                            : 'bg-white/5 text-[#6884a6] cursor-not-allowed'
                      }`}
                    >
                      {atCap ? 'AT CAPACITY' : `BUY · ${cost.toLocaleString()} CR`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'ships' && (
            <ShipHangarView
              credits={hud.credits}
              selectedShip={hud.selectedShip}
              ownedShips={hud.ownedShips}
              shipCustomizations={hud.shipCustomizations}
              onSelectOrBuyShip={onSelectOrBuyShip}
              compact
            />
          )}
        </div>

        <button
          type="button"
          onClick={onNextWave}
          className="mt-4 w-full rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-sm tracking-wider py-3.5 transition-all shrink-0"
        >
          {nextIsBoss
            ? `ENGAGE ACT BOSS: ${levelSpec.bossName}`
            : `DEPLOY WAVE ${hud.wave + 1}/${hud.totalWaves}`}
        </button>
      </div>
    </div>
  );
};

interface EndRunModalProps {
  summary: RunSummary;
  leaderboardSyncStatus?: 'idle' | 'syncing' | 'synced' | 'signed_out';
  onOpenLeaderboard?: () => void;
  onNextLevel?: () => void;
  onRetryLevel: () => void;
  onMainMenu: () => void;
}

export const EndRunModal: React.FC<EndRunModalProps> = ({
  summary,
  leaderboardSyncStatus = 'idle',
  onOpenLeaderboard,
  onNextLevel,
  onRetryLevel,
  onMainMenu,
}) => {
  const isVictory = summary.outcome === 'victory';
  const hasNextLevel = isVictory && summary.levelNumber < TOTAL_CAMPAIGN_LEVELS && Boolean(onNextLevel);
  const mins = Math.floor(summary.survivalTime / 60);
  const secs = summary.survivalTime % 60;
  const survivalLabel = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-30 glass-backdrop flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isVictory ? 'Level Victory' : 'Mission Failed'}
    >
      <div
        className={`w-full max-w-xl glass-modal rounded-2xl overflow-hidden max-h-[92vh] flex flex-col ${
          isVictory ? 'border-[#38bdf8]/55' : 'border-[#ff5a1f]/55'
        }`}
      >
        <div className="relative shrink-0">
          <ResilientArtBanner
            src={
              isVictory
                ? NANO_BANANA_ASSETS.hangarInterceptorArt
                : NANO_BANANA_ASSETS.alienCoreHunterArt
            }
            alt={
              isVictory
                ? 'Earth orbital defense starfighter victorious'
                : 'Alien Core Hunter fleet interception'
            }
            className="h-28 sm:h-32"
          />
          <div className="absolute inset-x-0 bottom-0 px-6 sm:px-7 pb-3 flex items-end justify-between gap-3">
            <div>
              <div
                className={`font-mono-hud text-[11px] uppercase tracking-widest ${
                  isVictory ? 'text-[#7dd3fc]' : 'text-[#ff9266]'
                }`}
              >
                {summary.actTitle} · LEVEL {summary.levelNumber}/{TOTAL_CAMPAIGN_LEVELS}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#eef7ff]">
                {isVictory
                  ? summary.isFinalCampaignClear
                    ? 'CAMPAIGN VICTORY'
                    : `LEVEL ${summary.levelNumber} CLEARED`
                  : 'MISSION FAILED'}
              </h2>
            </div>

            {isVictory && (
              <div className="flex items-center gap-1 glass-hud rounded-lg border-[#fbbf24]/50 px-2.5 py-1.5">
                {[1, 2, 3].map((i) => (
                  <StarIcon key={i} filled={i <= summary.starsEarned} />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-7 pt-3 sm:pt-4 overflow-y-auto">
          <div className="glass-card rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-2 font-mono-hud text-[10px] uppercase tracking-widest text-[#8ab4de]">
              <span>
                {isVictory
                  ? `MISSION DEBRIEF // ${summary.levelTitle}`
                  : `ALIEN CORE INTERCEPT LOG // ${summary.levelTitle}`}
              </span>
              {leaderboardSyncStatus === 'synced' && (
                <span className="text-[#6ee7b7] font-bold">RANK SYNCED</span>
              )}
              {leaderboardSyncStatus === 'syncing' && (
                <span className="text-[#7dd3fc]">SYNCING...</span>
              )}
            </div>
            <p className="mt-1.5 text-xs sm:text-sm text-[#d2e7fa] leading-relaxed">
              {isVictory
                ? summary.storyDebriefing
                : `Intercepted on Wave ${summary.waveReached}/${summary.totalWavesInLevel} while ALIEN CORE executed ${summary.finalStrategyLabel}. Your combat earnings (+${summary.creditsEarned.toLocaleString()} CR & +${summary.xpEarned} XP) have been banked locally.`}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[9px] font-mono-hud text-[#8ab4de]">SCORE</div>
              <div className="hud-numeral text-lg font-bold text-[#38bdf8]">
                {summary.score.toLocaleString()}
              </div>
              <div className="text-[9px] font-mono-hud text-[#7c9ec2]">
                BEST {summary.bestScore.toLocaleString()}
              </div>
            </div>

            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[9px] font-mono-hud text-[#8ab4de]">CREDITS</div>
              <div className="hud-numeral text-lg font-bold text-[#ffd09e]">
                +{summary.creditsEarned.toLocaleString()}
              </div>
              <div className="text-[9px] font-mono-hud text-[#7c9ec2]">BANKED CR</div>
            </div>

            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[9px] font-mono-hud text-[#8ab4de]">SURVIVAL</div>
              <div className="hud-numeral text-lg font-bold text-[#6ee7b7]">
                {survivalLabel}
              </div>
              <div className="text-[9px] font-mono-hud text-[#7c9ec2]">
                +{summary.xpEarned} XP · L{summary.pilotLevel}
              </div>
            </div>

            <div className="glass-card rounded-xl p-2.5">
              <div className="text-[9px] font-mono-hud text-[#8ab4de]">
                {!isVictory && summary.bossHpRemainingPct > 0 ? 'BOSS HP LEFT' : 'ACCURACY'}
              </div>
              <div className="hud-numeral text-lg font-bold text-[#eef7ff]">
                {!isVictory && summary.bossHpRemainingPct > 0
                  ? `${summary.bossHpRemainingPct}%`
                  : `${Math.round(summary.accuracy * 100)}%`}
              </div>
              <div className="text-[9px] font-mono-hud text-[#7c9ec2]">
                {summary.enemiesDefeated} KILLS · {summary.damageTaken} HITS
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {hasNextLevel && onNextLevel ? (
              <button
                type="button"
                data-start="true"
                onClick={onNextLevel}
                className="rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-sm tracking-wider py-3.5 transition-all"
              >
                DEPLOY LEVEL {summary.levelNumber + 1}:{' '}
                {getCampaignLevel(summary.levelNumber + 1).title.toUpperCase()}
              </button>
            ) : (
              <button
                type="button"
                data-start="true"
                onClick={onRetryLevel}
                className="rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-sm tracking-wider py-3.5 transition-all"
              >
                {isVictory ? `REPLAY LEVEL ${summary.levelNumber}` : `RETRY LEVEL ${summary.levelNumber}`}
              </button>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {hasNextLevel && (
                <button
                  type="button"
                  onClick={onRetryLevel}
                  className="glass-card rounded-xl cursor-pointer hover:bg-white/10 text-[#eef7ff] font-display font-bold text-xs tracking-wider py-2.5 transition-colors"
                >
                  REPLAY LVL {summary.levelNumber}
                </button>
              )}
              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className={`glass-card rounded-xl cursor-pointer border-[#38bdf8]/45 hover:bg-white/10 text-[#7dd3fc] font-display font-bold text-xs tracking-wider py-2.5 transition-colors ${
                    hasNextLevel ? '' : 'col-span-1 sm:col-span-2'
                  }`}
                >
                  GLOBAL LEADERBOARD
                </button>
              )}
              <button
                type="button"
                onClick={onMainMenu}
                className={`glass-card rounded-xl cursor-pointer hover:bg-white/10 text-[#b4d2f0] font-display font-bold text-xs tracking-wider py-2.5 transition-colors ${
                  !hasNextLevel && !onOpenLeaderboard ? 'col-span-2 sm:col-span-3' : ''
                }`}
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
