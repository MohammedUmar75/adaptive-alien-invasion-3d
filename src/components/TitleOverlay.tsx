import React, { useMemo } from 'react';
import { countClaimableRewards, getTimeUntilDailyResetLabel } from '../game/bounties';
import { getCampaignAct, getCampaignLevel, getPilotLevelFromXp } from '../game/campaign';
import { getShipSpec } from '../game/rules';
import {
  TOTAL_CAMPAIGN_LEVELS,
  TOTAL_SHIPS,
  type BountyBoardState,
  type ShipId,
} from '../game/types';
import { AiCoreIcon, BountyIcon, SoundIcon, StarIcon } from './HudIcons';

interface TitleOverlayProps {
  bestScore: number;
  credits: number;
  pilotXp: number;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  selectedShip: ShipId;
  ownedShipCount: number;
  bountyBoard: BountyBoardState;
  signedInPilotName: string | null;
  muted: boolean;
  onStartCampaign: () => void;
  onOpenCampaignLevels: () => void;
  onOpenStoryArchive: () => void;
  onOpenHangar: () => void;
  onOpenAiLab: () => void;
  onOpenMissionDispatch: () => void;
  onOpenLeaderboard: () => void;
  onOpenControls: () => void;
  onClaimBounty: (contractId: string) => void;
  onToggleMute: () => void;
}

const ControlsKeyIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0" fill="none" aria-hidden="true">
    <rect x="2.5" y="4.5" width="15" height="11" rx="2.5" stroke="#7dd3fc" strokeWidth="1.4" />
    <path
      d="M5.5 8H7.5M9.5 8H11.5M13.5 8H14.5M5.5 11.5H14.5"
      stroke="#bae6fd"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
  </svg>
);

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  bestScore,
  credits,
  pilotXp,
  highestUnlockedLevel,
  levelStars,
  selectedShip,
  ownedShipCount,
  bountyBoard,
  signedInPilotName,
  muted,
  onStartCampaign,
  onOpenCampaignLevels,
  onOpenStoryArchive,
  onOpenHangar,
  onOpenAiLab,
  onOpenMissionDispatch,
  onOpenLeaderboard,
  onOpenControls,
  onClaimBounty,
  onToggleMute,
}) => {
  const activeShip = getShipSpec(selectedShip);
  const nextLevelSpec = getCampaignLevel(highestUnlockedLevel);
  const nextActSpec = getCampaignAct(nextLevelSpec.actNumber);
  const pilotRank = getPilotLevelFromXp(pilotXp);
  const xpPct = Math.min(
    100,
    Math.round((pilotRank.xpIntoLevel / Math.max(1, pilotRank.xpForNextLevel)) * 100),
  );
  const totalStars = Object.values(levelStars).reduce((acc, s) => acc + s, 0);
  const claimableCount = countClaimableRewards(bountyBoard);
  const resetLabel = useMemo(() => getTimeUntilDailyResetLabel(), [bountyBoard.dateKey]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 lg:p-7 gap-3 overflow-hidden">
      {/* Top Frosted Glass Telemetry Header */}
      <header className="flex items-center justify-between gap-3 shrink-0">
        <div className="pointer-events-auto glass-hud rounded-xl px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-hud text-xs">
          <div className="flex items-center gap-2.5">
            <span className="text-[#7dd3fc] font-semibold whitespace-nowrap" data-testid="menu-pilot-rank">
              Pilot Lv. {pilotRank.pilotLevel} · {pilotRank.rankTitle}
            </span>
            <div className="hidden sm:flex items-center gap-2">
              <div className="w-16 h-1.5 rounded-full bg-slate-900/75 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#38bdf8] to-[#7dd3fc]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
              <span className="text-[11px] text-[#93b7de]">
                {pilotRank.xpIntoLevel}/{pilotRank.xpForNextLevel} XP
              </span>
            </div>
          </div>

          <span className="hidden sm:inline h-3.5 w-px bg-sky-300/20" />

          <span className="text-[#ffd09e] font-bold whitespace-nowrap" data-testid="menu-credits">
            {credits.toLocaleString()} CR
          </span>

          <span className="inline-flex items-center gap-1.5 text-[#fcd34d] whitespace-nowrap">
            <StarIcon filled />
            <span>
              {totalStars}/{TOTAL_CAMPAIGN_LEVELS * 3}
            </span>
          </span>

          {bestScore > 0 && (
            <span className="hidden md:inline text-[#a4c5e8] whitespace-nowrap">
              Best <strong className="text-[#eef7ff]">{bestScore.toLocaleString()}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="open-controls-btn"
            onClick={onOpenControls}
            className="pointer-events-auto glass-hud rounded-xl cursor-pointer border-[#38bdf8]/45 hover:bg-white/10 px-3.5 py-2 flex items-center gap-2 font-mono-hud text-xs text-[#cde6ff] transition-colors whitespace-nowrap"
          >
            <ControlsKeyIcon />
            <span>Controls</span>
          </button>

          <button
            type="button"
            data-testid="open-leaderboard-btn"
            onClick={onOpenLeaderboard}
            className="pointer-events-auto glass-hud rounded-xl cursor-pointer border-[#38bdf8]/45 hover:bg-white/10 px-3.5 py-2 flex items-center gap-2 font-mono-hud text-xs text-[#c2ecff] transition-colors whitespace-nowrap"
          >
            <span className="text-[#fbbf24]">★</span>
            <span className="hidden sm:inline">
              {signedInPilotName ? `Rankings · ${signedInPilotName}` : 'Global Leaderboard'}
            </span>
            <span className="sm:hidden">Rankings</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute soundtrack and audio' : 'Mute soundtrack and audio'}
            className="pointer-events-auto glass-hud rounded-xl cursor-pointer hover:bg-white/10 px-3.5 py-2 flex items-center gap-2 font-mono-hud text-xs text-[#cde3fa] transition-colors whitespace-nowrap shrink-0"
          >
            <SoundIcon muted={muted} />
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>
      </header>

      {/* Main Split Command Stage: Left Glass Deck + Right Daily Bounties Dock */}
      <div className="flex-1 flex items-center justify-between gap-6 min-h-0">
        {/* Left Glassmorphic Command Console */}
        <section className="w-full max-w-[404px] max-h-full overflow-y-auto pointer-events-auto glass-panel rounded-2xl p-5 sm:p-6">
          {/* Refined Aerospace Title Lockup */}
          <div className="pb-4 border-b border-sky-300/15">
            <div className="font-mono-hud text-[10px] uppercase tracking-[0.26em] text-[#7dd3fc]/90">
              2150 ORBITAL DEFENSE COMMAND
            </div>
            <h1 className="mt-1.5 font-display uppercase leading-[0.98] tracking-[0.05em]">
              <span className="block text-xl sm:text-2xl font-semibold text-[#e2f1ff] tracking-[0.14em]">
                ADAPTIVE
              </span>
              <span className="block text-[28px] sm:text-[34px] font-extrabold bg-gradient-to-r from-[#f0f9ff] via-[#7dd3fc] to-[#38bdf8] bg-clip-text text-transparent">
                ALIEN INVASION
              </span>
            </h1>
          </div>

          {/* Next Mission Context + Primary Deploy CTA */}
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono-hud text-[#9bc0e6] mb-2.5">
              <span className="truncate">
                {nextActSpec.title} · {nextLevelSpec.sectorCode}
              </span>
              <span className="text-[#ffd09e] shrink-0">
                {nextLevelSpec.waveCount}W · +{nextLevelSpec.clearCreditBonus} CR
              </span>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={onStartCampaign}
              className="w-full rounded-xl cursor-pointer bg-gradient-to-r from-[#38bdf8] via-[#22d3ee] to-[#38bdf8] hover:brightness-110 active:translate-y-px text-[#040915] font-display font-extrabold text-sm tracking-wider px-5 py-3 transition-all shadow-[0_10px_30px_rgba(34,211,238,0.28)] whitespace-nowrap truncate"
            >
              {highestUnlockedLevel > 1
                ? `Continue Level ${highestUnlockedLevel} · ${nextLevelSpec.title}`
                : `Launch Level 1 · ${nextLevelSpec.title}`}
            </button>
          </div>

          {/* Equipped Starfighter Loadout Strip */}
          <div className="mt-3.5 glass-card rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-hud text-[10px] text-[#8ab4de] flex items-center gap-1.5">
                <span>Equipped</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#b8d8f7] truncate">{activeShip.className}</span>
              </div>
              <div className="font-display text-xs sm:text-sm font-bold text-[#eef7ff] truncate mt-0.5">
                #{String(activeShip.index).padStart(3, '0')} {activeShip.name}
              </div>
              <div className="font-mono-hud text-[10px] text-[#95b9de] mt-0.5">
                Hull {activeShip.baseHp} · Shield {activeShip.startingShields} · DMG +{activeShip.damageBonus}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenHangar}
              className="rounded-lg cursor-pointer px-3 py-1.5 bg-white/8 hover:bg-white/15 border border-[#ff8a2b]/55 text-[11px] font-mono-hud font-semibold text-[#ffd09e] transition-colors whitespace-nowrap shrink-0"
            >
              Swap
            </button>
          </div>

          {/* Glass Navigation Grid */}
          <nav aria-label="Main menu sections" className="mt-3.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenCampaignLevels}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 hover:border-[#38bdf8]/55 px-3 py-2.5 text-left transition-colors"
            >
              <div className="font-mono-hud text-[10px] text-[#7dd3fc]">
                Act {nextLevelSpec.actNumber} · 30 Levels
              </div>
              <div className="font-display text-xs font-bold text-[#eef7ff] mt-0.5 whitespace-nowrap">
                Campaign ({highestUnlockedLevel}/{TOTAL_CAMPAIGN_LEVELS})
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenHangar}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 hover:border-[#ff8a2b]/55 px-3 py-2.5 text-left transition-colors"
            >
              <div className="font-mono-hud text-[10px] text-[#ffd09e]">
                100 Ships · Studio
              </div>
              <div className="font-display text-xs font-bold text-[#eef7ff] mt-0.5 whitespace-nowrap">
                Hangar ({ownedShipCount}/{TOTAL_SHIPS})
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenStoryArchive}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 hover:border-[#c084fc]/55 px-3 py-2.5 text-left transition-colors"
            >
              <div className="font-mono-hud text-[10px] text-[#d8b4fe]">
                6-Act Chronicle
              </div>
              <div className="font-display text-xs font-bold text-[#eef7ff] mt-0.5 whitespace-nowrap">
                Story Archive
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenAiLab}
              className="glass-card rounded-xl cursor-pointer hover:bg-white/10 hover:border-[#ff8a2b]/55 px-3 py-2.5 text-left transition-colors"
            >
              <div className="font-mono-hud text-[10px] text-[#ffb366] flex items-center gap-1">
                <AiCoreIcon />
                <span>Neural AI</span>
              </div>
              <div className="font-display text-xs font-bold text-[#eef7ff] mt-0.5 whitespace-nowrap">
                ALIEN CORE Lab
              </div>
            </button>
          </nav>

          {/* Compact Mission Dispatch Trigger for Mobile / Tablet (< lg) */}
          <div className="mt-2.5 lg:hidden">
            <button
              type="button"
              onClick={onOpenMissionDispatch}
              className="w-full glass-card rounded-xl cursor-pointer border-[#34d399]/50 hover:bg-white/10 px-3.5 py-2 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-center gap-2 font-display text-xs font-bold text-[#eef7ff] truncate">
                <BountyIcon />
                <span>Daily Bounties &amp; Dispatch</span>
              </span>
              <span className="font-mono-hud text-[10px] text-[#6ee7b7] font-semibold shrink-0">
                {claimableCount > 0 ? `${claimableCount} Ready` : resetLabel}
              </span>
            </button>
          </div>
        </section>

        {/* Right Side Column (Desktop lg+): Clean Daily Bounties Glass Dock */}
        <aside
          aria-label="Daily bounties and mission dispatch"
          className="hidden lg:flex flex-col self-start w-[312px] max-h-full overflow-y-auto pointer-events-auto glass-panel rounded-2xl p-4"
        >
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-sky-300/15">
            <div>
              <div className="flex items-center gap-1.5 font-mono-hud text-[11px] text-[#6ee7b7] font-semibold">
                <BountyIcon />
                <span>Daily Bounties</span>
              </div>
              <div className="font-mono-hud text-[10px] text-[#8cb2d9] mt-0.5">
                Resets {resetLabel} · Streak {bountyBoard.dailyStreak}d
              </div>
            </div>

            {claimableCount > 0 && (
              <span
                className="font-mono-hud text-[11px] font-bold text-[#6ee7b7] whitespace-nowrap shrink-0"
                data-testid="menu-claimable-count"
              >
                {claimableCount} Ready
              </span>
            )}
          </div>

          <div className="mt-2.5 space-y-2">
            {bountyBoard.dailyBounties.map((bounty) => {
              const pct = Math.min(
                100,
                Math.round((bounty.progress / Math.max(1, bounty.target)) * 100),
              );
              const completed = bounty.progress >= bounty.target;
              const canClaim = completed && !bounty.claimed;

              return (
                <div
                  key={bounty.id}
                  className={`glass-card rounded-xl px-3 py-2.5 transition-colors ${
                    canClaim ? 'border-[#34d399]/65 bg-[#0c312b]/50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold text-[#eef7ff] truncate">
                        {bounty.title}
                      </div>
                      <div className="font-mono-hud text-[10px] text-[#98bce0]">
                        +{bounty.creditReward} CR · +{bounty.xpReward} XP
                      </div>
                    </div>

                    {canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimBounty(bounty.id)}
                        className="rounded-lg cursor-pointer px-2.5 py-1 bg-[#34d399] hover:bg-[#6ee7b7] text-[#041411] font-display font-bold text-[10px] tracking-wide transition-colors whitespace-nowrap shrink-0"
                      >
                        Claim
                      </button>
                    ) : bounty.claimed ? (
                      <span className="font-mono-hud text-[10px] text-[#6ee7b7] font-semibold shrink-0">
                        Claimed
                      </span>
                    ) : (
                      <span className="font-mono-hud text-[10px] text-[#b4d2f0] shrink-0">
                        {bounty.progress}/{bounty.target}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 h-1 w-full rounded-full bg-slate-900/75 overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        completed ? 'bg-[#34d399]' : 'bg-[#38bdf8]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenMissionDispatch}
            className="mt-3 glass-card rounded-xl w-full cursor-pointer py-2 px-3 hover:bg-white/10 border-[#38bdf8]/45 font-mono-hud text-[11px] font-semibold text-[#eef7ff] transition-colors whitespace-nowrap"
          >
            {claimableCount > 0
              ? `Mission Dispatch (${claimableCount} Ready)`
              : 'Open Mission Dispatch'}
          </button>
        </aside>
      </div>
    </div>
  );
};

