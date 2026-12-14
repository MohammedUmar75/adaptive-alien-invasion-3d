import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  formatSurvivalTime,
  sanitizeLeaderboardCallsign,
  sanitizeLeaderboardPayload,
  sortLeaderboardEntries,
  type LeaderboardEntry,
} from './src/game/leaderboard';

test('Firestore rules enforce zero-PII public leaderboard access and all strict schema boundaries', () => {
  const rulesText = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/leaderboardEntries\/\{pilotId\}/);
  assert.match(rulesText, /allow list:\s*if existing\(\)\.isPublic == true;/);
  assert.match(rulesText, /allow create:\s*if isVerifiedUser\(\)/);
  assert.match(rulesText, /allow update:\s*if isVerifiedUser\(\)/);
  assert.match(rulesText, /pilotId == request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /allow read, write:\s*if false;/);
});

test('Leaderboard payload sanitizer matches firebase-blueprint.json schema bounds and strips unsafe text', () => {
  assert.equal(sanitizeLeaderboardCallsign('  Ace<script>!!  '), 'Acescript');
  assert.equal(sanitizeLeaderboardCallsign(''), 'ORBITAL ACE');

  const clean = sanitizeLeaderboardPayload({
    callsign: 'ACE-99  !!',
    campaignScore: 1_250_000.8,
    survivalSeconds: 342.4,
    highestLevel: 99,
    pilotLevel: 999,
    shipId: 'aegis_01',
    shipName: 'Aegis Mk.I',
  });

  assert.equal(clean.callsign, 'ACE-99');
  assert.equal(clean.campaignScore, 1_250_001);
  assert.equal(clean.survivalSeconds, 342);
  assert.equal(clean.highestLevel, 30);
  assert.equal(clean.pilotLevel, 99);
  assert.match(clean.shipId, /^[a-z0-9_-]+$/);
});

test('Leaderboard sorts pilots accurately by Campaign Score and by Survival Time', () => {
  const entries: LeaderboardEntry[] = [
    {
      uid: 'a',
      callsign: 'ALPHA',
      campaignScore: 12000,
      survivalSeconds: 95,
      highestLevel: 4,
      pilotLevel: 6,
      shipId: 'aegis_01',
      shipName: 'Vanguard',
      isPublic: true,
      updatedAtMs: 1000,
    },
    {
      uid: 'b',
      callsign: 'BRAVO',
      campaignScore: 9500,
      survivalSeconds: 260,
      highestLevel: 6,
      pilotLevel: 9,
      shipId: 'solaris_05',
      shipName: 'Solaris',
      isPublic: true,
      updatedAtMs: 2000,
    },
    {
      uid: 'c',
      callsign: 'CHARLIE',
      campaignScore: 24000,
      survivalSeconds: 180,
      highestLevel: 11,
      pilotLevel: 14,
      shipId: 'valkyrie_12',
      shipName: 'Valkyrie',
      isPublic: true,
      updatedAtMs: 3000,
    },
  ];

  const byScore = sortLeaderboardEntries(entries, 'score');
  assert.deepEqual(
    byScore.map((e) => e.uid),
    ['c', 'a', 'b'],
  );

  const bySurvival = sortLeaderboardEntries(entries, 'survival');
  assert.deepEqual(
    bySurvival.map((e) => e.uid),
    ['b', 'c', 'a'],
  );

  assert.equal(formatSurvivalTime(0), '00:00');
  assert.equal(formatSurvivalTime(125), '02:05');
  assert.equal(formatSurvivalTime(3665), '1h 01m 05s');
});
