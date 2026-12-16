import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { getPilotLevelFromXp } from '../game/campaign';
import {
  fetchGlobalLeaderboard,
  formatSurvivalTime,
  sanitizeLeaderboardCallsign,
  signInPilotWithGoogle,
  signOutPilot,
  sortLeaderboardEntries,
  submitPilotLeaderboardScore,
  type LeaderboardEntry,
  type LeaderboardSortMode,
} from '../game/leaderboard';
import { getShipSpec } from '../game/ships';
import type { ShipId } from '../game/types';

interface LeaderboardModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  bestScore: number;
  bestSurvivalSeconds: number;
  highestUnlockedLevel: number;
  pilotXp: number;
  selectedShip: ShipId;
  pilotCallsign: string;
  onUpdateCallsign: (callsign: string) => void;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  user,
  authReady,
  bestScore,
  bestSurvivalSeconds,
  highestUnlockedLevel,
  pilotXp,
  selectedShip,
  pilotCallsign,
  onUpdateCallsign,
  onClose,
}) => {
  const [sortMode, setSortMode] = useState<LeaderboardSortMode>('score');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [callsignDraft, setCallsignDraft] = useState(pilotCallsign);

  useEffect(() => {
    setCallsignDraft(pilotCallsign);
  }, [pilotCallsign]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchGlobalLeaderboard(100);
      setEntries(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach global leaderboard.';
      setErrorMsg(
        msg.includes('Quota exceeded')
          ? 'Daily Firestore quota exceeded — leaderboard resets at midnight Pacific.'
          : 'Unable to load global leaderboard right now. Try refreshing.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void loadEntries();
    }
  }, [open, loadEntries]);

  const rankedEntries = useMemo(
    () => sortLeaderboardEntries(entries, sortMode),
    [entries, sortMode],
  );

  const myRankIndex = useMemo(
    () => (user ? rankedEntries.findIndex((e) => e.uid === user.uid) : -1),
    [rankedEntries, user],
  );

  if (!open) return null;

  const pilotRank = getPilotLevelFromXp(pilotXp);
  const shipSpec = getShipSpec(selectedShip);

  const formatSignInError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/unauthorized-domain') {
      return `Domain "${window.location.hostname}" is not authorized in Firebase Authentication settings.`;
    }
    if (code === 'auth/popup-blocked') {
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and retry.';
    }
    return 'Google sign-in was cancelled or blocked by your browser.';
  };

  const formatPublishError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('Quota exceeded')) {
      return 'Daily Firestore write quota reached — resets at midnight Pacific.';
    }
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      return 'Firestore rejected the write (Missing or insufficient permissions). Verify Firestore rules are published.';
    }
    return 'Could not publish your score right now. Check connection and try again.';
  };

  const handleSignIn = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const signedIn = await signInPilotWithGoogle();
      if (!callsignDraft.trim() && signedIn.displayName) {
        const clean = sanitizeLeaderboardCallsign(signedIn.displayName);
        setCallsignDraft(clean);
        onUpdateCallsign(clean);
      }
      setStatusMsg('Signed in with Google. You can now publish your best campaign score & survival time.');
    } catch (err) {
      setErrorMsg(formatSignInError(err));
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    await signOutPilot();
  };

  const handleSyncRecord = async () => {
    if (!user) return;
    setSyncing(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const cleanCallsign = sanitizeLeaderboardCallsign(
      callsignDraft || user.displayName || 'ORBITAL ACE',
    );
    setCallsignDraft(cleanCallsign);
    onUpdateCallsign(cleanCallsign);

    try {
      const res = await submitPilotLeaderboardScore({
        callsign: cleanCallsign,
        campaignScore: bestScore,
        survivalSeconds: Math.max(1, bestSurvivalSeconds),
        highestLevel: highestUnlockedLevel,
        pilotLevel: pilotRank.pilotLevel,
        shipName: shipSpec.name,
        shipId: shipSpec.id,
      });
      await loadEntries();
      if (!res.entry) {
        setErrorMsg('A verified Google email is required to publish scores to the leaderboard.');
      } else {
        setStatusMsg(
          res.updated
            ? `Published ${cleanCallsign} to the Global Leaderboard!`
            : `Global record for ${cleanCallsign} is already up to date.`,
        );
      }
    } catch (err) {
      setErrorMsg(formatPublishError(err));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 glass-backdrop flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Global Online High-Score Leaderboard"
    >
      <div className="w-full max-w-4xl glass-modal rounded-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-sky-300/15 flex flex-wrap items-start justify-between gap-4 shrink-0">
          <div>
            <div className="font-mono-hud text-[11px] uppercase tracking-widest text-[#7dd3fc]">
              EARTH ORBITAL COMMAND · LIVE FIRESTORE RANKINGS
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#eef7ff] mt-0.5">
              GLOBAL PILOT LEADERBOARD
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadEntries()}
              disabled={loading}
              className="glass-card rounded-lg cursor-pointer hover:bg-white/10 px-3 py-1.5 font-mono-hud text-xs text-[#cde3fa] transition-colors disabled:opacity-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-xs tracking-wider px-4 py-1.5 transition-all"
            >
              CLOSE
            </button>
          </div>
        </div>

        {/* Pilot Auth & Sync Strip */}
        <div className="px-5 sm:px-6 py-3.5 bg-white/[0.03] border-b border-sky-300/15 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-hud">
            <div className="glass-card rounded-lg px-3 py-1.5">
              <span className="text-[#8ab4de]">YOUR BEST SCORE: </span>
              <strong className="text-[#eef7ff]">{bestScore.toLocaleString()}</strong>
            </div>
            <div className="glass-card rounded-lg px-3 py-1.5">
              <span className="text-[#8ab4de]">BEST SURVIVAL: </span>
              <strong className="text-[#6ee7b7]">{formatSurvivalTime(bestSurvivalSeconds)}</strong>
            </div>
            {myRankIndex >= 0 && (
              <div className="glass-card rounded-lg border-[#fbbf24]/50 px-3 py-1.5 text-[#fcd34d] font-bold">
                GLOBAL RANK #{myRankIndex + 1}
              </div>
            )}
          </div>

          {!authReady ? (
            <span className="font-mono-hud text-xs text-[#8ab4de]">Connecting auth...</span>
          ) : user ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={24}
                value={callsignDraft}
                onChange={(e) => setCallsignDraft(e.target.value)}
                placeholder="Pilot Callsign"
                aria-label="Public leaderboard callsign"
                className="w-36 sm:w-44 rounded-lg bg-white/[0.06] border border-sky-300/25 focus:border-[#38bdf8] outline-none px-2.5 py-1.5 font-mono-hud text-xs text-[#eef7ff] placeholder:text-[#7c9ec2]"
              />
              <button
                type="button"
                disabled={syncing}
                onClick={() => void handleSyncRecord()}
                className="rounded-lg cursor-pointer bg-[#34d399] hover:bg-[#6ee7b7] text-[#041411] font-display font-extrabold text-xs tracking-wider px-3.5 py-1.5 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {syncing ? 'Publishing...' : 'Publish Score'}
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="glass-card rounded-lg cursor-pointer hover:bg-white/10 px-2.5 py-1.5 font-mono-hud text-[11px] text-[#9bc0e6]"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="rounded-lg cursor-pointer bg-gradient-to-r from-[#38bdf8] to-[#22d3ee] hover:brightness-110 text-[#040915] font-display font-extrabold text-xs tracking-wider px-4 py-2 transition-all whitespace-nowrap"
            >
              Sign In with Google to Rank
            </button>
          )}
        </div>

        {/* Sort Mode Tabs + Status/Error */}
        <div className="px-5 sm:px-6 pt-3 pb-2.5 border-b border-sky-300/15 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="leaderboard-sort-score"
              onClick={() => setSortMode('score')}
              className={`rounded-lg cursor-pointer px-3.5 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                sortMode === 'score'
                  ? 'bg-[#38bdf8] text-[#040915]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              RANK BY CAMPAIGN SCORE
            </button>
            <button
              type="button"
              data-testid="leaderboard-sort-survival"
              onClick={() => setSortMode('survival')}
              className={`rounded-lg cursor-pointer px-3.5 py-1.5 font-mono-hud text-xs font-bold transition-colors ${
                sortMode === 'survival'
                  ? 'bg-[#34d399] text-[#041411]'
                  : 'glass-card text-[#b4d2f0] hover:text-[#eef7ff]'
              }`}
            >
              RANK BY SURVIVAL TIME
            </button>
          </div>
          <span className="font-mono-hud text-[11px] text-[#8ab4de]">
            {rankedEntries.length} Ranked Pilots
          </span>
        </div>

        {statusMsg && (
          <div className="mx-5 sm:mx-6 mt-3 rounded-xl px-3.5 py-2 bg-emerald-500/15 border border-[#34d399]/50 font-mono-hud text-xs text-[#d1fae5]">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mx-5 sm:mx-6 mt-3 rounded-xl px-3.5 py-2 bg-rose-500/15 border border-[#fb7185]/50 font-mono-hud text-xs text-[#ffe4e6]">
            {errorMsg}
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-3">
          {loading && rankedEntries.length === 0 ? (
            <div className="glass-card rounded-xl p-10 text-center font-mono-hud text-xs text-[#8ab4de]">
              Synchronizing Orbital Command Rankings...
            </div>
          ) : rankedEntries.length === 0 ? (
            <div className="glass-card rounded-xl p-10 text-center space-y-2">
              <div className="font-display text-base font-bold text-[#eef7ff]">
                No Pilots Ranked Yet
              </div>
              <p className="font-mono-hud text-xs text-[#8ab4de]">
                Sign in with Google and complete a campaign sortie (or click Publish Score) to claim Rank #1 globally.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="grid grid-cols-12 gap-2 px-3 py-1.5 font-mono-hud text-[10px] uppercase tracking-wider text-[#8ab4de]">
                <div className="col-span-1">Rank</div>
                <div className="col-span-4 sm:col-span-3">Pilot</div>
                <div className="hidden sm:block sm:col-span-3">Starfighter</div>
                <div className="col-span-2 text-center">Level</div>
                <div className="col-span-3 sm:col-span-2 text-right">Score</div>
                <div className="col-span-2 sm:col-span-1 text-right">Time</div>
              </div>

              {rankedEntries.map((row, index) => {
                const rank = index + 1;
                const isMe = user?.uid === row.uid;
                const rankColor =
                  rank === 1
                    ? 'text-[#fcd34d]'
                    : rank === 2
                      ? 'text-[#e2e8f0]'
                      : rank === 3
                        ? 'text-[#f59e0b]'
                        : 'text-[#8ab4de]';

                return (
                  <div
                    key={row.uid}
                    className={`glass-card rounded-xl px-3 py-2.5 grid grid-cols-12 gap-2 items-center text-xs transition-colors ${
                      isMe ? 'border-[#38bdf8]/75 bg-[#0f2c52]/65' : ''
                    }`}
                  >
                    <div className={`col-span-1 font-display font-extrabold text-sm ${rankColor}`}>
                      #{rank}
                    </div>
                    <div className="col-span-4 sm:col-span-3 min-w-0">
                      <div className="font-display font-bold text-[#eef7ff] truncate">
                        {row.callsign}
                        {isMe && (
                          <span className="ml-1.5 font-mono-hud text-[9px] text-[#7dd3fc]">
                            (YOU)
                          </span>
                        )}
                      </div>
                      <div className="font-mono-hud text-[10px] text-[#8ab4de]">
                        Pilot Lv.{row.pilotLevel}
                      </div>
                    </div>
                    <div className="hidden sm:block sm:col-span-3 font-mono-hud text-[11px] text-[#b4d2f0] truncate">
                      {row.shipName}
                    </div>
                    <div className="col-span-2 text-center font-mono-hud text-[11px] text-[#d8b4fe]">
                      LVL {row.highestLevel}
                    </div>
                    <div
                      className={`col-span-3 sm:col-span-2 text-right hud-numeral font-bold ${
                        sortMode === 'score' ? 'text-[#38bdf8] text-sm' : 'text-[#cde3fa]'
                      }`}
                    >
                      {row.campaignScore.toLocaleString()}
                    </div>
                    <div
                      className={`col-span-2 sm:col-span-1 text-right font-mono-hud font-bold ${
                        sortMode === 'survival' ? 'text-[#6ee7b7]' : 'text-[#9bc0e6]'
                      }`}
                    >
                      {formatSurvivalTime(row.survivalSeconds)}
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
