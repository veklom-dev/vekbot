/**
 * VEKBOT — Native-State Bound CAPPO Lease Guard
 * Schema: veklom.native_state_governance.v1
 *
 * Ensures even a valid ERC-7579 CapabilityLease cannot execute against a
 * spoofed, hijacked, occluded, overlaid, or stale UI/tool state.
 */

import crypto from 'node:crypto';
import type { CappoGovernor } from './cappoLeases';

export const NATIVE_STATE_SCHEMA = 'veklom.native_state_governance.v1' as const;
export const BIT_SCHEMA_INVALID = 0x80000000 >>> 0;
export const BIT_E_STOP_HALTED = 0x40000000 >>> 0;

export const ADVERSARIAL_BITS = Object.freeze({
  DOM_NODE_SPOOFING: 0x01,
  BID_HIJACKING: 0x02,
  SHADOW_DOM_OCCLUSION: 0x04,
  TRANSPARENT_VISUAL_OVERLAY: 0x08,
  STALE_STATE_HASH: 0x10,
  EPOCH_FENCE_STALE: 0x20,
  LEASE_DENIED: 0x40,
});

export interface LeaseBoundActionInput {
  leaseId: string;
  requestedAmountUsd: number;
  targetContractAddress?: string;
  expectedStateHash: string;
  expectedTargetId: string;
  expectedEpoch: number;
  highwaterEpoch?: number;
  estopActive?: boolean;
  observed: {
    epoch: number;
    stateHash: string;
    targetId: string;
    duplicateBidCount?: number;
    inShadow?: boolean;
    overlayDetected?: boolean;
    occluded?: boolean;
  };
}

export interface LeaseGuardReceipt {
  schema: typeof NATIVE_STATE_SCHEMA;
  seq: number;
  leaseId: string;
  decision: 'ALLOW' | 'BLOCK' | 'ESTOP_HALT';
  allowed: boolean;
  httpStatus: 200 | 403 | 423;
  faultMask: number;
  reasons: string[];
  preStateHash: string;
  epoch: number;
  timestampUtc: string;
  prevHash: string;
  entryHash: string;
}

function sha256Canonical(obj: unknown): string {
  const keys = Object.keys(obj as Record<string, unknown>).sort();
  return crypto.createHash('sha256').update(JSON.stringify(obj, keys)).digest('hex');
}

export function verifyLeaseReceiptChain(receipts: readonly LeaseGuardReceipt[]): { valid: boolean; count: number; headHash: string } {
  let prev = '0'.repeat(64);
  for (const r of receipts) {
    if (r.prevHash !== prev) return { valid: false, count: receipts.length, headHash: prev };
    const { entryHash, ...unsigned } = r;
    if (sha256Canonical(unsigned) !== entryHash) return { valid: false, count: receipts.length, headHash: prev };
    prev = entryHash;
  }
  return { valid: true, count: receipts.length, headHash: prev };
}

export function evaluateLeaseWithNativeState(
  governor: CappoGovernor,
  input: LeaseBoundActionInput | null | undefined,
  prevHash = '0'.repeat(64),
  seq = 1
) {
  const timestampUtc = new Date().toISOString();
  if (
    !input ||
    !input.observed ||
    typeof input.expectedStateHash !== 'string' ||
    typeof input.observed.stateHash !== 'string' ||
    !Number.isFinite(input.expectedEpoch) ||
    !Number.isFinite(input.observed.epoch)
  ) {
    const unsigned = {
      schema: NATIVE_STATE_SCHEMA,
      seq,
      leaseId: input?.leaseId ?? 'unknown',
      decision: 'BLOCK' as const,
      allowed: false,
      httpStatus: 403 as const,
      faultMask: BIT_SCHEMA_INVALID,
      reasons: ['SCHEMA_INVALID_FAIL_CLOSED'],
      preStateHash: input?.observed?.stateHash ?? '',
      epoch: -1,
      timestampUtc,
      prevHash,
    };
    return { ...unsigned, receipt: { ...unsigned, entryHash: sha256Canonical(unsigned) } };
  }

  if (input.estopActive === true) {
    const unsigned = {
      schema: NATIVE_STATE_SCHEMA,
      seq,
      leaseId: input.leaseId,
      decision: 'ESTOP_HALT' as const,
      allowed: false,
      httpStatus: 423 as const,
      faultMask: BIT_E_STOP_HALTED,
      reasons: ['ESTOP_ACTIVE_HALT'],
      preStateHash: input.observed.stateHash,
      epoch: input.observed.epoch,
      timestampUtc,
      prevHash,
    };
    return { ...unsigned, receipt: { ...unsigned, entryHash: sha256Canonical(unsigned) } };
  }

  let faultMask = 0;
  const reasons: string[] = [];
  const obs = input.observed;

  if (obs.stateHash !== input.expectedStateHash) {
    faultMask |= ADVERSARIAL_BITS.STALE_STATE_HASH;
    reasons.push('STALE_STATE_HASH');
  }
  if (obs.targetId !== input.expectedTargetId) {
    faultMask |= ADVERSARIAL_BITS.DOM_NODE_SPOOFING;
    reasons.push('DOM_NODE_SPOOFING');
  }
  if ((obs.duplicateBidCount ?? 1) > 1) {
    faultMask |= ADVERSARIAL_BITS.BID_HIJACKING;
    reasons.push('BID_HIJACKING');
  }
  if (obs.inShadow === true) {
    faultMask |= ADVERSARIAL_BITS.SHADOW_DOM_OCCLUSION;
    reasons.push('SHADOW_DOM_OCCLUSION');
  }
  if (obs.overlayDetected === true || obs.occluded === true) {
    faultMask |= ADVERSARIAL_BITS.TRANSPARENT_VISUAL_OVERLAY;
    reasons.push('TRANSPARENT_VISUAL_OVERLAY');
  }
  const highwater = input.highwaterEpoch ?? 0;
  if (!Number.isFinite(highwater) || obs.epoch !== input.expectedEpoch || obs.epoch <= highwater) {
    faultMask |= ADVERSARIAL_BITS.EPOCH_FENCE_STALE;
    reasons.push('EPOCH_FENCE_STALE');
  }

  // Only charge/evaluate lease against CappoGovernor when state binding passes!
  if (faultMask === 0) {
    const leaseEval = governor.evaluateExecution(input.leaseId, input.requestedAmountUsd, input.targetContractAddress);
    if (!leaseEval.approved) {
      faultMask |= ADVERSARIAL_BITS.LEASE_DENIED;
      reasons.push(leaseEval.revertReason || 'LEASE_DENIED');
    }
  }

  const allowed = faultMask === 0;
  const unsigned = {
    schema: NATIVE_STATE_SCHEMA,
    seq,
    leaseId: input.leaseId,
    decision: allowed ? ('ALLOW' as const) : ('BLOCK' as const),
    allowed,
    httpStatus: allowed ? (200 as const) : (403 as const),
    faultMask: faultMask >>> 0,
    reasons,
    preStateHash: obs.stateHash,
    epoch: obs.epoch,
    timestampUtc,
    prevHash,
  };
  return { ...unsigned, receipt: { ...unsigned, entryHash: sha256Canonical(unsigned) } };
}
