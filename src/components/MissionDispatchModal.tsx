import React, { useMemo, useState } from 'react';
import {
  countClaimableRewards,
  DAILY_SWEEP_BONUS_CREDITS,
  DAILY_SWEEP_BONUS_XP,
  getTimeUntilDailyResetLabel,
  isDailySweepReady,
} from '../game/bounties';
import { getPilotLevelFromXp } from '../game/campaign';
import type { BountyBoardState } from '../game/types';

interface MissionDispatchModalProps {
  open: boolean;
  bountyBoard: BountyBoardState;
  credits: number;
  pilotXp: number;
  onClaim: (contractId: string) => {
    success: boolean;
    creditsAwarded: number;
    xpAwarded: number;
    claimedTitle: string | null;
  };
  onReroll: (contractId: string) => boolean;
  onDeployCampaign: () => void;
  onClose: () => void;
}

const TIER_META: Record<'standard' | 'elite' | 'priority', { label: string; color: string }> = {
  standard: { label: 'Standard Contract', color: 'text-[#7dd3fc]' },
  elite: { label: 'Elite Contract', color: 'text-[#d8b4fe]' },
  priority: { label: 'Priority Contract', color: 'text-[#ffd09e]' },
};

export const MissionDispatchModal: React.FC<MissionDispatchModalProps> = ({
  open,
  bountyBoard,
  credits,
  pilotXp,
  onClaim,
  onReroll,
  onDeployCampaign,
  onClose,
}) => {
  const [tab, setTab] = useState<'daily' | 'dispatch'>('daily');
  const [claimBanner, setClaimBanner] = useState<{
    title: string;
    credits: number;
    xp: number;
  } | null>(null);

  const resetLabel = useMemo(() => getTimeUntilDailyResetLabel(), [open, bountyBoard.dateKey]);
  const pilotRank = getPilotLevelFromXp(pilotXp);
  const xpPct = Math.min(
    100,
    Math.round((pilotRank.xpIntoLevel / Math.max(1, pilotRank.xpForNextLevel)) * 100),
  );

  if (!open) return null;

  const dailyClaimedCount = bountyBoard.dailyBounties.filter((b) => b.claimed).length;
  const dailyClaimableCount =
    bountyBoard.dailyBounties.filter((b) => !b.claimed && b.progress >= b.target).length +
    (isDailySweepReady(bountyBoard) ? 1 : 0);
  const dispatchClaimableCount = bountyBoard.dispatchMissions.filter(
    (m) => !m.claimed && m.progress >= m.target,
  ).length;
  const totalClaimable = countClaimableRewards(bountyBoard);
  const sweepReady = isDailySweepReady(bountyBoard);

  const handleClaim = (id: string) => {
    const res = onClaim(id);
    if (res.success && res.claimedTitle) {
      setClaimBanner({
        title: res.claimedTitle,
        credits: res.creditsAwarded,
        xp: res.xpAwarded,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 glass-backdrop flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col glass-modal rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-sky-300/15 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono-hud text-xs text-[#8ab4de] flex flex-wrap items-center gap-2">
              <span className="text-[#7dd3fc] font-semibold">Orbital Operations</span>
              <span aria-hidden="true">·</span>
              <span>Resets in {resetLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Streak {bountyBoard.dailyStreak}d</span>
              {totalClaimable > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6ee7b7] font-semibold">
                    {totalClaimable} Ready to Claim
                  </span>
                </>
              )}
            </div>
            <h2
              id="dispatch-modal-title"
              className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff] mt-1 tracking-wide"
            >
              Mission Dispatch &amp; Daily Bounties
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right font-mono-hud">
              <div className="text-xs text-[#8ab4de]">Banked Credits</div>
              <div className="text-base font-bold text-[#ffd09e]" data-testid="dispatch-credits">
                {credits.toLocaleString()} CR
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="glass-card rounded-xl cursor-pointer px-4 py-2 hover:bg-white/10 text-xs font-mono-hud font-semibold text-[#eef7ff] transition-colors whitespace-nowrap shrink-0"
            >
              Close
            </button>
          </div>
        </div>

        {/* Pilot Rank & XP Strip + Segmented View Tabs */}
        <div className="px-5 sm:px-6 py-3 bg-white/[0.03] border-b border-sky-300/15 flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[240px]">
            <div className="flex items-center justify-between text-xs font-mono-hud mb-1.5">
              <span className="text-[#eef7ff] font-semibold">
                Pilot Lv. {pilotRank.pilotLevel} · {pilotRank.rankTitle}
              </span>
              <span className="text-[#8ab4de]" data-testid="dispatch-xp">
                {pilotRank.xpIntoLevel.toLocaleString()} / {pilotRank.xpForNextLevel.toLocaleString()}{' '}
                XP
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38bdf8] to-[#7dd3fc] transition-[width] duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 glass-card rounded-xl">
            <button
              type="button"
              onClick={() => setTab('daily')}
              className={`rounded-lg cursor-pointer px-3.5 py-1.5 text-xs font-mono-hud font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'daily'
                  ? 'bg-[#38bdf8] text-[#040915]'
                  : 'text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              Daily Bounties (3){dailyClaimableCount > 0 ? ` · ${dailyClaimableCount}` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('dispatch')}
              className={`rounded-lg cursor-pointer px-3.5 py-1.5 text-xs font-mono-hud font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === 'dispatch'
                  ? 'bg-[#38bdf8] text-[#040915]'
                  : 'text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              Special Operations (6)
              {dispatchClaimableCount > 0 ? ` · ${dispatchClaimableCount}` : ''}
            </button>
          </div>
        </div>

        {/* Live Claim Feedback Banner */}
        {claimBanner && (
          <div className="mx-5 sm:mx-6 mt-4 rounded-xl px-4 py-2.5 bg-emerald-500/15 border border-[#34d399]/50 flex flex-wrap items-center justify-between gap-2 font-mono-hud text-xs">
            <span className="text-[#d1fae5]">
              Reward claimed for <strong className="text-white">{claimBanner.title}</strong>
            </span>
            <span className="text-[#6ee7b7] font-bold">
              +{claimBanner.credits.toLocaleString()} CR · +{claimBanner.xp.toLocaleString()} XP
            </span>
          </div>
        )}

        {/* Scrollable Contracts Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
          {tab === 'daily' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-hud text-[#9bc0e6]">
                <span>Complete daily combat objectives to earn bonus Credits and Pilot XP.</span>
                <span>
                  Free Contract Swap:{' '}
                  <strong
                    className={
                      bountyBoard.rerollsRemaining > 0 ? 'text-[#7dd3fc]' : 'text-[#6c88ab]'
                    }
                  >
                    {bountyBoard.rerollsRemaining} left today
                  </strong>
                </span>
              </div>

              <div className="space-y-3">
                {bountyBoard.dailyBounties.map((bounty) => {
                  const pct = Math.min(
                    100,
                    Math.round((bounty.progress / Math.max(1, bounty.target)) * 100),
                  );
                  const completed = bounty.progress >= bounty.target;
                  const canClaim = completed && !bounty.claimed;
                  const canReroll =
                    !completed && !bounty.claimed && bountyBoard.rerollsRemaining > 0;
                  const tierInfo = TIER_META[bounty.tier];

                  return (
                    <div
                      key={bounty.id}
                      className={`glass-card rounded-xl p-4 transition-colors ${
                        canClaim
                          ? 'bg-emerald-500/12 border-[#34d399]/65'
                          : bounty.claimed
                            ? 'opacity-65'
                            : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex-1 min-w-[240px]">
                          <div className="flex items-center gap-2 text-xs font-mono-hud">
                            <span className={`font-semibold ${tierInfo.color}`}>
                              {tierInfo.label}
                            </span>
                            <span aria-hidden="true" className="text-[#5d7da3]">
                              ·
                            </span>
                            <span className="text-[#ffd09e] font-semibold">
                              +{bounty.creditReward.toLocaleString()} CR
                            </span>
                            <span aria-hidden="true" className="text-[#5d7da3]">
                              ·
                            </span>
                            <span className="text-[#7dd3fc] font-semibold">
                              +{bounty.xpReward.toLocaleString()} XP
                            </span>
                          </div>

                          <h3 className="font-display text-base font-bold text-[#eef7ff] mt-1">
                            {bounty.title}
                          </h3>
                          <p className="text-sm text-[#b4d2f0] mt-0.5">{bounty.description}</p>

                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs font-mono-hud mb-1">
                              <span className="text-[#8ab4de]">Progress</span>
                              <span
                                className={
                                  completed ? 'text-[#6ee7b7] font-bold' : 'text-[#eef7ff]'
                                }
                              >
                                {bounty.progress.toLocaleString()} /{' '}
                                {bounty.target.toLocaleString()}
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden">
                              <div
                                className={`h-full transition-[width] duration-300 ${
                                  completed ? 'bg-[#34d399]' : 'bg-[#38bdf8]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                          {canClaim ? (
                            <button
                              type="button"
                              onClick={() => handleClaim(bounty.id)}
                              className="rounded-lg cursor-pointer px-4 py-2 bg-[#34d399] hover:bg-[#6ee7b7] text-[#041411] font-display font-bold text-xs tracking-wider transition-colors whitespace-nowrap shrink-0"
                            >
                              Claim Reward
                            </button>
                          ) : bounty.claimed ? (
                            <span className="font-mono-hud text-xs font-semibold text-[#6ee7b7]">
                              Completed &amp; Claimed
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={onDeployCampaign}
                                className="glass-card rounded-lg cursor-pointer px-4 py-2 hover:bg-white/10 border-[#38bdf8]/55 text-xs font-mono-hud font-semibold text-[#eef7ff] transition-colors whitespace-nowrap shrink-0"
                              >
                                Deploy Sortie
                              </button>
                              {canReroll && (
                                <button
                                  type="button"
                                  onClick={() => onReroll(bounty.id)}
                                  className="cursor-pointer px-2.5 py-1 text-xs font-mono-hud text-[#9bc0e6] hover:text-[#7dd3fc] transition-colors whitespace-nowrap shrink-0"
                                >
                                  Swap Contract
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Daily Operations Sweep Bonus */}
              <div
                className={`glass-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 ${
                  sweepReady ? 'bg-amber-500/12 border-[#fbbf24]/65' : ''
                }`}
              >
                <div className="flex-1 min-w-[240px]">
                  <div className="text-xs font-mono-hud text-[#fcd34d] font-semibold">
                    Daily Completion Sweep Bonus · {dailyClaimedCount}/3 Claimed
                  </div>
                  <div className="text-sm text-[#dceeff] mt-0.5">
                    Claim all 3 daily bounties to unlock{' '}
                    <strong className="text-[#ffd09e]">+{DAILY_SWEEP_BONUS_CREDITS} CR</strong>,{' '}
                    <strong className="text-[#7dd3fc]">+{DAILY_SWEEP_BONUS_XP} XP</strong>, and +1
                    Daily Streak.
                  </div>
                </div>

                {bountyBoard.sweepBonusClaimed ? (
                  <span className="font-mono-hud text-xs font-semibold text-[#6ee7b7] whitespace-nowrap shrink-0">
                    Sweep Claimed Today
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!sweepReady}
                    onClick={() => handleClaim('__DAILY_SWEEP__')}
                    className={`rounded-lg px-4 py-2 font-display font-bold text-xs tracking-wider transition-colors whitespace-nowrap shrink-0 ${
                      sweepReady
                        ? 'cursor-pointer bg-[#fbbf24] hover:bg-[#fcd34d] text-[#090d16]'
                        : 'bg-white/5 text-[#6884a6] cursor-not-allowed'
                    }`}
                  >
                    {sweepReady ? 'Claim Sweep Bonus' : `Complete ${3 - dailyClaimedCount} More`}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bountyBoard.dispatchMissions.map((mission) => {
                const pct = Math.min(
                  100,
                  Math.round((mission.progress / Math.max(1, mission.target)) * 100),
                );
                const completed = mission.progress >= mission.target;
                const canClaim = completed && !mission.claimed;

                return (
                  <div
                    key={mission.id}
                    className={`glass-card rounded-xl p-4 flex flex-col justify-between gap-3 ${
                      canClaim
                        ? 'bg-emerald-500/12 border-[#34d399]/65'
                        : mission.claimed
                          ? 'opacity-65'
                          : ''
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono-hud">
                        <span className="text-[#7dd3fc] font-semibold">
                          {mission.code} · {mission.sectorTag}
                        </span>
                        <span className="text-[#ffd09e] font-semibold">
                          +{mission.creditReward.toLocaleString()} CR · +{mission.xpReward} XP
                        </span>
                      </div>

                      <h3 className="font-display text-sm sm:text-base font-bold text-[#eef7ff] mt-1.5">
                        {mission.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#b4d2f0] mt-0.5 leading-snug">
                        {mission.description}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-mono-hud mb-1">
                        <span className="text-[#8ab4de]">Operation Progress</span>
                        <span
                          className={completed ? 'text-[#6ee7b7] font-bold' : 'text-[#eef7ff]'}
                        >
                          {mission.progress.toLocaleString()} / {mission.target.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-900/75 overflow-hidden mb-3">
                        <div
                          className={`h-full transition-[width] duration-300 ${
                            completed ? 'bg-[#34d399]' : 'bg-[#ff8a2b]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {canClaim ? (
                        <button
                          type="button"
                          onClick={() => handleClaim(mission.id)}
                          className="rounded-lg w-full cursor-pointer py-2 bg-[#34d399] hover:bg-[#6ee7b7] text-[#041411] font-display font-bold text-xs tracking-wider transition-colors"
                        >
                          Claim Operation Reward
                        </button>
                      ) : mission.claimed ? (
                        <div className="text-center font-mono-hud text-xs font-semibold text-[#6ee7b7] py-1">
                          Operation Completed
                        </div>
                      ) : (
                        <div className="text-right font-mono-hud text-xs text-[#8ab4de]">
                          In Progress ({pct}%)
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
