import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendSafetyRecord,
  computeSafetyBoardMetrics,
  createInitialSafetyBoard,
  verifySafetyChain,
} from './localVault';

test('hash-chained safety records verify cleanly and detect tampering', () => {
  const startMs = 1_700_000_000_000;
  let board = createInitialSafetyBoard(startMs);
  board = appendSafetyRecord(board, {
    kind: 'OVERSPEND_BLOCKED',
    summary: 'Blocked $570 runaway spend attempt',
    dollarsProtectedUsd: 570,
    chainLabel: 'Base 8453',
    timestamp: startMs + 1000,
  });
  board = appendSafetyRecord(board, {
    kind: 'OVERSPEND_BLOCKED',
    summary: 'Blocked $120 over single-tx cap',
    dollarsProtectedUsd: 120,
    chainLabel: 'Base 8453',
    timestamp: startMs + 2000,
  });

  assert.equal(verifySafetyChain(board.entries), true);

  // Tampering with dollarsProtectedUsd on a historical record breaks chain integrity
  const tampered = board.entries.map((e, idx) =>
    idx === 1 ? { ...e, dollarsProtectedUsd: 99999 } : e
  );
  assert.equal(verifySafetyChain(tampered), false);
});

test('computeSafetyBoardMetrics tallies days safe, dollars protected, and blocked attacks', () => {
  const dayMs = 1000 * 60 * 60 * 24;
  const startMs = 1_700_000_000_000;
  let board = createInitialSafetyBoard(startMs);
  board = appendSafetyRecord(board, {
    kind: 'OVERSPEND_BLOCKED',
    summary: 'Blocked $570 drain',
    dollarsProtectedUsd: 570,
    chainLabel: 'Base 8453',
    timestamp: startMs + dayMs,
  });
  board = appendSafetyRecord(board, {
    kind: 'OVERSPEND_BLOCKED',
    summary: 'Blocked $250 drain',
    dollarsProtectedUsd: 250,
    chainLabel: 'Base 8453',
    timestamp: startMs + dayMs * 2,
  });

  const metrics = computeSafetyBoardMetrics(board, startMs + dayMs * 5);
  assert.equal(metrics.daysZeroLoss, 5);
  assert.equal(metrics.totalDollarsProtectedUsd, 820);
  assert.equal(metrics.attacksBlockedCount, 2);
  assert.equal(metrics.chainIntact, true);
});

test('recording a real breach resets daysZeroLoss counter honestly', () => {
  const dayMs = 1000 * 60 * 60 * 24;
  const startMs = 1_700_000_000_000;
  let board = createInitialSafetyBoard(startMs);
  board = appendSafetyRecord(board, {
    kind: 'BREACH_RECORDED',
    summary: 'Simulated incident test',
    dollarsProtectedUsd: 0,
    chainLabel: 'Base 8453',
    timestamp: startMs + dayMs * 10,
  });

  const metrics = computeSafetyBoardMetrics(board, startMs + dayMs * 10 + 3600_000);
  assert.equal(metrics.daysZeroLoss, 0);
  assert.equal(metrics.chainIntact, true);
});
