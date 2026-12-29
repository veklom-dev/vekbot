/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Express + Vite Full-Stack Server (Port 4500 — clear of CapabilityOS :3000)
 * 1. Strictly allowlisted read-only Base L2 / Base Sepolia JSON-RPC proxy (/api/base-rpc)
 * 2. Real Shared Server-Side Public Safety Board with SHA-256 hash chaining (/api/safety-board)
 * 3. Real Server-Enforced Smart Allowance & Agent Spend Proxy (/api/agent-proxy/*)
 * 4. Real Base Sepolia / Base Mainnet on-chain receipt verifier (/api/onchain/verify-tx)
 */

import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ServerVaultStore } from './server/vaultStore.js';
import {
  scanOutboundPayloadSafety,
  validateProxyTargetUrlSync,
  verifyPublicDnsResolution,
} from './server/agentProxy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type BaseNetwork = 'base-mainnet' | 'base-sepolia';

const ALLOWED_RPC_METHODS = new Set<string>([
  'eth_chainId',
  'eth_blockNumber',
  'eth_gasPrice',
  'eth_getBlockByNumber',
  'eth_getBalance',
  'eth_getCode',
  'eth_call',
  'eth_getTransactionCount',
  'eth_getTransactionReceipt',
]);

const DEFAULT_RPC_POOLS: Record<BaseNetwork, string[]> = {
  'base-mainnet': [
    'https://mainnet.base.org',
    'https://base-rpc.publicnode.com',
    'https://1rpc.io/base',
  ],
  'base-sepolia': [
    'https://sepolia.base.org',
    'https://base-sepolia-rpc.publicnode.com',
  ],
};

const TX_HASH_REGEX = /^0x[a-fA-F0-9]{64}$/;

function isSafeHttpsRpcUrl(raw: string | undefined): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function getRpcPool(network: BaseNetwork): string[] {
  const customEnv =
    network === 'base-mainnet'
      ? process.env.BASE_MAINNET_RPC_URL
      : process.env.BASE_SEPOLIA_RPC_URL;
  const pool = [...DEFAULT_RPC_POOLS[network]];
  if (isSafeHttpsRpcUrl(customEnv)) {
    pool.unshift(customEnv.trim());
  }
  return pool;
}

async function forwardJsonRpc(
  network: BaseNetwork,
  payload: unknown
): Promise<{ data: unknown; rpcHost: string; latencyMs: number }> {
  const pool = getRpcPool(network);
  let lastError = 'All upstream Base RPC nodes failed';

  for (const rpcUrl of pool) {
    const start = performance.now();
    try {
      const response = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(6500),
      });

      if (!response.ok) {
        lastError = `HTTP ${response.status} from ${new URL(rpcUrl).hostname}`;
        continue;
      }

      const data = await response.json();
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      return { data, rpcHost: new URL(rpcUrl).hostname, latencyMs };
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'RPC timeout';
    }
  }

  throw new Error(lastError);
}

function validateRpcCall(item: unknown): { method: string; params: unknown[] } | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Record<string, unknown>;
  if (typeof obj.method !== 'string' || !ALLOWED_RPC_METHODS.has(obj.method)) {
    return null;
  }
  const params = Array.isArray(obj.params) ? obj.params : [];
  if (params.length > 4) return null;
  return { method: obj.method, params };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 4500;
  const vault = new ServerVaultStore();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '24kb' }));

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    if (!vault.verifySessionToken(req.headers.authorization)) {
      res.status(401).json({ ok: false, error: 'Operator authentication required.' });
      return;
    }
    next();
  };

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'veklom-command-factory',
      features: ['base-rpc-proxy', 'shared-safety-vault', 'agent-spend-proxy', 'onchain-verifier'],
    });
  });

  /* ------------------------------------------------------------------------ */
  /* 1. Shared Public Safety Board (Server-Hosted, SHA-256 Hash-Chained)      */
  /* ------------------------------------------------------------------------ */

  app.get('/api/safety-board', (_req, res) => {
    res.json({ ok: true, board: vault.getPublicSafetyBoard() });
  });

  app.post('/api/safety-board/drill', (req, res) => {
    const passed = Number(req.body?.passed);
    const total = Number(req.body?.total);
    if (
      !Number.isInteger(passed) ||
      !Number.isInteger(total) ||
      total < 1 ||
      total > 20 ||
      passed < 0 ||
      passed > total
    ) {
      res.status(400).json({ ok: false, error: 'Invalid drill counts.' });
      return;
    }
    vault.recordDrillSummary(passed, total);
    res.json({ ok: true, board: vault.getPublicSafetyBoard() });
  });

  /* ------------------------------------------------------------------------ */
  /* 2. Operator Auth (Env Passcode OR First-Run Scrypt Claim + Bearer Token) */
  /* ------------------------------------------------------------------------ */

  app.get('/api/admin/status', (req, res) => {
    const status = vault.getAdminAuthStatus();
    const authenticated = vault.verifySessionToken(req.headers.authorization);
    res.json({ ok: true, ...status, authenticated });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = vault.bootstrapAdmin(passcode);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true, token: result.token });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = vault.loginAdmin(passcode);
    if (!result.ok) {
      res.status(401).json(result);
      return;
    }
    res.json({ ok: true, token: result.token });
  });

  /* ------------------------------------------------------------------------ */
  /* 3. Server-Enforced Smart Allowance Policy & Agent API Keys               */
  /* ------------------------------------------------------------------------ */

  app.get('/api/agent-proxy/policy', (_req, res) => {
    res.json({ ok: true, policy: vault.getPolicy() });
  });

  app.put('/api/agent-proxy/policy', requireAdmin, (req, res) => {
    const { dailyLimitUsd, perTxCapUsd, emergencyStopped, resetDailySpent } = req.body ?? {};
    const updated = vault.updatePolicy({
      dailyLimitUsd: typeof dailyLimitUsd === 'number' ? dailyLimitUsd : undefined,
      perTxCapUsd: typeof perTxCapUsd === 'number' ? perTxCapUsd : undefined,
      emergencyStopped: typeof emergencyStopped === 'boolean' ? emergencyStopped : undefined,
      resetDailySpent: resetDailySpent === true,
    });
    res.json({ ok: true, policy: updated, board: vault.getPublicSafetyBoard() });
  });

  app.get('/api/agent-proxy/keys', requireAdmin, (_req, res) => {
    res.json({ ok: true, keys: vault.listAgentKeys() });
  });

  app.post('/api/agent-proxy/keys', requireAdmin, (req, res) => {
    const label = typeof req.body?.label === 'string' ? req.body.label : 'Autonomous Agent';
    const created = vault.createAgentKey(label);
    res.status(201).json({ ok: true, key: created.keyRecord, rawKey: created.rawKey });
  });

  app.delete('/api/agent-proxy/keys/:id', requireAdmin, (req, res) => {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    if (!vault.revokeAgentKey(id)) {
      res.status(404).json({ ok: false, error: 'Agent key not found.' });
      return;
    }
    res.json({ ok: true, keys: vault.listAgentKeys() });
  });

  /* ------------------------------------------------------------------------ */
  /* 4. Real Server-Side Agent Spend Proxy (/api/agent-proxy/execute)         */
  /* ------------------------------------------------------------------------ */

  app.post('/api/agent-proxy/execute', async (req, res) => {
    const authHeader = req.headers.authorization;
    const rawKey = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const agentKey = vault.authenticateAgentKey(rawKey);
    if (!agentKey) {
      res.status(401).json({
        ok: false,
        verdict: 'UNAUTHORIZED_KEY',
        error: 'Valid active Authorization: Bearer vek_live_... key required.',
      });
      return;
    }

    const { targetUrl, method, amountUsd, action, payload } = req.body ?? {};
    const safeMethod = method === 'POST' ? 'POST' : 'GET';
    const cleanAction =
      typeof action === 'string' && action.trim().length > 0
        ? action.trim().slice(0, 64)
        : 'api-call';
    const numericAmount = Number(amountUsd);

    const policy = vault.getPolicy();

    // 1. Validate URL scheme + host allowlist (SSRF protection)
    const urlCheck = validateProxyTargetUrlSync(
      typeof targetUrl === 'string' ? targetUrl : '',
      policy.allowedUpstreamHosts
    );
    if (!urlCheck.ok) {
      const entry = vault.recordBlockedPolicyAttempt(
        agentKey.label,
        `Blocked unapproved outbound target (${urlCheck.reason})`,
        Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0
      );
      res.status(403).json({
        ok: false,
        verdict: 'BLOCKED_SSRF_OR_HOST',
        error: urlCheck.reason,
        receiptHash: entry.entryHash,
        board: vault.getPublicSafetyBoard(),
      });
      return;
    }

    // 2. Scan payload for prompt injection / secret exfiltration
    const payloadScan = scanOutboundPayloadSafety(payload);
    if (!payloadScan.safe) {
      const entry = vault.recordBlockedPolicyAttempt(
        agentKey.label,
        `Blocked payload egress (${payloadScan.reason})`,
        Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0
      );
      res.status(403).json({
        ok: false,
        verdict: 'BLOCKED_PAYLOAD_SAFETY',
        error: payloadScan.reason,
        receiptHash: entry.entryHash,
        board: vault.getPublicSafetyBoard(),
      });
      return;
    }

    // 3. Enforce Server Smart Allowance caps + Kill Switch BEFORE any outbound call
    const spendVerdict = vault.evaluateAndRecordAgentSpend({
      keyId: agentKey.id,
      agentLabel: agentKey.label,
      amountUsd: numericAmount,
      action: cleanAction,
      targetHost: urlCheck.host,
    });

    res.setHeader('X-Veklom-Remaining-Daily-Usd', spendVerdict.remainingDailyUsd.toFixed(2));
    res.setHeader('X-Veklom-Receipt-Hash', spendVerdict.receiptHash);

    if (!spendVerdict.allowed) {
      res.status(spendVerdict.httpStatus).json({
        ok: false,
        verdict: 'BLOCKED_BY_ALLOWANCE_GATE',
        error: spendVerdict.reason,
        remainingDailyUsd: spendVerdict.remainingDailyUsd,
        receiptHash: spendVerdict.receiptHash,
        board: vault.getPublicSafetyBoard(),
      });
      return;
    }

    // 4. Verify DNS resolves exclusively to public IPs before dispatching real HTTPS call
    const dnsCheck = await verifyPublicDnsResolution(urlCheck.host);
    if (!dnsCheck.ok) {
      const entry = vault.recordBlockedPolicyAttempt(
        agentKey.label,
        `DNS SSRF guard blocked ${urlCheck.host} (${dnsCheck.reason})`,
        0
      );
      res.status(403).json({
        ok: false,
        verdict: 'BLOCKED_DNS_SSRF',
        error: dnsCheck.reason,
        receiptHash: entry.entryHash,
      });
      return;
    }

    // 5. Execute real outbound HTTPS request on behalf of the agent
    const start = performance.now();
    try {
      const outboundHeaders: Record<string, string> = {
        Accept: 'application/json',
        'User-Agent': 'Veklom-Agent-Spend-Proxy/1.0',
      };
      if (safeMethod === 'POST') {
        outboundHeaders['Content-Type'] = 'application/json';
      }
      // Optional server-side credential injection — agent never sees this secret
      if (process.env.AGENT_UPSTREAM_API_KEY && process.env.AGENT_UPSTREAM_API_KEY.trim().length > 0) {
        outboundHeaders['X-Upstream-Api-Key'] = process.env.AGENT_UPSTREAM_API_KEY.trim();
      }

      const upstreamRes = await fetch(urlCheck.url.toString(), {
        method: safeMethod,
        headers: outboundHeaders,
        body: safeMethod === 'POST' && payload !== undefined ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(6500),
      });

      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const rawText = await upstreamRes.text();
      const previewText = rawText.slice(0, 1500);
      let parsedBody: unknown = previewText;
      try {
        parsedBody = JSON.parse(previewText);
      } catch {
        // Keep sanitized text preview
      }

      res.json({
        ok: true,
        verdict: 'AUTHORIZED_AND_EXECUTED',
        agent: agentKey.label,
        amountChargedUsd: Number(numericAmount.toFixed(2)),
        remainingDailyUsd: spendVerdict.remainingDailyUsd,
        receiptHash: spendVerdict.receiptHash,
        upstream: {
          host: urlCheck.host,
          status: upstreamRes.status,
          latencyMs,
          body: parsedBody,
        },
        board: vault.getPublicSafetyBoard(),
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        verdict: 'UPSTREAM_UNAVAILABLE',
        error: err instanceof Error ? err.message : 'Upstream host failed to respond',
        receiptHash: spendVerdict.receiptHash,
        remainingDailyUsd: spendVerdict.remainingDailyUsd,
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* 5. Real On-Chain Base Sepolia / Base Mainnet Receipt Verifier            */
  /* ------------------------------------------------------------------------ */

  app.post('/api/onchain/verify-tx', async (req, res) => {
    const { network, txHash } = req.body ?? {};
    if (network !== 'base-mainnet' && network !== 'base-sepolia') {
      res.status(400).json({ ok: false, error: 'Invalid network. Use base-sepolia or base-mainnet.' });
      return;
    }
    if (typeof txHash !== 'string' || !TX_HASH_REGEX.test(txHash.trim())) {
      res.status(400).json({ ok: false, error: 'Invalid 66-character 0x transaction hash.' });
      return;
    }
    const cleanHash = txHash.trim();

    try {
      const { data } = await forwardJsonRpc(network, {
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_getTransactionReceipt',
        params: [cleanHash],
      });
      const receipt = (data as { result?: Record<string, unknown> | null })?.result;
      if (!receipt || receipt.status !== '0x1') {
        res.status(404).json({
          ok: false,
          error: receipt
            ? 'Transaction reverted on-chain (status != 0x1).'
            : 'Transaction receipt not yet indexed on Base RPC.',
        });
        return;
      }

      const explorerBase =
        network === 'base-mainnet' ? 'https://basescan.org' : 'https://sepolia.basescan.org';
      const contractAddress =
        typeof receipt.contractAddress === 'string' && /^0x[a-fA-F0-9]{40}$/.test(receipt.contractAddress)
          ? receipt.contractAddress
          : null;
      const deployer =
        typeof receipt.from === 'string' && /^0x[a-fA-F0-9]{40}$/.test(receipt.from)
          ? receipt.from
          : '0x0000000000000000000000000000000000000000';
      const blockNumber =
        typeof receipt.blockNumber === 'string' ? Number(BigInt(receipt.blockNumber)) : 0;
      const gasUsed =
        typeof receipt.gasUsed === 'string' ? BigInt(receipt.gasUsed).toString() : '0';

      const record = vault.recordVerifiedOnChainReceipt({
        network,
        txHash: cleanHash,
        contractAddress,
        deployer,
        blockNumber,
        gasUsed,
        explorerTxUrl: `${explorerBase}/tx/${cleanHash}`,
        explorerAddressUrl: contractAddress ? `${explorerBase}/address/${contractAddress}` : null,
      });

      res.json({ ok: true, record, board: vault.getPublicSafetyBoard() });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to verify transaction on Base RPC.',
      });
    }
  });

  /* ------------------------------------------------------------------------ */
  /* 6. Strictly Allowlisted Read-Only Base L2 / Base Sepolia JSON-RPC Proxy  */
  /* ------------------------------------------------------------------------ */

  app.post('/api/base-rpc', async (req, res) => {
    const { network, method, params } = req.body ?? {};
    if (network !== 'base-mainnet' && network !== 'base-sepolia') {
      res.status(400).json({ error: 'Invalid network. Expected base-mainnet or base-sepolia.' });
      return;
    }

    const validated = validateRpcCall({ method, params });
    if (!validated) {
      res.status(400).json({ error: 'Unsupported or invalid read-only RPC method.' });
      return;
    }

    try {
      const rpcBody = {
        jsonrpc: '2.0',
        id: 1,
        method: validated.method,
        params: validated.params,
      };
      const { data, rpcHost, latencyMs } = await forwardJsonRpc(network, rpcBody);
      res.json({ ok: true, rpcHost, latencyMs, rpc: data });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Upstream Base RPC unavailable',
      });
    }
  });

  app.post('/api/base-rpc/batch', async (req, res) => {
    const { network, calls } = req.body ?? {};
    if (network !== 'base-mainnet' && network !== 'base-sepolia') {
      res.status(400).json({ error: 'Invalid network. Expected base-mainnet or base-sepolia.' });
      return;
    }
    if (!Array.isArray(calls) || calls.length === 0 || calls.length > 8) {
      res.status(400).json({ error: 'calls must be an array of 1 to 8 read-only RPC calls.' });
      return;
    }

    const batchPayload: Array<{ jsonrpc: '2.0'; id: number; method: string; params: unknown[] }> = [];
    for (let i = 0; i < calls.length; i++) {
      const validated = validateRpcCall(calls[i]);
      if (!validated) {
        res.status(400).json({ error: `Call #${i + 1} uses an unsupported RPC method.` });
        return;
      }
      batchPayload.push({
        jsonrpc: '2.0',
        id: i + 1,
        method: validated.method,
        params: validated.params,
      });
    }

    try {
      const { data, rpcHost, latencyMs } = await forwardJsonRpc(network, batchPayload);
      res.json({ ok: true, rpcHost, latencyMs, results: Array.isArray(data) ? data : [data] });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Upstream Base RPC unavailable',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Veklom Command Factory + Base L2 + Agent Spend Proxy listening on http://localhost:${PORT}`);
  });
}

startServer();
