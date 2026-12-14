import type {
  BountyBoardState,
  BountyContract,
  BountyMetric,
  BountyProgressDelta,
  MissionDispatchContract,
} from './types';

interface DailyTemplate {
  key: string;
  tier: 'standard' | 'elite' | 'priority';
  metric: BountyMetric;
  title: string;
  description: (target: number) => string;
  baseTarget: number;
  levelStep: number;
  baseCredits: number;
  baseXp: number;
}

const DAILY_TEMPLATES: DailyTemplate[] = [
  // Standard tier (quick, approachable orbital contracts)
  {
    key: 'hostile_sweep',
    tier: 'standard',
    metric: 'kills',
    title: 'Orbital Patrol Sweep',
    description: (t) => `Destroy ${t} hostile alien spacecraft across any sector.`,
    baseTarget: 12,
    levelStep: 2,
    baseCredits: 220,
    baseXp: 120,
  },
  {
    key: 'hunter_intercept',
    tier: 'standard',
    metric: 'hunter_kills',
    title: 'Hunter Interdiction',
    description: (t) => `Eliminate ${t} adaptive Hunter interceptors before they flank.`,
    baseTarget: 7,
    levelStep: 1,
    baseCredits: 250,
    baseXp: 140,
  },
  {
    key: 'meteor_defense',
    tier: 'standard',
    metric: 'meteors_shattered',
    title: 'Meteor Shield Duty',
    description: (t) => `Shatter ${t} incoming flaming asteroid meteors with your weapons.`,
    baseTarget: 3,
    levelStep: 1,
    baseCredits: 260,
    baseXp: 150,
  },
  {
    key: 'supply_salvage',
    tier: 'standard',
    metric: 'powerups_collected',
    title: 'Tactical Salvage Run',
    description: (t) => `Recover ${t} orbital supply power-ups during active combat.`,
    baseTarget: 3,
    levelStep: 1,
    baseCredits: 210,
    baseXp: 115,
  },

  // Elite tier (mid-difficulty tactical objectives)
  {
    key: 'dodger_purge',
    tier: 'elite',
    metric: 'dodger_kills',
    title: 'Phase-Dodger Suppression',
    description: (t) => `Neutralize ${t} evasive Dodger skirmishers despite side-thruster bursts.`,
    baseTarget: 6,
    levelStep: 1,
    baseCredits: 340,
    baseXp: 185,
  },
  {
    key: 'wave_breaker',
    tier: 'elite',
    metric: 'waves_cleared',
    title: 'Wave Breaker Protocol',
    description: (t) => `Clear ${t} full alien assault waves in campaign missions.`,
    baseTarget: 2,
    levelStep: 1,
    baseCredits: 360,
    baseXp: 210,
  },
  {
    key: 'overdrive_surge',
    tier: 'elite',
    metric: 'overdrives_used',
    title: 'Singularity Overclock',
    description: (t) => `Trigger Overdrive [Q] ${t} times to overwhelm ALIEN CORE defenses.`,
    baseTarget: 2,
    levelStep: 0,
    baseCredits: 320,
    baseXp: 175,
  },
  {
    key: 'score_surge',
    tier: 'elite',
    metric: 'score_earned',
    title: 'Ace Combat Rating',
    description: (t) => `Accumulate ${t.toLocaleString()} combat score across sorties today.`,
    baseTarget: 3500,
    levelStep: 600,
    baseCredits: 350,
    baseXp: 195,
  },

  // Priority tier (high-value command bounties)
  {
    key: 'commander_bounty',
    tier: 'priority',
    metric: 'commander_kills',
    title: 'Command Ship Decapitation',
    description: (t) => `Destroy ${t} alien Commanders or Act Boss Dreadnoughts.`,
    baseTarget: 2,
    levelStep: 1,
    baseCredits: 480,
    baseXp: 270,
  },
  {
    key: 'sector_liberation',
    tier: 'priority',
    metric: 'levels_cleared',
    title: 'Sector Liberation Dispatch',
    description: (t) => `Complete ${t} full campaign mission${t > 1 ? 's' : ''} with victory.`,
    baseTarget: 1,
    levelStep: 0,
    baseCredits: 520,
    baseXp: 300,
  },
  {
    key: 'heavy_extermination',
    tier: 'priority',
    metric: 'kills',
    title: 'High-Threat Extermination',
    description: (t) => `Eliminate ${t} alien combatants in today's operational window.`,
    baseTarget: 28,
    levelStep: 4,
    baseCredits: 460,
    baseXp: 260,
  },
];

export const DAILY_SWEEP_BONUS_CREDITS = 480;
export const DAILY_SWEEP_BONUS_XP = 260;

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeUntilDailyResetLabel(now: Date = new Date()): string {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildContractFromTemplate(
  tpl: DailyTemplate,
  dateKey: string,
  pilotLevel: number,
  salt: number,
): BountyContract {
  const rankTier = Math.max(0, Math.min(8, Math.floor((pilotLevel - 1) / 2)));
  const target = tpl.baseTarget + rankTier * tpl.levelStep;
  const rewardScale = 1 + rankTier * 0.14;
  const creditReward = Math.round((tpl.baseCredits * rewardScale) / 10) * 10;
  const xpReward = Math.round((tpl.baseXp * rewardScale) / 10) * 10;

  return {
    id: `daily_${dateKey}_${tpl.key}_${salt}`,
    title: tpl.title,
    description: tpl.description(target),
    metric: tpl.metric,
    target,
    progress: 0,
    creditReward,
    xpReward,
    claimed: false,
    tier: tpl.tier,
  };
}

export function generateDailyBounties(dateKey: string, pilotLevel: number, salt = 0): BountyContract[] {
  const tiers: Array<'standard' | 'elite' | 'priority'> = ['standard', 'elite', 'priority'];
  const usedMetrics = new Set<BountyMetric>();
  const contracts: BountyContract[] = [];

  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i];
    const pool = DAILY_TEMPLATES.filter((t) => t.tier === tier);
    const seed = hashString(`${dateKey}:${tier}:${salt}:${i}`);
    let picked = pool[seed % pool.length];
    if (usedMetrics.has(picked.metric)) {
      const alt = pool.find((t) => !usedMetrics.has(t.metric));
      if (alt) picked = alt;
    }
    usedMetrics.add(picked.metric);
    contracts.push(buildContractFromTemplate(picked, dateKey, pilotLevel, salt));
  }

  return contracts;
}

export function createInitialDispatchMissions(): MissionDispatchContract[] {
  return [
    {
      id: 'dispatch_orbital_vanguard',
      code: 'OP-01',
      title: 'Orbital Vanguard Clearance',
      description: 'Destroy 30 hostile alien ships across campaign sorties.',
      metric: 'kills',
      target: 30,
      progress: 0,
      creditReward: 420,
      xpReward: 220,
      claimed: false,
      sectorTag: 'Act 1 · Earth Orbit',
    },
    {
      id: 'dispatch_meteor_interdictor',
      code: 'OP-02',
      title: 'Meteor Belt Interdiction',
      description: 'Shatter 8 flaming asteroid meteors before they strike your hull.',
      metric: 'meteors_shattered',
      target: 8,
      progress: 0,
      creditReward: 540,
      xpReward: 280,
      claimed: false,
      sectorTag: 'Deep Space Hazard',
    },
    {
      id: 'dispatch_hunter_nemesis',
      code: 'OP-03',
      title: 'Hunter Neural Countermeasure',
      description: 'Eliminate 25 adaptive Hunter interceptors trained by ALIEN CORE.',
      metric: 'hunter_kills',
      target: 25,
      progress: 0,
      creditReward: 620,
      xpReward: 320,
      claimed: false,
      sectorTag: 'ALIEN CORE Counter-Op',
    },
    {
      id: 'dispatch_wave_veteran',
      code: 'OP-04',
      title: 'Sustained Frontline Defense',
      description: 'Clear 8 combat waves across any campaign missions.',
      metric: 'waves_cleared',
      target: 8,
      progress: 0,
      creditReward: 700,
      xpReward: 380,
      claimed: false,
      sectorTag: 'Fleet Command',
    },
    {
      id: 'dispatch_commander_slayer',
      code: 'OP-05',
      title: 'Dreadnought Severance',
      description: 'Destroy 6 alien Commanders or Act Boss Dreadnoughts.',
      metric: 'commander_kills',
      target: 6,
      progress: 0,
      creditReward: 950,
      xpReward: 520,
      claimed: false,
      sectorTag: 'High-Value Targets',
    },
    {
      id: 'dispatch_campaign_ace',
      code: 'OP-06',
      title: 'Solar Defense Ace',
      description: 'Achieve victory across 5 campaign missions.',
      metric: 'levels_cleared',
      target: 5,
      progress: 0,
      creditReward: 1400,
      xpReward: 750,
      claimed: false,
      sectorTag: 'Strategic Command',
    },
  ];
}

export function createInitialBountyBoard(dateKey: string, pilotLevel: number): BountyBoardState {
  return {
    dateKey,
    rerollsRemaining: 1,
    dailyBounties: generateDailyBounties(dateKey, pilotLevel, 0),
    sweepBonusClaimed: false,
    dispatchMissions: createInitialDispatchMissions(),
    totalBountiesCompleted: 0,
    dailyStreak: 0,
    lastStreakDateKey: '',
  };
}

export function ensureBountyBoardForDate(
  existing: Partial<BountyBoardState> | undefined,
  dateKey: string,
  pilotLevel: number,
): BountyBoardState {
  const defaultDispatches = createInitialDispatchMissions();
  if (!existing || typeof existing !== 'object') {
    return createInitialBountyBoard(dateKey, pilotLevel);
  }

  // Merge saved dispatch missions with canonical list so future additions appear cleanly
  const savedDispatchMap = new Map<string, MissionDispatchContract>();
  if (Array.isArray(existing.dispatchMissions)) {
    for (const m of existing.dispatchMissions) {
      if (m && typeof m.id === 'string') {
        savedDispatchMap.set(m.id, m);
      }
    }
  }
  const mergedDispatches = defaultDispatches.map((base) => {
    const saved = savedDispatchMap.get(base.id);
    if (!saved) return base;
    return {
      ...base,
      progress: typeof saved.progress === 'number' ? Math.max(0, Math.min(base.target, Math.round(saved.progress))) : 0,
      claimed: Boolean(saved.claimed),
    };
  });

  const totalBountiesCompleted =
    typeof existing.totalBountiesCompleted === 'number' ? Math.max(0, Math.round(existing.totalBountiesCompleted)) : 0;
  const dailyStreak =
    typeof existing.dailyStreak === 'number' ? Math.max(0, Math.round(existing.dailyStreak)) : 0;
  const lastStreakDateKey = typeof existing.lastStreakDateKey === 'string' ? existing.lastStreakDateKey : '';

  // Same calendar day: preserve existing daily bounties & reroll budget
  if (existing.dateKey === dateKey && Array.isArray(existing.dailyBounties) && existing.dailyBounties.length === 3) {
    return {
      dateKey,
      rerollsRemaining: typeof existing.rerollsRemaining === 'number' ? Math.max(0, existing.rerollsRemaining) : 1,
      dailyBounties: existing.dailyBounties.map((b) => ({
        ...b,
        progress: Math.max(0, Math.min(b.target, Math.round(b.progress || 0))),
        claimed: Boolean(b.claimed),
      })),
      sweepBonusClaimed: Boolean(existing.sweepBonusClaimed),
      dispatchMissions: mergedDispatches,
      totalBountiesCompleted,
      dailyStreak,
      lastStreakDateKey,
    };
  }

  // New calendar day: rotate 3 fresh daily bounties & restore 1 free reroll
  return {
    dateKey,
    rerollsRemaining: 1,
    dailyBounties: generateDailyBounties(dateKey, pilotLevel, 0),
    sweepBonusClaimed: false,
    dispatchMissions: mergedDispatches,
    totalBountiesCompleted,
    dailyStreak,
    lastStreakDateKey,
  };
}

export function applyBountyProgress(
  board: BountyBoardState,
  delta: BountyProgressDelta,
): {
  board: BountyBoardState;
  newlyCompleted: Array<{ title: string; creditReward: number; xpReward: number; kind: 'daily' | 'dispatch' }>;
} {
  const newlyCompleted: Array<{ title: string; creditReward: number; xpReward: number; kind: 'daily' | 'dispatch' }> = [];

  const nextDaily = board.dailyBounties.map((b) => {
    const inc = delta[b.metric];
    if (!inc || inc <= 0 || b.claimed || b.progress >= b.target) return b;
    const nextProgress = Math.min(b.target, b.progress + Math.round(inc));
    if (nextProgress >= b.target && b.progress < b.target) {
      newlyCompleted.push({
        title: b.title,
        creditReward: b.creditReward,
        xpReward: b.xpReward,
        kind: 'daily',
      });
    }
    return { ...b, progress: nextProgress };
  });

  const nextDispatches = board.dispatchMissions.map((m) => {
    const inc = delta[m.metric];
    if (!inc || inc <= 0 || m.claimed || m.progress >= m.target) return m;
    const nextProgress = Math.min(m.target, m.progress + Math.round(inc));
    if (nextProgress >= m.target && m.progress < m.target) {
      newlyCompleted.push({
        title: m.title,
        creditReward: m.creditReward,
        xpReward: m.xpReward,
        kind: 'dispatch',
      });
    }
    return { ...m, progress: nextProgress };
  });

  return {
    board: {
      ...board,
      dailyBounties: nextDaily,
      dispatchMissions: nextDispatches,
    },
    newlyCompleted,
  };
}

export function isDailySweepReady(board: BountyBoardState): boolean {
  return (
    !board.sweepBonusClaimed &&
    board.dailyBounties.length > 0 &&
    board.dailyBounties.every((b) => b.claimed)
  );
}

export function claimBountyReward(
  board: BountyBoardState,
  contractId: string,
): {
  board: BountyBoardState;
  creditsAwarded: number;
  xpAwarded: number;
  claimedTitle: string | null;
} {
  // Claim Daily Sweep Bonus once all 3 daily bounties are claimed
  if (contractId === '__DAILY_SWEEP__') {
    if (!isDailySweepReady(board)) {
      return { board, creditsAwarded: 0, xpAwarded: 0, claimedTitle: null };
    }
    const nextStreak =
      board.lastStreakDateKey === board.dateKey ? board.dailyStreak : board.dailyStreak + 1;
    return {
      board: {
        ...board,
        sweepBonusClaimed: true,
        dailyStreak: nextStreak,
        lastStreakDateKey: board.dateKey,
      },
      creditsAwarded: DAILY_SWEEP_BONUS_CREDITS,
      xpAwarded: DAILY_SWEEP_BONUS_XP,
      claimedTitle: 'Daily Operations Sweep Bonus',
    };
  }

  // Check Daily Bounties
  const dailyIdx = board.dailyBounties.findIndex((b) => b.id === contractId);
  if (dailyIdx !== -1) {
    const target = board.dailyBounties[dailyIdx];
    if (target.claimed || target.progress < target.target) {
      return { board, creditsAwarded: 0, xpAwarded: 0, claimedTitle: null };
    }
    const nextDaily = board.dailyBounties.map((b, idx) =>
      idx === dailyIdx ? { ...b, claimed: true } : b,
    );
    return {
      board: {
        ...board,
        dailyBounties: nextDaily,
        totalBountiesCompleted: board.totalBountiesCompleted + 1,
      },
      creditsAwarded: target.creditReward,
      xpAwarded: target.xpReward,
      claimedTitle: target.title,
    };
  }

  // Check Special Operations Dispatch Missions
  const dispatchIdx = board.dispatchMissions.findIndex((m) => m.id === contractId);
  if (dispatchIdx !== -1) {
    const target = board.dispatchMissions[dispatchIdx];
    if (target.claimed || target.progress < target.target) {
      return { board, creditsAwarded: 0, xpAwarded: 0, claimedTitle: null };
    }
    const nextDispatches = board.dispatchMissions.map((m, idx) =>
      idx === dispatchIdx ? { ...m, claimed: true } : m,
    );
    return {
      board: {
        ...board,
        dispatchMissions: nextDispatches,
        totalBountiesCompleted: board.totalBountiesCompleted + 1,
      },
      creditsAwarded: target.creditReward,
      xpAwarded: target.xpReward,
      claimedTitle: target.title,
    };
  }

  return { board, creditsAwarded: 0, xpAwarded: 0, claimedTitle: null };
}

export function rerollDailyBounty(
  board: BountyBoardState,
  contractId: string,
  pilotLevel: number,
): { board: BountyBoardState; rerolled: boolean } {
  if (board.rerollsRemaining <= 0) {
    return { board, rerolled: false };
  }
  const idx = board.dailyBounties.findIndex((b) => b.id === contractId);
  if (idx === -1) return { board, rerolled: false };

  const current = board.dailyBounties[idx];
  if (current.claimed || current.progress >= current.target) {
    return { board, rerolled: false };
  }

  const activeTitles = new Set(board.dailyBounties.map((b) => b.title));
  const pool = DAILY_TEMPLATES.filter((t) => t.tier === current.tier && !activeTitles.has(t.title));
  if (pool.length === 0) {
    return { board, rerolled: false };
  }

  const seed = hashString(`${board.dateKey}:${contractId}:${board.rerollsRemaining}:reroll`);
  const replacementTpl = pool[seed % pool.length];
  const replacement = buildContractFromTemplate(
    replacementTpl,
    board.dateKey,
    pilotLevel,
    10 + board.rerollsRemaining,
  );

  const nextDaily = board.dailyBounties.map((b, i) => (i === idx ? replacement : b));
  return {
    board: {
      ...board,
      rerollsRemaining: board.rerollsRemaining - 1,
      dailyBounties: nextDaily,
    },
    rerolled: true,
  };
}

export function countClaimableRewards(board: BountyBoardState): number {
  let count = 0;
  for (const b of board.dailyBounties) {
    if (!b.claimed && b.progress >= b.target) count += 1;
  }
  if (isDailySweepReady(board)) count += 1;
  for (const m of board.dispatchMissions) {
    if (!m.claimed && m.progress >= m.target) count += 1;
  }
  return count;
}
