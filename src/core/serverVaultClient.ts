/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Reactive Client for the Server-Hosted Shared Public Safety Board,
 * Operator Auth (in-memory Bearer token only — never stored in localStorage),
 * Real Server-Side Agent Spend Proxy, and On-Chain Tx Verification.
 */

export type ServerSafetyEventKind =
  | 'OVERSPEND_BLOCKED'
  | 'KILL_SWITCH_BLOCKED'
  | 'SSRF_OR_POLICY_BLOCKED'
  | 'PROXY_CALL_AUTHORIZED'
  | 'ONCHAIN_CONTRACT_DEPLOYED'
  | 'ONCHAIN_TX_VERIFIED'
  | 'ATTACK_DRILL_PASSED';

export interface ServerSafetyEntry {
  id: string;
  seq: number;
  timestampMs: number;
  kind: ServerSafetyEventKind;
  actor: string;
  summary: string;
  dollarsProtectedUsd: number;
  amountAuthorizedUsd: number;
  txHash?: string;
  network?: 'base-mainnet' | 'base-sepolia';
  prevHash: string;
  entryHash: string;
}

export interface VerifiedOnChainRecord {
  id: string;
  network: 'base-sepolia' | 'base-mainnet';
  txHash: string;
  contractAddress: string | null;
  deployer: string;
  blockNumber: number;
  gasUsed: string;
  recordedAtMs: number;
  explorerTxUrl: string;
  explorerAddressUrl: string | null;
}

export interface ServerAllowancePolicy {
  dailyLimitUsd: number;
  perTxCapUsd: number;
  dailySpentUsd: number;
  windowStartMs: number;
  emergencyStopped: boolean;
  allowedUpstreamHosts: string[];
  updatedAtMs: number;
}

export interface PublicSafetyBoardSnapshot {
  source: 'server-shared-vault';
  startedAtMs: number;
  daysZeroLoss: number;
  totalDollarsProtectedUsd: number;
  totalDollarsAuthorizedUsd: number;
  threatsBlockedCount: number;
  authorizedCallsCount: number;
  verifiedOnChainCount: number;
  chainIntact: boolean;
  chainHeadHash: string;
  entryCount: number;
  lastDrillAtMs: number | null;
  lastDrillPassedCount: number;
  lastDrillTotalCount: number;
  policy: ServerAllowancePolicy;
  verifiedOnChain: VerifiedOnChainRecord[];
  entries: ServerSafetyEntry[];
}

export interface SafeAgentKeyInfo {
  id: string;
  label: string;
  prefix: string;
  active: boolean;
  createdAtMs: number;
  lastUsedAtMs: number | null;
  requestCount: number;
  blockedCount: number;
  totalSpentUsd: number;
}

export interface AdminAuthStatus {
  mode: 'env' | 'claimed' | 'unclaimed';
  requiresBootstrap: boolean;
  authenticated: boolean;
}

export interface ProxyExecutionResult {
  ok: boolean;
  httpStatus: number;
  verdict: string;
  error?: string;
  agent?: string;
  amountChargedUsd?: number;
  remainingDailyUsd?: number;
  receiptHash?: string;
  upstream?: {
    host: string;
    status: number;
    latencyMs: number;
    body: unknown;
  };
}

type BoardListener = (board: PublicSafetyBoardSnapshot | null) => void;
type AuthListener = (status: AdminAuthStatus) => void;

class ServerVaultClient {
  private board: PublicSafetyBoardSnapshot | null = null;
  private adminToken: string | null = null; // Strictly in JS memory — never localStorage
  private authStatus: AdminAuthStatus = {
    mode: 'unclaimed',
    requiresBootstrap: true,
    authenticated: false,
  };
  private boardListeners: Set<BoardListener> = new Set();
  private authListeners: Set<AuthListener> = new Set();
  private pollTimer: number | null = null;

  public getBoard(): PublicSafetyBoardSnapshot | null {
    return this.board;
  }

  public getAuthStatus(): AdminAuthStatus {
    return this.authStatus;
  }

  public isAdminUnlocked(): boolean {
    return this.adminToken !== null && this.authStatus.authenticated;
  }

  private emitBoard() {
    this.boardListeners.forEach((fn) => fn(this.board));
  }

  private emitAuth() {
    this.authListeners.forEach((fn) => fn(this.authStatus));
  }

  public subscribeBoard(listener: BoardListener): () => void {
    this.boardListeners.add(listener);
    listener(this.board);
    if (!this.board) {
      void this.refreshBoard();
    }
    if (typeof window !== 'undefined' && this.pollTimer === null) {
      this.pollTimer = window.setInterval(() => {
        if (this.boardListeners.size > 0 && !document.hidden) {
          void this.refreshBoard();
        }
      }, 15000);
    }
    return () => {
      this.boardListeners.delete(listener);
      if (this.boardListeners.size === 0 && this.pollTimer !== null) {
        window.clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    };
  }

  public subscribeAuth(listener: AuthListener): () => void {
    this.authListeners.add(listener);
    listener(this.authStatus);
    void this.refreshAuthStatus();
    return () => {
      this.authListeners.delete(listener);
    };
  }

  public async refreshBoard(): Promise<PublicSafetyBoardSnapshot | null> {
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return this.board;
    }
    try {
      const res = await fetch('/api/safety-board');
      const body = await res.json();
      if (res.ok && body.ok && body.board) {
        this.board = body.board as PublicSafetyBoardSnapshot;
        this.emitBoard();
      }
    } catch {
      // Keep last known snapshot on transient network error
    }
    return this.board;
  }

  public async refreshAuthStatus(): Promise<AdminAuthStatus> {
    if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return this.authStatus;
    }
    try {
      const headers: Record<string, string> = {};
      if (this.adminToken) headers.Authorization = `Bearer ${this.adminToken}`;
      const res = await fetch('/api/admin/status', { headers });
      const body = await res.json();
      if (res.ok && body.ok) {
        this.authStatus = {
          mode: body.mode,
          requiresBootstrap: Boolean(body.requiresBootstrap),
          authenticated: Boolean(body.authenticated),
        };
        if (!this.authStatus.authenticated) this.adminToken = null;
        this.emitAuth();
      }
    } catch {
      // Ignore transient error
    }
    return this.authStatus;
  }

  public async bootstrapOperator(passcode: string): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch('/api/admin/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const body = await res.json();
    if (!res.ok || !body.ok || !body.token) {
      return { ok: false, error: body.error || 'Could not claim operator passcode.' };
    }
    this.adminToken = String(body.token);
    this.authStatus = { mode: 'claimed', requiresBootstrap: false, authenticated: true };
    this.emitAuth();
    return { ok: true };
  }

  public async loginOperator(passcode: string): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const body = await res.json();
    if (!res.ok || !body.ok || !body.token) {
      return { ok: false, error: body.error || 'Invalid operator passcode.' };
    }
    this.adminToken = String(body.token);
    this.authStatus = { ...this.authStatus, requiresBootstrap: false, authenticated: true };
    this.emitAuth();
    return { ok: true };
  }

  public lockOperator(): void {
    this.adminToken = null;
    this.authStatus = { ...this.authStatus, authenticated: false };
    this.emitAuth();
  }

  private authHeaders(): Record<string, string> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.adminToken) headers.Authorization = `Bearer ${this.adminToken}`;
    return headers;
  }

  public async updateServerPolicy(patch: {
    dailyLimitUsd?: number;
    perTxCapUsd?: number;
    emergencyStopped?: boolean;
    resetDailySpent?: boolean;
  }): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch('/api/agent-proxy/policy', {
      method: 'PUT',
      headers: this.authHeaders(),
      body: JSON.stringify(patch),
    });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      return { ok: false, error: body.error || 'Failed to update server policy.' };
    }
    if (body.board) {
      this.board = body.board as PublicSafetyBoardSnapshot;
      this.emitBoard();
    }
    return { ok: true };
  }

  public async listAgentKeys(): Promise<SafeAgentKeyInfo[]> {
    if (!this.adminToken) return [];
    const res = await fetch('/api/agent-proxy/keys', { headers: this.authHeaders() });
    const body = await res.json();
    return res.ok && body.ok && Array.isArray(body.keys) ? body.keys : [];
  }

  public async mintAgentKey(label: string): Promise<{
    ok: boolean;
    rawKey?: string;
    key?: SafeAgentKeyInfo;
    error?: string;
  }> {
    const res = await fetch('/api/agent-proxy/keys', {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify({ label }),
    });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      return { ok: false, error: body.error || 'Failed to mint agent key.' };
    }
    return { ok: true, rawKey: body.rawKey, key: body.key };
  }

  public async revokeAgentKey(id: string): Promise<boolean> {
    const res = await fetch(`/api/agent-proxy/keys/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.authHeaders(),
    });
    return res.ok;
  }

  public async executeProxyCall(params: {
    agentKey: string;
    targetUrl: string;
    method?: 'GET' | 'POST';
    amountUsd: number;
    action: string;
    payload?: unknown;
  }): Promise<ProxyExecutionResult> {
    const res = await fetch('/api/agent-proxy/execute', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.agentKey.trim()}`,
      },
      body: JSON.stringify({
        targetUrl: params.targetUrl,
        method: params.method ?? 'GET',
        amountUsd: params.amountUsd,
        action: params.action,
        payload: params.payload,
      }),
    });
    const body = await res.json();
    if (body.board) {
      this.board = body.board as PublicSafetyBoardSnapshot;
      this.emitBoard();
    } else {
      void this.refreshBoard();
    }
    return {
      ok: Boolean(res.ok && body.ok),
      httpStatus: res.status,
      verdict: String(body.verdict || (res.ok ? 'OK' : 'REJECTED')),
      error: body.error,
      agent: body.agent,
      amountChargedUsd: body.amountChargedUsd,
      remainingDailyUsd: body.remainingDailyUsd,
      receiptHash: body.receiptHash,
      upstream: body.upstream,
    };
  }

  public async recordServerDrill(passed: number, total: number): Promise<void> {
    try {
      const res = await fetch('/api/safety-board/drill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passed, total }),
      });
      const body = await res.json();
      if (res.ok && body.ok && body.board) {
        this.board = body.board as PublicSafetyBoardSnapshot;
        this.emitBoard();
      }
    } catch {
      // Ignore
    }
  }

  public async verifyOnChainTxHash(
    network: 'base-sepolia' | 'base-mainnet',
    txHash: string
  ): Promise<{ ok: boolean; record?: VerifiedOnChainRecord; error?: string }> {
    const res = await fetch('/api/onchain/verify-tx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ network, txHash }),
    });
    const body = await res.json();
    if (body.board) {
      this.board = body.board as PublicSafetyBoardSnapshot;
      this.emitBoard();
    }
    if (!res.ok || !body.ok) {
      return { ok: false, error: body.error || 'Transaction could not be verified on-chain.' };
    }
    return { ok: true, record: body.record };
  }
}

export const serverVaultClient = new ServerVaultClient();
