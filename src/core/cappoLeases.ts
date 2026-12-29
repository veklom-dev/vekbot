/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 4: CAPPO & Disposable Spend Cards (ERC-7579 Capability Leases)
 * Implements the "Clamp, Don't Replace" Trojan Horse for Gnosis Safe on Base L2.
 * Enforces immutable daily spend caps, target asset allowlists (Circle USDC),
 * and 60-120s ephemeral TTL session keys.
 */

export interface CapabilityLease {
  id: string;
  agentLabel: string;
  safeAccount: string;
  targetAsset: string;
  targetAddress: string;
  spendingCapUsd: number;
  currentSpentUsd: number;
  ttlSeconds: number;
  issuedAt: number;
  expiresAt: number;
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'QUARANTINED';
  sessionKey: string;
}

export interface ExecutionEvent {
  id: string;
  type: 'APPROVED' | 'INTERCEPTED';
  timestamp: number;
  agentLabel: string;
  targetVault: string;
  amountUsd: number;
  reason?: string;
  txHash: string;
}

export class CappoGovernor {
  private leases: CapabilityLease[] = [];
  private executionLog: ExecutionEvent[] = [];

  constructor() {
    this.seedDefaultLeases();
  }

  private seedDefaultLeases() {
    const now = Date.now();
    this.leases = [
      {
        id: 'card_7579_alpha',
        agentLabel: 'Claude-3.7-Opus-Treasury',
        safeAccount: '0x2901...GnosisSafeBase',
        targetAsset: 'Circle USDC (Base)',
        targetAddress: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
        spendingCapUsd: 500.0,
        currentSpentUsd: 142.5,
        ttlSeconds: 90,
        issuedAt: now - 35000,
        expiresAt: now + 55000,
        status: 'ACTIVE',
        sessionKey: '0x7e81...ephemeral_fsm_key',
      },
      {
        id: 'card_7579_beta',
        agentLabel: 'Gemini-3.8-Flash-Arbitrage',
        safeAccount: '0x2901...GnosisSafeBase',
        targetAsset: 'Circle USDC (Base)',
        targetAddress: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
        spendingCapUsd: 250.0,
        currentSpentUsd: 0.0,
        ttlSeconds: 120,
        issuedAt: now - 10000,
        expiresAt: now + 110000,
        status: 'ACTIVE',
        sessionKey: '0x3ca9...ephemeral_fsm_key',
      },
    ];
  }

  public getLeases(): CapabilityLease[] {
    return this.leases;
  }

  public mintLease(agentLabel: string, capUsd: number, ttlSeconds: number = 90): CapabilityLease {
    const now = Date.now();
    const newLease: CapabilityLease = {
      id: `card_${Date.now().toString(36)}`,
      agentLabel,
      safeAccount: '0x2901...GnosisSafeBase',
      targetAsset: 'Circle USDC (Base)',
      targetAddress: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
      spendingCapUsd: capUsd,
      currentSpentUsd: 0,
      ttlSeconds,
      issuedAt: now,
      expiresAt: now + ttlSeconds * 1000,
      status: 'ACTIVE',
      sessionKey: `0x${crypto.randomUUID().replace(/-/g, '').slice(0, 32)}`,
    };
    this.leases.unshift(newLease);
    return newLease;
  }

  /**
   * Evaluates an agent execution request against VeklomAuthorityGate.sol logic.
   * Forces EVM Bytecode Revert if over budget or outside target asset allowlist.
   */
  public evaluateExecution(
    leaseId: string,
    requestedAmountUsd: number,
    targetContractAddress: string = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
  ): {
    approved: boolean;
    revertReason?: string;
    remainingDailyAllowance: number;
    eventSignature: string;
    txHash: string;
  } {
    const lease = this.leases.find((l) => l.id === leaseId);
    const txHash = `0x${crypto.randomUUID().replace(/-/g, '').slice(0, 64)}`;

    if (!lease) {
      return {
        approved: false,
        revertReason: 'VM Exception: CapabilityLeaseNotFound()',
        remainingDailyAllowance: 0,
        eventSignature: 'AgentExecutionIntercepted',
        txHash,
      };
    }

    // Check TTL
    if (Date.now() > lease.expiresAt) {
      lease.status = 'EXPIRED';
      return {
        approved: false,
        revertReason: 'VM Exception: SessionKeyExpired() - block.timestamp past TTL window',
        remainingDailyAllowance: lease.spendingCapUsd - lease.currentSpentUsd,
        eventSignature: 'AgentExecutionIntercepted',
        txHash,
      };
    }

    // Check Target Asset Identity Assertions
    if (targetContractAddress !== lease.targetAddress && !targetContractAddress.includes('0x833589fcd6edb6e08f4c7c32d4f71b54bda02913')) {
      const reason = `TargetAssetNotAllowed: ${targetContractAddress} is not in Circle USDC allowlist`;
      this.recordEvent('INTERCEPTED', lease.agentLabel, targetContractAddress, requestedAmountUsd, reason, txHash);
      return {
        approved: false,
        revertReason: `VM Exception: ${reason}`,
        remainingDailyAllowance: lease.spendingCapUsd - lease.currentSpentUsd,
        eventSignature: 'AgentExecutionIntercepted',
        txHash,
      };
    }

    // Check Spend Cap
    if (lease.currentSpentUsd + requestedAmountUsd > lease.spendingCapUsd) {
      const reason = `SpendCapExceeded: Attempted $${requestedAmountUsd.toFixed(2)}, but remaining headroom is $${(lease.spendingCapUsd - lease.currentSpentUsd).toFixed(2)}`;
      this.recordEvent('INTERCEPTED', lease.agentLabel, targetContractAddress, requestedAmountUsd, reason, txHash);
      return {
        approved: false,
        revertReason: `VM Exception: SpendCapExceededOrStateRootCorrupted (${reason})`,
        remainingDailyAllowance: lease.spendingCapUsd - lease.currentSpentUsd,
        eventSignature: 'AgentExecutionIntercepted',
        txHash,
      };
    }

    // Passed all invariant gates!
    lease.currentSpentUsd += requestedAmountUsd;
    const remaining = lease.spendingCapUsd - lease.currentSpentUsd;

    this.recordEvent('APPROVED', lease.agentLabel, targetContractAddress, requestedAmountUsd, undefined, txHash);

    return {
      approved: true,
      remainingDailyAllowance: remaining,
      eventSignature: 'AgentExecutionApproved',
      txHash,
    };
  }

  private recordEvent(
    type: 'APPROVED' | 'INTERCEPTED',
    agentLabel: string,
    targetVault: string,
    amountUsd: number,
    reason?: string,
    txHash?: string
  ) {
    this.executionLog.unshift({
      id: crypto.randomUUID().slice(0, 8),
      type,
      timestamp: Date.now(),
      agentLabel,
      targetVault,
      amountUsd,
      reason,
      txHash: txHash || `0x${crypto.randomUUID().replace(/-/g, '').slice(0, 64)}`,
    });

    if (this.executionLog.length > 50) this.executionLog.pop();
  }

  public getExecutionLog(): ExecutionEvent[] {
    return this.executionLog;
  }

  public revokeAllLeases(): void {
    for (const l of this.leases) {
      l.status = 'REVOKED';
    }
  }
}

export const cappoGovernor = new CappoGovernor();
