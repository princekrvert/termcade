import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSignedRecord,
  filterScores,
  getSeedScores,
  restoreAllSignatures,
  simulateTamperRow,
  verifyScoreRecord,
} from './scoreStore';

test('signed score records pass integrity verification and catch tampering', () => {
  const row = createSignedRecord(10, '@princekrvert', 'snake', 540, 'Lv.5 · 18 apples', '2026-12-01 10:00');
  assert.equal(verifyScoreRecord(row), true);

  const tamperedList = simulateTamperRow([row], 10);
  assert.equal(verifyScoreRecord(tamperedList[0]), false);

  const restored = restoreAllSignatures(tamperedList);
  assert.equal(verifyScoreRecord(restored[0]), true);
  assert.equal(restored[0].score, 540);
});

test('filterScores filters by game and sorts descending by score', () => {
  const seed = getSeedScores();
  const snakeOnly = filterScores(seed, 'snake');
  assert.ok(snakeOnly.length > 0);
  assert.ok(snakeOnly.every((r) => r.game === 'snake'));
  for (let i = 1; i < snakeOnly.length; i++) {
    assert.ok(snakeOnly[i - 1].score >= snakeOnly[i].score);
  }
});
