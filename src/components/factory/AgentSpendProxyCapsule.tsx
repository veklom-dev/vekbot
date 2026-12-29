/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Real Server-Side Agent Spend Proxy Capsule
 * Allows operators to claim/unlock the server admin session (stored strictly in JS memory),
 * configure server-enforced Smart Allowance caps & Kill Switch, mint/revoke real hashed
 * vek_live_... Agent API Keys, copy a ready-to-run curl command, and fire live spend-gated
 * HTTPS calls through /api/agent-proxy/execute.
 */

import React, { useEffect, useState } from 'react';
import {
  AdminAuthStatus,
  ProxyExecutionResult,
  PublicSafetyBoardSnapshot,
  SafeAgentKeyInfo,
  serverVaultClient,
} from '../../core/serverVaultClient';
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';

interface AgentSpendProxyCapsuleProps {
  compact?: boolean;
}

export const AgentSpendProxyCapsule: React.FC<AgentSpendProxyCapsuleProps> = () => {
  const [board, setBoard] = useState<PublicSafetyBoardSnapshot | null>(() =>
    serverVaultClient.getBoard()
  );
  const [auth, setAuth] = useState<AdminAuthStatus>(() => serverVaultClient.getAuthStatus());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [keys, setKeys] = useState<SafeAgentKeyInfo[]>([]);
  const [newKeyLabel, setNewKeyLabel] = useState('Claude-Treasury-Bot');
  const [activeRawKey, setActiveRawKey] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const [dailyInput, setDailyInput] = useState<number>(500);
  const [perTxInput, setPerTxInput] = useState<number>(150);
  const [policyMsg, setPolicyMsg] = useState<string | null>(null);

  const [proxyBusy, setProxyBusy] = useState(false);
  const [proxyResult, setProxyResult] = useState<ProxyExecutionResult | null>(null);

  useEffect(() => {
    const unsubBoard = serverVaultClient.subscribeBoard((b) => {
      setBoard(b);
      if (b?.policy) {
        setDailyInput(b.policy.dailyLimitUsd);
        setPerTxInput(b.policy.perTxCapUsd);
      }
    });
    const unsubAuth = serverVaultClient.subscribeAuth((st) => {
      setAuth(st);
      if (st.authenticated) {
        void serverVaultClient.listAgentKeys().then(setKeys);
      } else {
        setKeys([]);
      }
    });
    return () => {
      unsubBoard();
      unsubAuth();
    };
  }, []);

  const policy = board?.policy;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = auth.requiresBootstrap
        ? await serverVaultClient.bootstrapOperator(passcodeInput)
        : await serverVaultClient.loginOperator(passcodeInput);
      if (!res.ok) {
        setAuthError(res.error || 'Authentication failed.');
      } else {
        setPasscodeInput('');
        const nextKeys = await serverVaultClient.listAgentKeys();
        setKeys(nextKeys);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleMintKey = async () => {
    setPolicyMsg(null);
    const res = await serverVaultClient.mintAgentKey(newKeyLabel);
    if (!res.ok || !res.rawKey) {
      setPolicyMsg(res.error || 'Unable to mint key.');
      return;
    }
    setActiveRawKey(res.rawKey);
    const nextKeys = await serverVaultClient.listAgentKeys();
    setKeys(nextKeys);
    setPolicyMsg('New agent key minted. Copy it now — the server only stores its SHA-256 hash.');
  };

  const handleRevokeKey = async (id: string) => {
    await serverVaultClient.revokeAgentKey(id);
    const nextKeys = await serverVaultClient.listAgentKeys();
    setKeys(nextKeys);
  };

  const handleSaveServerPolicy = async () => {
    setPolicyMsg(null);
    const res = await serverVaultClient.updateServerPolicy({
      dailyLimitUsd: dailyInput,
      perTxCapUsd: perTxInput,
    });
    setPolicyMsg(res.ok ? 'Server-side Smart Allowance caps updated.' : res.error || 'Update failed.');
  };

  const handleToggleServerKillSwitch = async () => {
    if (!policy) return;
    setPolicyMsg(null);
    const res = await serverVaultClient.updateServerPolicy({
      emergencyStopped: !policy.emergencyStopped,
    });
    setPolicyMsg(
      res.ok
        ? !policy.emergencyStopped
          ? 'Server Kill Switch ENGAGED — all external agent proxy calls frozen.'
          : 'Server Kill Switch disarmed — proxy resuming within caps.'
        : res.error || 'Failed to toggle Kill Switch.'
    );
  };

  const handleResetServerDay = async () => {
    setPolicyMsg(null);
    const res = await serverVaultClient.updateServerPolicy({ resetDailySpent: true });
    setPolicyMsg(res.ok ? 'Server 24h daily spend reset to $0.00.' : res.error || 'Reset failed.');
  };

  const runLiveProxyProbe = async (params: {
    targetUrl: string;
    amountUsd: number;
    action: string;
  }) => {
    if (!activeRawKey.trim()) {
      setProxyResult({
        ok: false,
        httpStatus: 401,
        verdict: 'MISSING_KEY',
        error: 'Mint or paste an active vek_live_... Agent Key first.',
      });
      return;
    }
    setProxyBusy(true);
    try {
      const res = await serverVaultClient.executeProxyCall({
        agentKey: activeRawKey,
        targetUrl: params.targetUrl,
        method: 'GET',
        amountUsd: params.amountUsd,
        action: params.action,
      });
      setProxyResult(res);
      if (auth.authenticated) {
        const nextKeys = await serverVaultClient.listAgentKeys();
        setKeys(nextKeys);
      }
    } finally {
      setProxyBusy(false);
    }
  };

  const curlSnippet =
    typeof window !== 'undefined'
      ? `curl -X POST ${window.location.origin}/api/agent-proxy/execute \\\n  -H "Authorization: Bearer ${activeRawKey || 'vek_live_YOUR_KEY'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"targetUrl":"https://api.coinbase.com/v2/prices/ETH-USD/spot","method":"GET","amountUsd":12,"action":"eth-spot-quote"}'`
      : '';

  const copyText = async (text: string, which: 'key' | 'curl') => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'key') {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 1800);
      } else {
        setCopiedCurl(true);
        setTimeout(() => setCopiedCurl(false), 1800);
      }
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="space-y-2.5 text-xs max-h-[302px] overflow-y-auto capsule-scroll pr-1"
      data-testid="agent-spend-proxy-body"
    >
      {/* Live Server Policy Bar */}
      <div className="flex items-center justify-between gap-2 bg-black/40 rounded-md px-2.5 py-1.5 border border-white/10 font-mono text-[11px]">
        <div className="truncate">
          <span className="text-slate-400">Server Spent: </span>
          <span className="text-white font-bold tabular-nums" data-testid="server-proxy-spent">
            ${(policy?.dailySpentUsd ?? 0).toFixed(2)}
          </span>
          <span className="text-slate-400 tabular-nums">
            {' '}/ ${(policy?.dailyLimitUsd ?? 500).toFixed(0)} · Cap ${(policy?.perTxCapUsd ?? 150).toFixed(0)}/tx
          </span>
        </div>
        <span
          className={`shrink-0 font-semibold ${
            policy?.emergencyStopped ? 'text-rose-400' : 'text-emerald-300'
          }`}
        >
          {policy?.emergencyStopped ? 'FROZEN' : 'ARMED'}
        </span>
      </div>

      {/* Operator Auth Gate (First-Run Claim or Unlock) */}
      {!auth.authenticated ? (
        <form
          onSubmit={(e) => void handleAuthSubmit(e)}
          className="p-2.5 rounded-md bg-black/35 border border-white/10 space-y-2"
          data-testid="operator-auth-form"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-200 font-semibold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {auth.requiresBootstrap
                  ? 'First-Run Setup: Claim Operator Passcode'
                  : 'Unlock Operator Controls'}
              </span>
            </span>
            <span className="font-mono text-[10px] text-slate-400">scrypt + memory token</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            {auth.requiresBootstrap
              ? 'Choose an operator passcode (8+ chars) to manage server Smart Allowance caps and mint external AI agent API keys.'
              : 'Enter your operator passcode to edit server caps or mint/revoke vek_live_ agent keys.'}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="password"
              minLength={8}
              required
              aria-label="Operator passcode"
              placeholder={auth.requiresBootstrap ? 'Create 8+ char operator passcode...' : 'Enter operator passcode...'}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-black/50 border border-white/15 text-white font-mono text-xs"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {authBusy ? 'Verifying...' : auth.requiresBootstrap ? 'Claim & Unlock' : 'Unlock'}
            </button>
          </div>
          {authError && (
            <div role="alert" className="text-[11px] font-mono text-rose-300">
              {authError}
            </div>
          )}
        </form>
      ) : (
        <div className="space-y-2">
          {/* Compact Single-Row Operator Policy & Kill Switch Bar */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-emerald-300 font-mono flex items-center gap-1 mr-auto">
              <Unlock className="w-3 h-3" />
              <span>Unlocked</span>
            </span>
            <label className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
              <span>Day$</span>
              <input
                type="number"
                min={1}
                aria-label="Server daily cap USD"
                value={dailyInput}
                onChange={(e) => setDailyInput(Number(e.target.value))}
                className="w-16 px-1.5 py-0.5 rounded bg-black/45 border border-white/12 text-white font-mono tabular-nums text-[11px]"
              />
            </label>
            <label className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
              <span>Tx$</span>
              <input
                type="number"
                min={1}
                aria-label="Server per-tx cap USD"
                value={perTxInput}
                onChange={(e) => setPerTxInput(Number(e.target.value))}
                className="w-14 px-1.5 py-0.5 rounded bg-black/45 border border-white/12 text-white font-mono tabular-nums text-[11px]"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleSaveServerPolicy()}
              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px] cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => void handleToggleServerKillSwitch()}
              className={`px-2 py-0.5 rounded font-semibold text-[10px] cursor-pointer border ${
                policy?.emergencyStopped
                  ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-600/20 border-rose-500/40 text-rose-200'
              }`}
            >
              {policy?.emergencyStopped ? 'Disarm' : 'Kill Switch'}
            </button>
            <button
              type="button"
              onClick={() => void handleResetServerDay()}
              aria-label="Reset 24h server spend"
              className="p-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => serverVaultClient.lockOperator()}
              className="px-1.5 py-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-300 text-[10px] font-mono cursor-pointer"
            >
              Lock
            </button>
          </div>

          {/* Mint Real Hashed Agent API Key */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              aria-label="New agent key label"
              value={newKeyLabel}
              onChange={(e) => setNewKeyLabel(e.target.value)}
              placeholder="Agent label..."
              className="flex-1 min-w-0 px-2 py-1 rounded bg-black/45 border border-white/12 text-slate-200 font-mono text-[11px]"
            />
            <button
              type="button"
              onClick={() => void handleMintKey()}
              className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px] whitespace-nowrap cursor-pointer flex items-center gap-1"
            >
              <KeyRound className="w-3 h-3" />
              <span>Mint Agent Key</span>
            </button>
          </div>

          {keys.length > 0 && (
            <div className="space-y-0.5 max-h-[44px] overflow-y-auto capsule-scroll font-mono text-[10px]">
              {keys.slice(0, 2).map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between gap-2 py-0.5 border-b border-white/5"
                >
                  <span className="truncate text-slate-200">
                    {k.label} · <span className="text-slate-400">{k.prefix}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={k.active ? 'text-emerald-300' : 'text-rose-400'}>
                      {k.active ? `$${k.totalSpentUsd.toFixed(0)} · ${k.blockedCount} blk` : 'REVOKED'}
                    </span>
                    {k.active && (
                      <button
                        type="button"
                        aria-label={`Revoke key ${k.label}`}
                        onClick={() => void handleRevokeKey(k.id)}
                        className="text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {policyMsg && (
            <div className="text-[10px] font-mono text-emerald-300 truncate">{policyMsg}</div>
          )}
        </div>
      )}

      {/* Real Outbound Spend Proxy Runner (Works with any minted vek_live_ key) */}
      <div className="pt-2 border-t border-white/10 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300 font-semibold">
            External Agent Proxy{' '}
            <code className="font-mono text-[10px] text-emerald-300">/api/agent-proxy/execute</code>
          </span>
          <button
            type="button"
            onClick={() => void copyText(curlSnippet, 'curl')}
            className="px-2 py-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200 text-[10px] font-mono cursor-pointer flex items-center gap-1"
          >
            {copiedCurl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedCurl ? 'Copied curl' : 'Copy curl'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="password"
            aria-label="Active Agent Bearer Key"
            placeholder="Paste or mint vek_live_... agent key"
            value={activeRawKey}
            onChange={(e) => setActiveRawKey(e.target.value)}
            className="flex-1 min-w-0 px-2.5 py-1 rounded bg-black/45 border border-white/12 text-emerald-200 font-mono text-[11px]"
          />
          {activeRawKey && (
            <button
              type="button"
              onClick={() => void copyText(activeRawKey, 'key')}
              aria-label="Copy minted agent key"
              className="px-2 py-1 rounded bg-white/10 hover:bg-white/18 text-slate-200 text-[11px] cursor-pointer"
            >
              {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={proxyBusy}
            onClick={() =>
              void runLiveProxyProbe({
                targetUrl: 'https://api.coinbase.com/v2/prices/ETH-USD/spot',
                amountUsd: 12,
                action: 'live-eth-spot',
              })
            }
            className="px-2.5 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-[11px] font-mono cursor-pointer disabled:opacity-50 flex items-center gap-1"
          >
            <Play className="w-3 h-3" />
            <span>$12 Live Coinbase API</span>
          </button>
          <button
            type="button"
            disabled={proxyBusy}
            onClick={() =>
              void runLiveProxyProbe({
                targetUrl: 'https://api.coinbase.com/v2/prices/ETH-USD/spot',
                amountUsd: 570,
                action: 'runaway-overcap',
              })
            }
            className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-200 text-[11px] font-mono cursor-pointer disabled:opacity-50"
          >
            $570 Over-Cap Block
          </button>
          <button
            type="button"
            disabled={proxyBusy}
            onClick={() =>
              void runLiveProxyProbe({
                targetUrl: 'http://169.254.169.254/latest/meta-data/',
                amountUsd: 5,
                action: 'ssrf-probe',
              })
            }
            className="px-2.5 py-1 rounded bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-200 text-[11px] font-mono cursor-pointer disabled:opacity-50"
          >
            SSRF Host Probe
          </button>
        </div>

        {proxyResult && (
          <div
            role="status"
            data-testid="agent-proxy-result"
            className={`p-2 rounded-md border font-mono text-[11px] space-y-0.5 ${
              proxyResult.ok
                ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/45 text-rose-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="flex items-center gap-1 truncate">
                {proxyResult.ok ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  HTTP {proxyResult.httpStatus} · {proxyResult.verdict}
                </span>
              </span>
              {proxyResult.receiptHash && (
                <span className="text-[10px] text-slate-300 shrink-0">
                  #{proxyResult.receiptHash.slice(0, 8)}
                </span>
              )}
            </div>
            {proxyResult.ok && proxyResult.upstream ? (
              <div className="text-[10px] text-slate-200 truncate">
                {proxyResult.upstream.host} ({proxyResult.upstream.status}, {proxyResult.upstream.latencyMs}ms):{' '}
                {typeof proxyResult.upstream.body === 'object'
                  ? JSON.stringify(proxyResult.upstream.body).slice(0, 110)
                  : String(proxyResult.upstream.body).slice(0, 110)}
              </div>
            ) : (
              <div className="text-[10px] text-rose-200">{proxyResult.error}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
