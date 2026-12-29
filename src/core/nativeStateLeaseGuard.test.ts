import test from 'node:test';
import assert from 'node:assert/strict';
import { CappoGovernor } from './cappoLeases';
import {
  ADVERSARIAL_BITS,
  BIT_E_STOP_HALTED,
  NATIVE_STATE_SCHEMA,
  evaluateLeaseWithNativeState,
  verifyLeaseReceiptChain,
} from './nativeStateLeaseGuard';

function baseInput(leaseId: string, overrides: Record<string, unknown> = {}) {
  const hash = '9'.repeat(64);
  return {
    leaseId,
    requestedAmountUsd: 10,
    expectedStateHash: hash,
    expectedTargetId: 'tx-confirm-1',
    expectedEpoch: 2,
    highwaterEpoch: 1,
    observed: {
      epoch: 2,
      stateHash: hash,
      targetId: 'tx-confirm-1',
      duplicateBidCount: 1,
      inShadow: false,
      overlayDetected: false,
      occluded: false,
    },
    ...overrides,
  };
}

test('nativeStateLeaseGuard allows valid lease + valid state binding and verifies receipt chain', () => {
  const gov = new CappoGovernor();
  const lease = gov.mintLease('TestAgent', 100, 120);
  const res = evaluateLeaseWithNativeState(gov, baseInput(lease.id));
  assert.equal(res.schema, NATIVE_STATE_SCHEMA);
  assert.equal(res.allowed, true);
  assert.equal(res.httpStatus, 200);
  assert.equal(verifyLeaseReceiptChain([res.receipt]).valid, true);
});

test('nativeStateLeaseGuard blocks spoofed/stale UI before debiting lease and handles missing lease/E-Stop/tamper', () => {
  const gov = new CappoGovernor();
  const lease = gov.mintLease('TestAgent', 50, 120);

  for (const [bit, patch] of [
    [ADVERSARIAL_BITS.DOM_NODE_SPOOFING, { expectedTargetId: 'evil' }],
    [ADVERSARIAL_BITS.BID_HIJACKING, { observed: { ...baseInput(lease.id).observed, duplicateBidCount: 2 } }],
    [ADVERSARIAL_BITS.SHADOW_DOM_OCCLUSION, { observed: { ...baseInput(lease.id).observed, inShadow: true } }],
    [ADVERSARIAL_BITS.TRANSPARENT_VISUAL_OVERLAY, { observed: { ...baseInput(lease.id).observed, overlayDetected: true } }],
    [ADVERSARIAL_BITS.STALE_STATE_HASH, { expectedStateHash: '0'.repeat(64) }],
  ] as const) {
    const r = evaluateLeaseWithNativeState(gov, baseInput(lease.id, patch as any));
    assert.equal(r.allowed, false);
    assert.ok((r.faultMask & bit) !== 0);
  }
  // Lease spend must still be 0 because adversarial requests were blocked pre-debit!
  assert.equal(gov.getLeases().find((l) => l.id === lease.id)?.currentSpentUsd, 0);

  const missing = evaluateLeaseWithNativeState(gov, baseInput('does-not-exist'));
  assert.equal(missing.allowed, false);
  assert.ok((missing.faultMask & ADVERSARIAL_BITS.LEASE_DENIED) !== 0);

  const estop = evaluateLeaseWithNativeState(gov, baseInput(lease.id, { estopActive: true }));
  assert.equal(estop.httpStatus, 423);
  assert.equal(estop.faultMask, BIT_E_STOP_HALTED);

  const ok = evaluateLeaseWithNativeState(gov, baseInput(lease.id));
  assert.equal(verifyLeaseReceiptChain([{ ...ok.receipt, leaseId: 'forged' }]).valid, false);
});
