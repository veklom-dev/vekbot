/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Real Base L2 (8453) & Base Sepolia (84532) On-Chain Reader & EVM Pre-Flight Engine.
 * Zero mock data: encodes real EVM ABI calldata, calls live Base RPC nodes via /api/base-rpc,
 * decodes real ETH + Circle USDC balances, inspects Gnosis Safe thresholds/owners,
 * and runs real eth_call dry-run simulations paired with Smart Allowance rules.
 */

export type BaseNetworkId = 'base-mainnet' | 'base-sepolia';

export interface BaseNetworkMeta {
  id: BaseNetworkId;
  name: string;
  chainId: number;
  usdcAddress: string;
  explorerUrl: string;
  presets: Array<{ label: string; address: string; note: string }>;
}

export const BASE_NETWORKS: Record<BaseNetworkId, BaseNetworkMeta> = {
  'base-mainnet': {
    id: 'base-mainnet',
    name: 'Base Mainnet',
    chainId: 8453,
    usdcAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    explorerUrl: 'https://basescan.org',
    presets: [
      {
        label: 'Coinbase Base Treasury',
        address: '0x3304E22DDaa22bCdC5fCa2269b418046aE7b566A',
        note: 'Live Base ETH + Circle USDC wallet',
      },
      {
        label: 'Aave V3 Base USDC',
        address: '0x4e65fE4DbA92790696d040ac24Aa414708F5c0AB',
        note: 'Live Base aBasUSDC lending pool',
      },
      {
        label: 'Uniswap V3 USDC Pool',
        address: '0xd0b53D9277642d899DF5C87A3966A349A798F224',
        note: 'Live Base WETH/USDC liquidity pool',
      },
    ],
  },
  'base-sepolia': {
    id: 'base-sepolia',
    name: 'Base Sepolia',
    chainId: 84532,
    usdcAddress: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
    explorerUrl: 'https://sepolia.basescan.org',
    presets: [
      {
        label: 'Circle USDC (Sepolia)',
        address: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
        note: 'Official Base Sepolia USDC token',
      },
      {
        label: 'Base Sepolia Fee Vault',
        address: '0x4200000000000000000000000000000000000011',
        note: 'Base sequencer fee vault',
      },
    ],
  },
};

export interface LiveBaseSnapshot {
  network: BaseNetworkId;
  chainId: number;
  rpcHost: string;
  rpcLatencyMs: number;
  blockNumber: number;
  blockTimestampSec: number;
  gasPriceGwei: string;
  address: string;
  accountType: 'EOA' | 'Smart Contract' | 'Gnosis Safe';
  ethBalanceFormatted: string;
  usdcBalanceFormatted: string;
  usdcBalanceRaw: bigint;
  txNonce: number;
  safeThreshold: number | null;
  safeOwners: string[];
  safeNonce: number | null;
  fetchedAtMs: number;
  error: string | null;
}

export interface EvmPreflightResult {
  network: BaseNetworkId;
  blockNumber: number;
  rpcHost: string;
  rpcLatencyMs: number;
  fromAddress: string;
  toAddress: string;
  amountUsd: number;
  allowanceAllowed: boolean;
  allowanceReason: string;
  evmExecuted: boolean;
  evmSuccess: boolean;
  evmVerdict: string;
  rawError: string | null;
}

/* -------------------------------------------------------------------------- */
/* Pure EVM ABI Encoders, Decoders & BigInt Formatters (100% Unit-Tested)     */
/* -------------------------------------------------------------------------- */

const ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

export function isValidEvmAddress(address: string): boolean {
  return ADDRESS_REGEX.test(address.trim());
}

export function padAddress32(address: string): string {
  const clean = address.trim().toLowerCase().replace(/^0x/, '');
  return clean.padStart(64, '0');
}

export function padUint256(value: bigint): string {
  if (value < 0n) throw new Error('uint256 cannot be negative');
  return value.toString(16).padStart(64, '0');
}

// ERC-20 balanceOf(address) -> selector 0x70a08231
export function encodeErc20BalanceOf(address: string): string {
  if (!isValidEvmAddress(address)) throw new Error('Invalid EVM address');
  return `0x70a08231${padAddress32(address)}`;
}

// ERC-20 transfer(address,uint256) -> selector 0xa9059cbb
export function encodeErc20Transfer(to: string, amountRaw: bigint): string {
  if (!isValidEvmAddress(to)) throw new Error('Invalid recipient EVM address');
  return `0xa9059cbb${padAddress32(to)}${padUint256(amountRaw)}`;
}

// Gnosis Safe view selectors
export const SAFE_SELECTORS = {
  getThreshold: '0xe75235b8',
  nonce: '0xaffed0e0',
  getOwners: '0xa0e67e2b',
} as const;

export function decodeUint256(hex: string | null | undefined): bigint {
  if (!hex || typeof hex !== 'string' || hex === '0x') return 0n;
  try {
    return BigInt(hex);
  } catch {
    return 0n;
  }
}

/**
 * Decodes ABI-encoded dynamic address[] (e.g., Gnosis Safe getOwners()).
 */
export function decodeAddressArray(hex: string | null | undefined): string[] {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('0x')) return [];
  const body = hex.slice(2);
  // Minimum: 32B offset + 32B length = 128 hex chars
  if (body.length < 128) return [];
  try {
    const offsetBytes = Number(BigInt(`0x${body.slice(0, 64)}`));
    const lenStart = offsetBytes * 2;
    if (lenStart + 64 > body.length) return [];
    const count = Number(BigInt(`0x${body.slice(lenStart, lenStart + 64)}`));
    if (!Number.isFinite(count) || count <= 0 || count > 64) return [];

    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      const slotStart = lenStart + 64 + i * 64;
      if (slotStart + 64 > body.length) break;
      const word = body.slice(slotStart, slotStart + 64);
      out.push(`0x${word.slice(24)}`);
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Formats a raw BigInt token/wei amount into a clean decimal string without float drift.
 */
export function formatUnits(raw: bigint, decimals: number, maxFraction = 4): string {
  const negative = raw < 0n;
  const abs = negative ? -raw : raw;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const rem = abs % base;

  const wholeWithCommas = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (maxFraction <= 0) return `${negative ? '-' : ''}${wholeWithCommas}`;

  const fracFull = rem.toString().padStart(decimals, '0');
  const fracSliced = fracFull.slice(0, maxFraction);
  // Keep at least 2 fraction digits for fiat-like USDC (decimals === 6)
  const trimmed =
    decimals === 6
      ? fracSliced.padEnd(2, '0')
      : fracSliced.replace(/0+$/, '') || '0';

  return `${negative ? '-' : ''}${wholeWithCommas}.${trimmed}`;
}

export function usdToUsdcRaw(amountUsd: number): bigint {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return 0n;
  return BigInt(Math.round(amountUsd * 1_000_000));
}

export function decodeRevertReason(errMsg: string | null | undefined): string {
  if (!errMsg) return 'Execution reverted on Base L2 EVM';
  const cleaned = errMsg.replace(/^execution reverted:\s*/i, '').trim();
  return cleaned.length > 0 ? cleaned : 'Execution reverted on Base L2 EVM';
}

/**
 * Combines Smart Allowance gate enforcement with a live Base L2 eth_call dry-run verdict.
 */
export function summarizePreflightVerdict(input: {
  allowanceAllowed: boolean;
  allowanceReason: string;
  evmExecuted: boolean;
  evmSuccess: boolean;
  evmError?: string | null;
}): { verdict: string; status: 'BLOCKED_BY_GATE' | 'EVM_WOULD_PASS' | 'EVM_WOULD_REVERT' } {
  if (!input.allowanceAllowed) {
    return {
      status: 'BLOCKED_BY_GATE',
      verdict: `Blocked by Smart Allowance Gate before chain submission (${input.allowanceReason})`,
    };
  }
  if (input.evmExecuted && input.evmSuccess) {
    return {
      status: 'EVM_WOULD_PASS',
      verdict: 'Smart Allowance OK + Base L2 EVM eth_call dry-run succeeded',
    };
  }
  return {
    status: 'EVM_WOULD_REVERT',
    verdict: `Smart Allowance OK, but Base L2 EVM reverted: ${decodeRevertReason(input.evmError)}`,
  };
}

/* -------------------------------------------------------------------------- */
/* Reactive Live Base L2 Client (Calls /api/base-rpc & /api/base-rpc/batch)   */
/* -------------------------------------------------------------------------- */

type SnapshotListener = (snapshot: LiveBaseSnapshot | null, loading: boolean) => void;

class BaseChainLiveClient {
  private snapshot: LiveBaseSnapshot | null = null;
  private loading = false;
  private network: BaseNetworkId = 'base-mainnet';
  private address: string = BASE_NETWORKS['base-mainnet'].presets[0].address;
  private listeners: Set<SnapshotListener> = new Set();
  private pollTimer: number | null = null;

  public getSnapshot(): LiveBaseSnapshot | null {
    return this.snapshot;
  }

  public isLoading(): boolean {
    return this.loading;
  }

  public getTarget(): { network: BaseNetworkId; address: string } {
    return { network: this.network, address: this.address };
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot, this.loading);
    if (!this.snapshot && !this.loading) {
      void this.refresh();
    }
    this.ensurePolling();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.pollTimer !== null) {
        window.clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.snapshot, this.loading));
  }

  private ensurePolling() {
    if (typeof window === 'undefined' || this.pollTimer !== null) return;
    this.pollTimer = window.setInterval(() => {
      if (this.listeners.size > 0 && !document.hidden) {
        void this.refresh();
      }
    }, 18000);
  }

  public async inspect(network: BaseNetworkId, address: string): Promise<LiveBaseSnapshot | null> {
    if (!isValidEvmAddress(address)) {
      this.snapshot = {
        ...(this.snapshot || {
          network,
          chainId: BASE_NETWORKS[network].chainId,
          rpcHost: 'validation',
          rpcLatencyMs: 0,
          blockNumber: 0,
          blockTimestampSec: 0,
          gasPriceGwei: '0',
          accountType: 'EOA',
          ethBalanceFormatted: '0.0000',
          usdcBalanceFormatted: '0.00',
          usdcBalanceRaw: 0n,
          txNonce: 0,
          safeThreshold: null,
          safeOwners: [],
          safeNonce: null,
          fetchedAtMs: Date.now(),
        }),
        address: address.trim(),
        error: 'Enter a valid 42-character 0x EVM address.',
      };
      this.emit();
      return this.snapshot;
    }

    this.network = network;
    this.address = address.trim();
    return this.refresh();
  }

  public async refresh(): Promise<LiveBaseSnapshot | null> {
    const netMeta = BASE_NETWORKS[this.network];
    const targetAddr = this.address;
    this.loading = true;
    this.emit();

    try {
      const resp = await fetch('/api/base-rpc/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          network: this.network,
          calls: [
            { method: 'eth_getBlockByNumber', params: ['latest', false] },
            { method: 'eth_gasPrice', params: [] },
            { method: 'eth_getBalance', params: [targetAddr, 'latest'] },
            {
              method: 'eth_call',
              params: [{ to: netMeta.usdcAddress, data: encodeErc20BalanceOf(targetAddr) }, 'latest'],
            },
            { method: 'eth_getCode', params: [targetAddr, 'latest'] },
            { method: 'eth_getTransactionCount', params: [targetAddr, 'latest'] },
            {
              method: 'eth_call',
              params: [{ to: targetAddr, data: SAFE_SELECTORS.getThreshold }, 'latest'],
            },
            {
              method: 'eth_call',
              params: [{ to: targetAddr, data: SAFE_SELECTORS.getOwners }, 'latest'],
            },
          ],
        }),
      });

      const body = await resp.json();
      if (!resp.ok || !body.ok || !Array.isArray(body.results)) {
        throw new Error(body.error || `RPC proxy returned ${resp.status}`);
      }

      const byId = new Map<number, { result?: unknown; error?: { message?: string } }>();
      for (const entry of body.results) {
        if (entry && typeof entry.id === 'number') byId.set(entry.id, entry);
      }

      const blockObj = byId.get(1)?.result as { number?: string; timestamp?: string } | undefined;
      const blockNumber = Number(decodeUint256(blockObj?.number));
      const blockTimestampSec = Number(decodeUint256(blockObj?.timestamp));
      const gasWei = decodeUint256(byId.get(2)?.result as string);
      const ethWei = decodeUint256(byId.get(3)?.result as string);
      const usdcRaw = decodeUint256(byId.get(4)?.result as string);
      const bytecode = String(byId.get(5)?.result ?? '0x');
      const txNonce = Number(decodeUint256(byId.get(6)?.result as string));

      const isContract = bytecode.length > 2;
      const thresholdRes = byId.get(7);
      const ownersRes = byId.get(8);
      const safeOwners =
        isContract && !ownersRes?.error
          ? decodeAddressArray(ownersRes?.result as string)
          : [];
      const safeThresholdVal =
        isContract && !thresholdRes?.error && safeOwners.length > 0
          ? Number(decodeUint256(thresholdRes?.result as string))
          : null;

      const accountType: LiveBaseSnapshot['accountType'] =
        safeThresholdVal && safeOwners.length > 0
          ? 'Gnosis Safe'
          : isContract
          ? 'Smart Contract'
          : 'EOA';

      this.snapshot = {
        network: this.network,
        chainId: netMeta.chainId,
        rpcHost: String(body.rpcHost || 'mainnet.base.org'),
        rpcLatencyMs: Number(body.latencyMs || 0),
        blockNumber,
        blockTimestampSec,
        gasPriceGwei: formatUnits(gasWei, 9, 4),
        address: targetAddr,
        accountType,
        ethBalanceFormatted: formatUnits(ethWei, 18, 4),
        usdcBalanceFormatted: formatUnits(usdcRaw, 6, 2),
        usdcBalanceRaw: usdcRaw,
        txNonce,
        safeThreshold: safeThresholdVal,
        safeOwners,
        safeNonce: null,
        fetchedAtMs: Date.now(),
        error: null,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach Base L2 RPC';
      this.snapshot = {
        ...(this.snapshot || {
          network: this.network,
          chainId: netMeta.chainId,
          rpcHost: 'offline',
          rpcLatencyMs: 0,
          blockNumber: 0,
          blockTimestampSec: 0,
          gasPriceGwei: '0',
          address: targetAddr,
          accountType: 'EOA',
          ethBalanceFormatted: '0.0000',
          usdcBalanceFormatted: '0.00',
          usdcBalanceRaw: 0n,
          txNonce: 0,
          safeThreshold: null,
          safeOwners: [],
          safeNonce: null,
          fetchedAtMs: Date.now(),
        }),
        error: message,
      };
    } finally {
      this.loading = false;
      this.emit();
    }

    return this.snapshot;
  }

  /**
   * Executes a real read-only Base L2 eth_call dry-run simulating an ERC-20 USDC transfer
   * from the currently inspected address to `toAddress` for `amountUsd`, guarded first by
   * the Smart Allowance policy verdict.
   */
  public async runUsdcPreflight(params: {
    toAddress: string;
    amountUsd: number;
    allowanceAllowed: boolean;
    allowanceReason: string;
  }): Promise<EvmPreflightResult> {
    const netMeta = BASE_NETWORKS[this.network];
    const fromAddr = this.address;
    const blockNum = this.snapshot?.blockNumber ?? 0;

    if (!isValidEvmAddress(params.toAddress)) {
      return {
        network: this.network,
        blockNumber: blockNum,
        rpcHost: this.snapshot?.rpcHost ?? 'validation',
        rpcLatencyMs: 0,
        fromAddress: fromAddr,
        toAddress: params.toAddress,
        amountUsd: params.amountUsd,
        allowanceAllowed: false,
        allowanceReason: 'Invalid recipient 0x address',
        evmExecuted: false,
        evmSuccess: false,
        evmVerdict: 'Invalid recipient 0x address — pre-flight cancelled.',
        rawError: 'INVALID_RECIPIENT',
      };
    }

    if (!params.allowanceAllowed) {
      const summary = summarizePreflightVerdict({
        allowanceAllowed: false,
        allowanceReason: params.allowanceReason,
        evmExecuted: false,
        evmSuccess: false,
      });
      return {
        network: this.network,
        blockNumber: blockNum,
        rpcHost: this.snapshot?.rpcHost ?? 'local-gate',
        rpcLatencyMs: 0,
        fromAddress: fromAddr,
        toAddress: params.toAddress,
        amountUsd: params.amountUsd,
        allowanceAllowed: false,
        allowanceReason: params.allowanceReason,
        evmExecuted: false,
        evmSuccess: false,
        evmVerdict: summary.verdict,
        rawError: null,
      };
    }

    const calldata = encodeErc20Transfer(params.toAddress, usdToUsdcRaw(params.amountUsd));
    const resp = await fetch('/api/base-rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        network: this.network,
        method: 'eth_call',
        params: [
          {
            from: fromAddr,
            to: netMeta.usdcAddress,
            data: calldata,
          },
          'latest',
        ],
      }),
    });

    const body = await resp.json();
    const rpcErr = body?.rpc?.error?.message || (!body?.ok ? body?.error : null);
    const evmSuccess = Boolean(body?.ok && !rpcErr && typeof body?.rpc?.result === 'string');

    const summary = summarizePreflightVerdict({
      allowanceAllowed: true,
      allowanceReason: params.allowanceReason,
      evmExecuted: true,
      evmSuccess,
      evmError: rpcErr,
    });

    return {
      network: this.network,
      blockNumber: blockNum,
      rpcHost: String(body?.rpcHost || this.snapshot?.rpcHost || 'mainnet.base.org'),
      rpcLatencyMs: Number(body?.latencyMs || 0),
      fromAddress: fromAddr,
      toAddress: params.toAddress,
      amountUsd: params.amountUsd,
      allowanceAllowed: true,
      allowanceReason: params.allowanceReason,
      evmExecuted: true,
      evmSuccess,
      evmVerdict: summary.verdict,
      rawError: rpcErr ? String(rpcErr) : null,
    };
  }
}

export const baseChainClient = new BaseChainLiveClient();
