/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Server-Side Persistent Public Safety Vault, Smart Allowance Policy Store,
 * Hashed Agent API Key Registry, and Admin Scrypt/HMAC Auth Manager.
 *
 * All safety ledger entries are SHA-256 hash-chained on the server and persisted
 * atomically to disk so clearing browser storage never wipes the shared public record.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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

export interface StoredAgentKey {
  id: string;
  label: string;
  prefix: string;
  keyHash: string;
  active: boolean;
  createdAtMs: number;
  lastUsedAtMs: number | null;
  requestCount: number;
  blockedCount: number;
  totalSpentUsd: number;
}

export interface AdminCredentialRecord {
  saltHex: string;
  hashHex: string;
  claimedAtMs: number;
}

export interface VaultDocument {
  version: 1;
  startedAtMs: number;
  lastLossIncidentAtMs: number | null;
  lastDrillAtMs: number | null;
  lastDrillPassedCount: number;
  lastDrillTotalCount: number;
  policy: ServerAllowancePolicy;
  adminCredential: AdminCredentialRecord | null;
  agentKeys: StoredAgentKey[];
  verifiedOnChain: VerifiedOnChainRecord[];
  entries: ServerSafetyEntry[];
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

export const DEFAULT_ALLOWED_UPSTREAM_HOSTS = [
  'api.coinbase.com',
  'api.coingecko.com',
  'mainnet.base.org',
  'sepolia.base.org',
  'api.github.com',
];

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 250;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

export function computeServerEntryHash(
  entry: Omit<ServerSafetyEntry, 'entryHash'>
): string {
  const canonical = [
    entry.seq,
    entry.id,
    entry.timestampMs,
    entry.kind,
    entry.actor,
    entry.summary,
    entry.dollarsProtectedUsd.toFixed(4),
    entry.amountAuthorizedUsd.toFixed(4),
    entry.txHash ?? '',
    entry.network ?? '',
    entry.prevHash,
  ].join('|');
  return sha256Hex(canonical);
}

/**
 * Verifies the cryptographic SHA-256 hash chain from oldest (seq 1) to newest.
 * Entries are stored newest-first for fast display.
 */
export function verifyServerChain(entriesNewestFirst: ServerSafetyEntry[]): boolean {
  if (entriesNewestFirst.length === 0) return true;
  const chronological = [...entriesNewestFirst].reverse();
  let expectedPrev = '0'.repeat(64);
  for (const item of chronological) {
    if (item.prevHash !== expectedPrev) return false;
    const { entryHash, ...rest } = item;
    if (computeServerEntryHash(rest) !== entryHash) return false;
    expectedPrev = entryHash;
  }
  return true;
}

export function hashPasscodeScrypt(passcode: string, saltHex?: string): { saltHex: string; hashHex: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 32).toString('hex');
  return { saltHex: salt, hashHex: derived };
}

export function verifyPasscodeScrypt(passcode: string, record: AdminCredentialRecord): boolean {
  const candidate = crypto.scryptSync(passcode, record.saltHex, 32);
  const stored = Buffer.from(record.hashHex, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export class ServerVaultStore {
  private readonly filePath: string;
  private readonly sessionSecret: string;
  private doc: VaultDocument;

  constructor(storageFilePath?: string) {
    const baseDir = path.resolve(process.cwd(), 'data');
    const resolved = storageFilePath
      ? path.resolve(storageFilePath)
      : path.join(baseDir, 'veklom-vault.json');
    this.filePath = resolved;
    this.sessionSecret =
      (process.env.VEKLOM_SESSION_SECRET && process.env.VEKLOM_SESSION_SECRET.trim().length >= 16
        ? process.env.VEKLOM_SESSION_SECRET.trim()
        : crypto.randomBytes(32).toString('hex'));
    this.doc = this.loadOrInitialize();
  }

  private createDefaultDoc(nowMs = Date.now()): VaultDocument {
    const genesisBase: Omit<ServerSafetyEntry, 'entryHash'> = {
      id: 'srv-genesis',
      seq: 1,
      timestampMs: nowMs,
      kind: 'ATTACK_DRILL_PASSED',
      actor: 'veklom-server',
      summary: 'Shared Server Safety Vault initialized with SHA-256 hash chain',
      dollarsProtectedUsd: 0,
      amountAuthorizedUsd: 0,
      prevHash: '0'.repeat(64),
    };
    const genesis: ServerSafetyEntry = {
      ...genesisBase,
      entryHash: computeServerEntryHash(genesisBase),
    };
    return {
      version: 1,
      startedAtMs: nowMs,
      lastLossIncidentAtMs: null,
      lastDrillAtMs: null,
      lastDrillPassedCount: 0,
      lastDrillTotalCount: 0,
      policy: {
        dailyLimitUsd: 500,
        perTxCapUsd: 150,
        dailySpentUsd: 0,
        windowStartMs: nowMs,
        emergencyStopped: false,
        allowedUpstreamHosts: [...DEFAULT_ALLOWED_UPSTREAM_HOSTS],
        updatedAtMs: nowMs,
      },
      adminCredential: null,
      agentKeys: [],
      verifiedOnChain: [],
      entries: [genesis],
    };
  }

  private loadOrInitialize(): VaultDocument {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<VaultDocument>;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.entries) && parsed.policy) {
          return {
            ...this.createDefaultDoc(parsed.startedAtMs ?? Date.now()),
            ...parsed,
            policy: {
              ...this.createDefaultDoc().policy,
              ...parsed.policy,
              allowedUpstreamHosts:
                Array.isArray(parsed.policy.allowedUpstreamHosts) &&
                parsed.policy.allowedUpstreamHosts.length > 0
                  ? parsed.policy.allowedUpstreamHosts
                  : [...DEFAULT_ALLOWED_UPSTREAM_HOSTS],
            },
          };
        }
      }
    } catch {
      // Fall through to clean genesis document if file is corrupt
    }
    const fresh = this.createDefaultDoc();
    this.persist(fresh);
    return fresh;
  }

  private persist(doc: VaultDocument = this.doc): void {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(doc, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  private rollWindowIfExpired(nowMs = Date.now()): void {
    if (nowMs - this.doc.policy.windowStartMs >= DAY_MS) {
      this.doc.policy.windowStartMs = nowMs;
      this.doc.policy.dailySpentUsd = 0;
      this.doc.policy.updatedAtMs = nowMs;
      this.persist();
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Admin Authentication (Env Passcode OR One-Time Scrypt Bootstrap Claim)   */
  /* ------------------------------------------------------------------------ */

  public getAdminAuthStatus(): {
    mode: 'env' | 'claimed' | 'unclaimed';
    requiresBootstrap: boolean;
  } {
    const envPass = process.env.VEKLOM_ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0) {
      return { mode: 'env', requiresBootstrap: false };
    }
    if (this.doc.adminCredential) {
      return { mode: 'claimed', requiresBootstrap: false };
    }
    return { mode: 'unclaimed', requiresBootstrap: true };
  }

  public bootstrapAdmin(passcode: string): { ok: true; token: string } | { ok: false; error: string } {
    const status = this.getAdminAuthStatus();
    if (!status.requiresBootstrap) {
      return { ok: false, error: 'Operator passcode is already configured. Please unlock instead.' };
    }
    const clean = passcode.trim();
    if (clean.length < 8 || clean.length > 128) {
      return { ok: false, error: 'Passcode must be between 8 and 128 characters.' };
    }
    const hashed = hashPasscodeScrypt(clean);
    this.doc.adminCredential = {
      ...hashed,
      claimedAtMs: Date.now(),
    };
    this.persist();
    return { ok: true, token: this.issueSessionToken() };
  }

  public loginAdmin(passcode: string): { ok: true; token: string } | { ok: false; error: string } {
    const clean = passcode.trim();
    if (!clean) return { ok: false, error: 'Passcode is required.' };

    const envPass = process.env.VEKLOM_ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0) {
      if (!timingSafeStringEqual(clean, envPass)) {
        return { ok: false, error: 'Invalid operator passcode.' };
      }
      return { ok: true, token: this.issueSessionToken() };
    }

    if (!this.doc.adminCredential) {
      return { ok: false, error: 'No operator passcode claimed yet. Claim one first.' };
    }
    if (!verifyPasscodeScrypt(clean, this.doc.adminCredential)) {
      return { ok: false, error: 'Invalid operator passcode.' };
    }
    return { ok: true, token: this.issueSessionToken() };
  }

  public issueSessionToken(nowMs = Date.now()): string {
    const payload = Buffer.from(
      JSON.stringify({
        role: 'operator',
        iat: nowMs,
        exp: nowMs + SESSION_TTL_MS,
        jti: crypto.randomBytes(8).toString('hex'),
      })
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  public verifySessionToken(authHeader: string | undefined, nowMs = Date.now()): boolean {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', this.sessionSecret)
      .update(payload)
      .digest('base64url');
    if (!timingSafeStringEqual(sig, expectedSig)) return false;
    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        role?: string;
        exp?: number;
      };
      return parsed.role === 'operator' && typeof parsed.exp === 'number' && parsed.exp > nowMs;
    } catch {
      return false;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Public Safety Board & Hash-Chained Event Recording                       */
  /* ------------------------------------------------------------------------ */

  public appendSafetyEvent(input: {
    kind: ServerSafetyEventKind;
    actor: string;
    summary: string;
    dollarsProtectedUsd?: number;
    amountAuthorizedUsd?: number;
    txHash?: string;
    network?: 'base-mainnet' | 'base-sepolia';
  }): ServerSafetyEntry {
    const head = this.doc.entries[0];
    const prevHash = head ? head.entryHash : '0'.repeat(64);
    const seq = head ? head.seq + 1 : 1;
    const protectedUsd =
      typeof input.dollarsProtectedUsd === 'number' &&
      Number.isFinite(input.dollarsProtectedUsd) &&
      input.dollarsProtectedUsd > 0
        ? Math.min(1_000_000_000, Number(input.dollarsProtectedUsd.toFixed(2)))
        : 0;
    const authorizedUsd =
      typeof input.amountAuthorizedUsd === 'number' &&
      Number.isFinite(input.amountAuthorizedUsd) &&
      input.amountAuthorizedUsd > 0
        ? Math.min(1_000_000_000, Number(input.amountAuthorizedUsd.toFixed(2)))
        : 0;

    const base: Omit<ServerSafetyEntry, 'entryHash'> = {
      id: `srv-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`,
      seq,
      timestampMs: Date.now(),
      kind: input.kind,
      actor: input.actor.slice(0, 64),
      summary: input.summary.slice(0, 180),
      dollarsProtectedUsd: protectedUsd,
      amountAuthorizedUsd: authorizedUsd,
      txHash: input.txHash,
      network: input.network,
      prevHash,
    };

    const fullEntry: ServerSafetyEntry = {
      ...base,
      entryHash: computeServerEntryHash(base),
    };

    this.doc.entries = [fullEntry, ...this.doc.entries].slice(0, MAX_ENTRIES);
    this.persist();
    return fullEntry;
  }

  public recordDrillSummary(passed: number, total: number): void {
    this.doc.lastDrillAtMs = Date.now();
    this.doc.lastDrillPassedCount = passed;
    this.doc.lastDrillTotalCount = total;
    this.appendSafetyEvent({
      kind: 'ATTACK_DRILL_PASSED',
      actor: 'security-drill',
      summary: `Live red-team drill verified ${passed}/${total} active server & chain defenses`,
    });
  }

  public getPublicSafetyBoard(nowMs = Date.now()): PublicSafetyBoardSnapshot {
    this.rollWindowIfExpired(nowMs);
    const anchor = this.doc.lastLossIncidentAtMs ?? this.doc.startedAtMs;
    const daysZeroLoss = Math.max(1, Math.floor((nowMs - anchor) / DAY_MS) + 1);

    let totalDollarsProtectedUsd = 0;
    let totalDollarsAuthorizedUsd = 0;
    let threatsBlockedCount = 0;
    let authorizedCallsCount = 0;

    for (const e of this.doc.entries) {
      totalDollarsProtectedUsd += e.dollarsProtectedUsd;
      totalDollarsAuthorizedUsd += e.amountAuthorizedUsd;
      if (
        e.kind === 'OVERSPEND_BLOCKED' ||
        e.kind === 'KILL_SWITCH_BLOCKED' ||
        e.kind === 'SSRF_OR_POLICY_BLOCKED'
      ) {
        threatsBlockedCount += 1;
      } else if (e.kind === 'PROXY_CALL_AUTHORIZED') {
        authorizedCallsCount += 1;
      }
    }

    const chainIntact = verifyServerChain(this.doc.entries);

    return {
      source: 'server-shared-vault',
      startedAtMs: this.doc.startedAtMs,
      daysZeroLoss,
      totalDollarsProtectedUsd: Number(totalDollarsProtectedUsd.toFixed(2)),
      totalDollarsAuthorizedUsd: Number(totalDollarsAuthorizedUsd.toFixed(2)),
      threatsBlockedCount,
      authorizedCallsCount,
      verifiedOnChainCount: this.doc.verifiedOnChain.length,
      chainIntact,
      chainHeadHash: this.doc.entries[0]?.entryHash ?? '0'.repeat(64),
      entryCount: this.doc.entries.length,
      lastDrillAtMs: this.doc.lastDrillAtMs,
      lastDrillPassedCount: this.doc.lastDrillPassedCount,
      lastDrillTotalCount: this.doc.lastDrillTotalCount,
      policy: { ...this.doc.policy },
      verifiedOnChain: this.doc.verifiedOnChain.slice(0, 20),
      entries: this.doc.entries.slice(0, 30),
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Server-Enforced Smart Allowance Policy                                   */
  /* ------------------------------------------------------------------------ */

  public getPolicy(): ServerAllowancePolicy {
    this.rollWindowIfExpired();
    return { ...this.doc.policy };
  }

  public updatePolicy(patch: {
    dailyLimitUsd?: number;
    perTxCapUsd?: number;
    emergencyStopped?: boolean;
    resetDailySpent?: boolean;
  }): ServerAllowancePolicy {
    this.rollWindowIfExpired();
    if (
      typeof patch.dailyLimitUsd === 'number' &&
      Number.isFinite(patch.dailyLimitUsd) &&
      patch.dailyLimitUsd >= 1 &&
      patch.dailyLimitUsd <= 10_000_000
    ) {
      this.doc.policy.dailyLimitUsd = Number(patch.dailyLimitUsd.toFixed(2));
    }
    if (
      typeof patch.perTxCapUsd === 'number' &&
      Number.isFinite(patch.perTxCapUsd) &&
      patch.perTxCapUsd >= 1 &&
      patch.perTxCapUsd <= this.doc.policy.dailyLimitUsd
    ) {
      this.doc.policy.perTxCapUsd = Number(patch.perTxCapUsd.toFixed(2));
    } else if (this.doc.policy.perTxCapUsd > this.doc.policy.dailyLimitUsd) {
      this.doc.policy.perTxCapUsd = this.doc.policy.dailyLimitUsd;
    }
    if (typeof patch.emergencyStopped === 'boolean') {
      this.doc.policy.emergencyStopped = patch.emergencyStopped;
    }
    if (patch.resetDailySpent === true) {
      this.doc.policy.dailySpentUsd = 0;
      this.doc.policy.windowStartMs = Date.now();
    }
    this.doc.policy.updatedAtMs = Date.now();
    this.persist();
    return { ...this.doc.policy };
  }

  /* ------------------------------------------------------------------------ */
  /* Hashed Agent API Key Management (vek_live_...)                           */
  /* ------------------------------------------------------------------------ */

  public listAgentKeys(): Array<Omit<StoredAgentKey, 'keyHash'>> {
    return this.doc.agentKeys.map(({ keyHash: _omit, ...rest }) => rest);
  }

  public createAgentKey(label: string): {
    keyRecord: Omit<StoredAgentKey, 'keyHash'>;
    rawKey: string;
  } {
    const cleanLabel = label.trim().slice(0, 48) || 'Autonomous Agent';
    const rawKey = `vek_live_${crypto.randomBytes(20).toString('hex')}`;
    const record: StoredAgentKey = {
      id: `key-${crypto.randomBytes(6).toString('hex')}`,
      label: cleanLabel,
      prefix: `${rawKey.slice(0, 14)}...`,
      keyHash: sha256Hex(rawKey),
      active: true,
      createdAtMs: Date.now(),
      lastUsedAtMs: null,
      requestCount: 0,
      blockedCount: 0,
      totalSpentUsd: 0,
    };
    this.doc.agentKeys = [record, ...this.doc.agentKeys].slice(0, 25);
    this.persist();
    const { keyHash: _omit, ...safeRecord } = record;
    return { keyRecord: safeRecord, rawKey };
  }

  public revokeAgentKey(id: string): boolean {
    const target = this.doc.agentKeys.find((k) => k.id === id);
    if (!target) return false;
    target.active = false;
    this.persist();
    return true;
  }

  public authenticateAgentKey(rawKey: string): StoredAgentKey | null {
    if (!rawKey || !rawKey.startsWith('vek_live_')) return null;
    const candidateHash = sha256Hex(rawKey);
    for (const k of this.doc.agentKeys) {
      if (k.active && timingSafeStringEqual(k.keyHash, candidateHash)) {
        return k;
      }
    }
    return null;
  }

  /**
   * Evaluates a real agent spend request against the server-side Smart Allowance policy.
   * Atomically commits the debit when allowed, or logs the protected dollars to the
   * shared Public Safety Board when blocked.
   */
  public evaluateAndRecordAgentSpend(params: {
    keyId: string;
    agentLabel: string;
    amountUsd: number;
    action: string;
    targetHost: string;
  }): {
    allowed: boolean;
    httpStatus: number;
    reason: string;
    remainingDailyUsd: number;
    receiptHash: string;
  } {
    this.rollWindowIfExpired();
    const keyRecord = this.doc.agentKeys.find((k) => k.id === params.keyId);
    const amount = Number(params.amountUsd);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
      return {
        allowed: false,
        httpStatus: 400,
        reason: 'Spend amount must be a positive finite USD value.',
        remainingDailyUsd: Math.max(0, this.doc.policy.dailyLimitUsd - this.doc.policy.dailySpentUsd),
        receiptHash: this.doc.entries[0]?.entryHash ?? '0'.repeat(64),
      };
    }

    if (this.doc.policy.emergencyStopped) {
      if (keyRecord) {
        keyRecord.blockedCount += 1;
        keyRecord.lastUsedAtMs = Date.now();
      }
      const entry = this.appendSafetyEvent({
        kind: 'KILL_SWITCH_BLOCKED',
        actor: params.agentLabel,
        summary: `Kill Switch halted $${amount.toFixed(2)} call to ${params.targetHost} (${params.action})`,
        dollarsProtectedUsd: amount,
      });
      return {
        allowed: false,
        httpStatus: 403,
        reason: 'Server Emergency Kill Switch is engaged — all agent spend is frozen.',
        remainingDailyUsd: Math.max(0, this.doc.policy.dailyLimitUsd - this.doc.policy.dailySpentUsd),
        receiptHash: entry.entryHash,
      };
    }

    if (amount > this.doc.policy.perTxCapUsd) {
      if (keyRecord) {
        keyRecord.blockedCount += 1;
        keyRecord.lastUsedAtMs = Date.now();
      }
      const entry = this.appendSafetyEvent({
        kind: 'OVERSPEND_BLOCKED',
        actor: params.agentLabel,
        summary: `Blocked $${amount.toFixed(2)} call to ${params.targetHost} (exceeds $${this.doc.policy.perTxCapUsd.toFixed(0)} per-tx cap)`,
        dollarsProtectedUsd: amount,
      });
      return {
        allowed: false,
        httpStatus: 402,
        reason: `Requested $${amount.toFixed(2)} exceeds server per-transaction cap of $${this.doc.policy.perTxCapUsd.toFixed(2)}.`,
        remainingDailyUsd: Math.max(0, this.doc.policy.dailyLimitUsd - this.doc.policy.dailySpentUsd),
        receiptHash: entry.entryHash,
      };
    }

    if (this.doc.policy.dailySpentUsd + amount > this.doc.policy.dailyLimitUsd) {
      if (keyRecord) {
        keyRecord.blockedCount += 1;
        keyRecord.lastUsedAtMs = Date.now();
      }
      const remaining = Math.max(0, this.doc.policy.dailyLimitUsd - this.doc.policy.dailySpentUsd);
      const entry = this.appendSafetyEvent({
        kind: 'OVERSPEND_BLOCKED',
        actor: params.agentLabel,
        summary: `Blocked $${amount.toFixed(2)} call to ${params.targetHost} (only $${remaining.toFixed(2)} daily budget left)`,
        dollarsProtectedUsd: amount,
      });
      return {
        allowed: false,
        httpStatus: 402,
        reason: `Requested $${amount.toFixed(2)} exceeds remaining daily budget ($${remaining.toFixed(2)} of $${this.doc.policy.dailyLimitUsd.toFixed(2)}).`,
        remainingDailyUsd: remaining,
        receiptHash: entry.entryHash,
      };
    }

    // Approved: atomically debit allowance before outbound upstream execution
    this.doc.policy.dailySpentUsd = Number((this.doc.policy.dailySpentUsd + amount).toFixed(2));
    if (keyRecord) {
      keyRecord.requestCount += 1;
      keyRecord.totalSpentUsd = Number((keyRecord.totalSpentUsd + amount).toFixed(2));
      keyRecord.lastUsedAtMs = Date.now();
    }
    const remainingDailyUsd = Number(
      Math.max(0, this.doc.policy.dailyLimitUsd - this.doc.policy.dailySpentUsd).toFixed(2)
    );
    const entry = this.appendSafetyEvent({
      kind: 'PROXY_CALL_AUTHORIZED',
      actor: params.agentLabel,
      summary: `Authorized $${amount.toFixed(2)} outbound call → ${params.targetHost} (${params.action})`,
      amountAuthorizedUsd: amount,
    });

    return {
      allowed: true,
      httpStatus: 200,
      reason: 'Authorized within server Smart Allowance caps.',
      remainingDailyUsd,
      receiptHash: entry.entryHash,
    };
  }

  public recordBlockedPolicyAttempt(actor: string, summary: string, amountUsd = 0): ServerSafetyEntry {
    return this.appendSafetyEvent({
      kind: 'SSRF_OR_POLICY_BLOCKED',
      actor,
      summary,
      dollarsProtectedUsd: amountUsd,
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Verified On-Chain Deployments & Transactions                             */
  /* ------------------------------------------------------------------------ */

  public recordVerifiedOnChainReceipt(receipt: Omit<VerifiedOnChainRecord, 'id' | 'recordedAtMs'>): VerifiedOnChainRecord {
    const existing = this.doc.verifiedOnChain.find(
      (r) => r.txHash.toLowerCase() === receipt.txHash.toLowerCase()
    );
    if (existing) return existing;

    const record: VerifiedOnChainRecord = {
      ...receipt,
      id: `tx-${crypto.randomBytes(5).toString('hex')}`,
      recordedAtMs: Date.now(),
    };
    this.doc.verifiedOnChain = [record, ...this.doc.verifiedOnChain].slice(0, 50);
    this.appendSafetyEvent({
      kind: record.contractAddress ? 'ONCHAIN_CONTRACT_DEPLOYED' : 'ONCHAIN_TX_VERIFIED',
      actor: record.deployer,
      summary: record.contractAddress
        ? `Verified VeklomAuthorityGate deployed on ${record.network} (${record.contractAddress.slice(0, 10)}...)`
        : `Verified Base on-chain gate transaction on ${record.network} (Block #${record.blockNumber})`,
      txHash: record.txHash,
      network: record.network,
    });
    return record;
  }
}
