# Security Specification — Adaptive Alien Invasion Global Leaderboard

## 1. Data Invariants
1. **Collection**: `/leaderboardEntries/{pilotId}` is the single public leaderboard collection.
2. **Zero PII**: No email, phone number, address, or private account data is stored in Firestore. Only public callsign, scores, survival duration, level, and starfighter name.
3. **Strict Ownership**: Document ID `pilotId` MUST equal `request.auth.uid` and `request.resource.data.uid` on create/update/delete.
4. **Verified Auth**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
5. **Temporal Integrity**: `createdAt == request.time` on create; `createdAt` is immutable on update; `updatedAt == request.time` on create and update.
6. **Strict Schema & Bounds**: Exact key allowlist (`hasAll` + `hasOnly`), string `.size()` and regex validation, integer range checks (`campaignScore` 0..50000000, `survivalSeconds` 1..86400, `highestLevel` 1..30, `pilotLevel` 1..99), and `isPublic == true`.
7. **Secure List Queries**: `allow list` explicitly checks `resource.data.isPublic == true` rather than relying on client filtering.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/leaderboardEntries/pilot1` without auth.
2. **Unverified Email Write**: Creating with `email_verified: false`.
3. **UID Spoofing (Path vs Auth)**: Authenticated as `uidA`, creating `/leaderboardEntries/uidB`.
4. **UID Spoofing (Body vs Auth)**: Authenticated as `uidA`, creating `/leaderboardEntries/uidA` with `uid: "uidB"`.
5. **Shadow / Ghost Field Injection**: Adding `"isAdmin": true` or `"verified": true` on create or update.
6. **ID Poisoning**: Using a 200-char or symbol-injected `pilotId` (`../bad$id`).
7. **Score Overflow / Negative**: Setting `campaignScore: -50` or `campaignScore: 999999999`.
8. **Type Poisoning**: Setting `survivalSeconds: "9999"` (string instead of int) or `isPublic: false`.
9. **Client Timestamp Spoofing**: Supplying a backdated/future client timestamp instead of `request.time`.
10. **Immutable Field Tampering**: Mutating `uid` or `createdAt` or `isPublic` during an update.
11. **Oversized String Denial-of-Wallet**: Setting `callsign` > 24 chars or `shipName` > 48 chars.
12. **Cross-User Deletion**: Authenticated as `uidA`, deleting `/leaderboardEntries/uidB`.
