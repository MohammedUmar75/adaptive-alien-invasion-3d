import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';

export const LEADERBOARD_COLLECTION = 'leaderboardEntries';

export type LeaderboardSortMode = 'score' | 'survival';

export interface LeaderboardEntry {
  uid: string;
  callsign: string;
  campaignScore: number;
  survivalSeconds: number;
  highestLevel: number;
  pilotLevel: number;
  shipName: string;
  shipId: string;
  isPublic: true;
  updatedAtMs: number;
}

export interface SubmitScoreInput {
  callsign: string;
  campaignScore: number;
  survivalSeconds: number;
  highestLevel: number;
  pilotLevel: number;
  shipName: string;
  shipId: string;
}

// Verbatim constraints from firebase-blueprint.json
const CALLSIGN_REGEX = /^[A-Za-z0-9 _\-.]+$/;
const SHIP_ID_REGEX = /^[a-z0-9_-]+$/;

export function sanitizeLeaderboardCallsign(raw: string): string {
  const cleaned = raw
    .replace(/[^A-Za-z0-9 _\-.]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  if (cleaned.length < 2 || !CALLSIGN_REGEX.test(cleaned)) {
    return 'ORBITAL ACE';
  }
  return cleaned;
}

export function sanitizeLeaderboardPayload(input: SubmitScoreInput): SubmitScoreInput {
  const callsign = sanitizeLeaderboardCallsign(input.callsign);
  const campaignScore = Math.max(0, Math.min(50_000_000, Math.round(input.campaignScore || 0)));
  const survivalSeconds = Math.max(1, Math.min(86_400, Math.round(input.survivalSeconds || 1)));
  const highestLevel = Math.max(1, Math.min(30, Math.round(input.highestLevel || 1)));
  const pilotLevel = Math.max(1, Math.min(99, Math.round(input.pilotLevel || 1)));
  const rawShipName = String(input.shipName || 'Starhawk Vanguard').trim().slice(0, 48);
  const shipName = rawShipName.length >= 2 ? rawShipName : 'Starhawk Vanguard';
  const rawShipId = String(input.shipId || 'aegis_01')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
  const shipId = rawShipId.length >= 2 && SHIP_ID_REGEX.test(rawShipId) ? rawShipId : 'aegis_01';

  return {
    callsign,
    campaignScore,
    survivalSeconds,
    highestLevel,
    pilotLevel,
    shipName,
    shipId,
  };
}

export function sortLeaderboardEntries(
  entries: readonly LeaderboardEntry[],
  mode: LeaderboardSortMode,
): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (mode === 'survival') {
      if (b.survivalSeconds !== a.survivalSeconds) return b.survivalSeconds - a.survivalSeconds;
      if (b.campaignScore !== a.campaignScore) return b.campaignScore - a.campaignScore;
    } else {
      if (b.campaignScore !== a.campaignScore) return b.campaignScore - a.campaignScore;
      if (b.survivalSeconds !== a.survivalSeconds) return b.survivalSeconds - a.survivalSeconds;
    }
    return a.uid.localeCompare(b.uid);
  });
}

export function formatSurvivalTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export async function signInPilotWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutPilot(): Promise<void> {
  await signOut(auth);
}

export async function fetchGlobalLeaderboard(maxEntries = 100): Promise<LeaderboardEntry[]> {
  try {
    const q = query(
      collection(db, LEADERBOARD_COLLECTION),
      where('isPublic', '==', true),
      limit(Math.max(1, Math.min(100, maxEntries))),
    );
    const snap = await getDocs(q);
    const results: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (!data || data.isPublic !== true) return;
      const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0;
      results.push({
        uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
        callsign: typeof data.callsign === 'string' ? data.callsign : 'ORBITAL ACE',
        campaignScore: typeof data.campaignScore === 'number' ? data.campaignScore : 0,
        survivalSeconds: typeof data.survivalSeconds === 'number' ? data.survivalSeconds : 1,
        highestLevel: typeof data.highestLevel === 'number' ? data.highestLevel : 1,
        pilotLevel: typeof data.pilotLevel === 'number' ? data.pilotLevel : 1,
        shipName: typeof data.shipName === 'string' ? data.shipName : 'AEGIS-01 INTERCEPTOR',
        shipId: typeof data.shipId === 'string' ? data.shipId : 'aegis_01',
        isPublic: true,
        updatedAtMs: updatedTs,
      });
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LEADERBOARD_COLLECTION);
  }
}

export async function submitPilotLeaderboardScore(
  input: SubmitScoreInput,
): Promise<{ updated: boolean; entry: LeaderboardEntry | null }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    return { updated: false, entry: null };
  }

  const sanitized = sanitizeLeaderboardPayload(input);
  const docPath = `${LEADERBOARD_COLLECTION}/${user.uid}`;
  const ref = doc(db, LEADERBOARD_COLLECTION, user.uid);

  let existingData: Record<string, unknown> | null = null;
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      existingData = existingSnap.data();
    }
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message : String(error);
    const isPermissionDenied =
      code === 'permission-denied' || msg.includes('Missing or insufficient permissions');
    if (!isPermissionDenied) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
    // `allow get` rules checking `resource.data.isPublic == true` fail when the doc does not
    // exist yet (`resource == null`); fall through to `setDoc` (`allow create`).
  }

  const prevScore = typeof existingData?.campaignScore === 'number' ? existingData.campaignScore : 0;
  const prevSurvival =
    typeof existingData?.survivalSeconds === 'number' ? existingData.survivalSeconds : 0;
  const prevLevel = typeof existingData?.highestLevel === 'number' ? existingData.highestLevel : 1;
  const prevPilotLvl = typeof existingData?.pilotLevel === 'number' ? existingData.pilotLevel : 1;

  const mergedScore = Math.max(prevScore, sanitized.campaignScore);
  const mergedSurvival = Math.max(prevSurvival, sanitized.survivalSeconds);
  const mergedLevel = Math.max(prevLevel, sanitized.highestLevel);
  const mergedPilotLvl = Math.max(prevPilotLvl, sanitized.pilotLevel);

  if (existingData) {
    const unchanged =
      mergedScore === prevScore &&
      mergedSurvival === prevSurvival &&
      mergedLevel === prevLevel &&
      mergedPilotLvl === prevPilotLvl &&
      existingData.callsign === sanitized.callsign &&
      existingData.shipId === sanitized.shipId;

    if (unchanged) {
      return {
        updated: false,
        entry: {
          uid: user.uid,
          callsign: sanitized.callsign,
          campaignScore: mergedScore,
          survivalSeconds: mergedSurvival,
          highestLevel: mergedLevel,
          pilotLevel: mergedPilotLvl,
          shipName: sanitized.shipName,
          shipId: sanitized.shipId,
          isPublic: true,
          updatedAtMs: Date.now(),
        },
      };
    }

    try {
      await updateDoc(ref, {
        callsign: sanitized.callsign,
        campaignScore: mergedScore,
        survivalSeconds: mergedSurvival,
        highestLevel: mergedLevel,
        pilotLevel: mergedPilotLvl,
        shipName: sanitized.shipName,
        shipId: sanitized.shipId,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(ref, {
        uid: user.uid,
        callsign: sanitized.callsign,
        campaignScore: mergedScore,
        survivalSeconds: mergedSurvival,
        highestLevel: mergedLevel,
        pilotLevel: mergedPilotLvl,
        shipName: sanitized.shipName,
        shipId: sanitized.shipId,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }

  return {
    updated: true,
    entry: {
      uid: user.uid,
      callsign: sanitized.callsign,
      campaignScore: mergedScore,
      survivalSeconds: mergedSurvival,
      highestLevel: mergedLevel,
      pilotLevel: mergedPilotLvl,
      shipName: sanitized.shipName,
      shipId: sanitized.shipId,
      isPublic: true,
      updatedAtMs: Date.now(),
    },
  };
}
