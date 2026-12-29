/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Real EIP-1193 Browser Wallet Connector & VeklomAuthorityGate On-Chain ABI Engine
 * Supports MetaMask, Coinbase Wallet, Rabby, and any injected EIP-1193 provider on Base Sepolia (84532).
 * Deploys the real solc-compiled VeklomAuthorityGate.sol bytecode and verifies receipts server-side.
 */

import {
  BaseNetworkId,
  decodeUint256,
  formatUnits,
  isValidEvmAddress,
  padAddress32,
  padUint256,
  usdToUsdcRaw,
} from './baseChain';
import { VEKLOM_GATE_ARTIFACT } from './veklomContractArtifact';

export const BASE_SEPOLIA_CHAIN_ID = 84532;
export const BASE_SEPOLIA_CHAIN_HEX = '0x14a34';

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export interface OnChainGateState {
  contractAddress: string;
  network: BaseNetworkId;
  owner: string;
  agent: string;
  dailyLimitUsd: string;
  perTxCapUsd: string;
  dailySpentUsd: string;
  emergencyPaused: boolean;
  totalAuthorizedCount: number;
  totalAuthorizedVolumeUsd: string;
}

export interface DeploymentOutcome {
  txHash: string;
  contractAddress: string | null;
  blockNumber: number;
  explorerTxUrl: string;
  explorerAddressUrl: string | null;
  serverVerified: boolean;
}

/* -------------------------------------------------------------------------- */
/* Pure EVM ABI Encoders & Decoders for VeklomAuthorityGate                   */
/* -------------------------------------------------------------------------- */

const SELECTOR_CHECK_AND_RECORD = `0x${VEKLOM_GATE_ARTIFACT.methodIdentifiers['checkAndRecordSpend(uint256,address,bytes32)']}`;
const SELECTOR_SIMULATE_CHECK = `0x${VEKLOM_GATE_ARTIFACT.methodIdentifiers['simulateCheck(uint256)']}`;
const SELECTOR_GET_GATE_STATE = `0x${VEKLOM_GATE_ARTIFACT.methodIdentifiers['getGateState()']}`;
const SELECTOR_SET_PAUSE = `0x${VEKLOM_GATE_ARTIFACT.methodIdentifiers['setEmergencyPause(bool)']}`;
const SELECTOR_SET_LIMITS = `0x${VEKLOM_GATE_ARTIFACT.methodIdentifiers['setLimits(uint256,uint256)']}`;

export function encodeBytes32Label(label: string): string {
  const bytes = new TextEncoder().encode(label.slice(0, 32));
  let hex = '';
  for (let i = 0; i < 32; i++) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  return hex;
}

export function encodeVeklomDeployData(params: {
  agentAddress: string;
  dailyLimitUsd: number;
  perTxCapUsd: number;
}): string {
  if (!isValidEvmAddress(params.agentAddress)) {
    throw new Error('Invalid agent 0x address for contract constructor.');
  }
  const dailyRaw = usdToUsdcRaw(params.dailyLimitUsd);
  const perTxRaw = usdToUsdcRaw(params.perTxCapUsd);
  if (dailyRaw <= 0n || perTxRaw <= 0n || perTxRaw > dailyRaw) {
    throw new Error('Daily limit and per-tx cap must be positive with perTxCap <= dailyLimit.');
  }
  return `${VEKLOM_GATE_ARTIFACT.bytecode}${padAddress32(params.agentAddress)}${padUint256(dailyRaw)}${padUint256(perTxRaw)}`;
}

export function encodeCheckAndRecordSpend(params: {
  amountUsd: number;
  recipient: string;
  intentLabel: string;
}): string {
  if (!isValidEvmAddress(params.recipient)) {
    throw new Error('Invalid recipient 0x address.');
  }
  const amountRaw = usdToUsdcRaw(params.amountUsd);
  if (amountRaw <= 0n) throw new Error('Amount must be greater than $0.');
  return `${SELECTOR_CHECK_AND_RECORD}${padUint256(amountRaw)}${padAddress32(params.recipient)}${encodeBytes32Label(params.intentLabel)}`;
}

export function encodeSimulateCheck(amountUsd: number): string {
  const amountRaw = usdToUsdcRaw(amountUsd);
  return `${SELECTOR_SIMULATE_CHECK}${padUint256(amountRaw)}`;
}

export function encodeSetEmergencyPause(paused: boolean): string {
  return `${SELECTOR_SET_PAUSE}${padUint256(paused ? 1n : 0n)}`;
}

export function encodeSetLimits(dailyLimitUsd: number, perTxCapUsd: number): string {
  return `${SELECTOR_SET_LIMITS}${padUint256(usdToUsdcRaw(dailyLimitUsd))}${padUint256(usdToUsdcRaw(perTxCapUsd))}`;
}

export function encodeGetGateState(): string {
  return SELECTOR_GET_GATE_STATE;
}

export function decodeOnChainGateState(
  hex: string | null | undefined,
  contractAddress: string,
  network: BaseNetworkId
): OnChainGateState | null {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('0x')) return null;
  const body = hex.slice(2);
  // 8 x 32-byte words = 512 hex chars
  if (body.length < 512) return null;
  const word = (idx: number) => body.slice(idx * 64, (idx + 1) * 64);
  const addrFromWord = (w: string) => `0x${w.slice(24)}`;

  const owner = addrFromWord(word(0));
  const agent = addrFromWord(word(1));
  const dailyLimitRaw = decodeUint256(`0x${word(2)}`);
  const perTxCapRaw = decodeUint256(`0x${word(3)}`);
  const dailySpentRaw = decodeUint256(`0x${word(4)}`);
  const paused = decodeUint256(`0x${word(5)}`) !== 0n;
  const authCount = Number(decodeUint256(`0x${word(6)}`));
  const authVolRaw = decodeUint256(`0x${word(7)}`);

  return {
    contractAddress,
    network,
    owner,
    agent,
    dailyLimitUsd: formatUnits(dailyLimitRaw, 6, 2),
    perTxCapUsd: formatUnits(perTxCapRaw, 6, 2),
    dailySpentUsd: formatUnits(dailySpentRaw, 6, 2),
    emergencyPaused: paused,
    totalAuthorizedCount: authCount,
    totalAuthorizedVolumeUsd: formatUnits(authVolRaw, 6, 2),
  };
}

/* -------------------------------------------------------------------------- */
/* Real Browser Wallet (EIP-1193) & Live Base Sepolia Interaction             */
/* -------------------------------------------------------------------------- */

export function hasInjectedWallet(): boolean {
  return typeof window !== 'undefined' && typeof window.ethereum?.request === 'function';
}

export async function connectInjectedWallet(): Promise<{ address: string; chainId: number }> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error('No browser wallet detected. Install MetaMask or Coinbase Wallet to sign Base Sepolia transactions.');
  }
  const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as string[];
  const address = accounts?.[0];
  if (!address || !isValidEvmAddress(address)) {
    throw new Error('Wallet returned no active account.');
  }
  const chainHex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
  return { address, chainId: Number(BigInt(chainHex)) };
}

export async function ensureBaseSepoliaNetwork(): Promise<number> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error('No browser wallet detected.');
  }
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: BASE_SEPOLIA_CHAIN_HEX }],
    });
    return BASE_SEPOLIA_CHAIN_ID;
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: BASE_SEPOLIA_CHAIN_HEX,
            chainName: 'Base Sepolia',
            nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://sepolia.base.org'],
            blockExplorerUrls: ['https://sepolia.basescan.org'],
          },
        ],
      });
      return BASE_SEPOLIA_CHAIN_ID;
    }
    throw err;
  }
}

async function waitForBaseReceipt(
  network: BaseNetworkId,
  txHash: string,
  maxAttempts = 30
): Promise<{ contractAddress: string | null; blockNumber: number; status: string } | null> {
  for (let i = 0; i < maxAttempts; i++) {
    const res = await fetch('/api/base-rpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        network,
        method: 'eth_getTransactionReceipt',
        params: [txHash],
      }),
    });
    const body = await res.json();
    const receipt = body?.rpc?.result;
    if (receipt && typeof receipt.status === 'string') {
      return {
        contractAddress: typeof receipt.contractAddress === 'string' ? receipt.contractAddress : null,
        blockNumber: typeof receipt.blockNumber === 'string' ? Number(BigInt(receipt.blockNumber)) : 0,
        status: receipt.status,
      };
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return null;
}

export async function deployVeklomAuthorityGateOnBaseSepolia(params: {
  fromAddress: string;
  agentAddress: string;
  dailyLimitUsd: number;
  perTxCapUsd: number;
}): Promise<DeploymentOutcome> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error('No browser wallet detected.');
  }
  await ensureBaseSepoliaNetwork();
  const data = encodeVeklomDeployData({
    agentAddress: params.agentAddress,
    dailyLimitUsd: params.dailyLimitUsd,
    perTxCapUsd: params.perTxCapUsd,
  });

  const txHash = (await window.ethereum.request({
    method: 'eth_sendTransaction',
    params: [
      {
        from: params.fromAddress,
        data,
      },
    ],
  })) as string;

  const receipt = await waitForBaseReceipt('base-sepolia', txHash);
  if (!receipt || receipt.status !== '0x1') {
    throw new Error(`Deployment transaction ${txHash} did not succeed on Base Sepolia.`);
  }

  // Ask our server to independently verify the receipt on Base Sepolia RPC and record it
  let serverVerified = false;
  try {
    const verifyRes = await fetch('/api/onchain/verify-tx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ network: 'base-sepolia', txHash }),
    });
    serverVerified = verifyRes.ok;
  } catch {
    serverVerified = false;
  }

  return {
    txHash,
    contractAddress: receipt.contractAddress,
    blockNumber: receipt.blockNumber,
    explorerTxUrl: `https://sepolia.basescan.org/tx/${txHash}`,
    explorerAddressUrl: receipt.contractAddress
      ? `https://sepolia.basescan.org/address/${receipt.contractAddress}`
      : null,
    serverVerified,
  };
}

export async function invokeOnChainGateSpend(params: {
  fromAddress: string;
  contractAddress: string;
  amountUsd: number;
  recipient: string;
  intentLabel: string;
}): Promise<DeploymentOutcome> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error('No browser wallet detected.');
  }
  if (!isValidEvmAddress(params.contractAddress)) {
    throw new Error('Invalid VeklomAuthorityGate contract address.');
  }
  await ensureBaseSepoliaNetwork();

  const data = encodeCheckAndRecordSpend({
    amountUsd: params.amountUsd,
    recipient: params.recipient,
    intentLabel: params.intentLabel,
  });

  const txHash = (await window.ethereum.request({
    method: 'eth_sendTransaction',
    params: [
      {
        from: params.fromAddress,
        to: params.contractAddress,
        data,
      },
    ],
  })) as string;

  const receipt = await waitForBaseReceipt('base-sepolia', txHash);
  if (!receipt || receipt.status !== '0x1') {
    throw new Error(`On-chain gate reverted transaction ${txHash}.`);
  }

  let serverVerified = false;
  try {
    const verifyRes = await fetch('/api/onchain/verify-tx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ network: 'base-sepolia', txHash }),
    });
    serverVerified = verifyRes.ok;
  } catch {
    serverVerified = false;
  }

  return {
    txHash,
    contractAddress: params.contractAddress,
    blockNumber: receipt.blockNumber,
    explorerTxUrl: `https://sepolia.basescan.org/tx/${txHash}`,
    explorerAddressUrl: `https://sepolia.basescan.org/address/${params.contractAddress}`,
    serverVerified,
  };
}

export async function readDeployedGateState(
  network: BaseNetworkId,
  contractAddress: string
): Promise<OnChainGateState | null> {
  if (!isValidEvmAddress(contractAddress)) return null;
  const res = await fetch('/api/base-rpc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      network,
      method: 'eth_call',
      params: [{ to: contractAddress, data: encodeGetGateState() }, 'latest'],
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.ok || body.rpc?.error) return null;
  return decodeOnChainGateState(body.rpc?.result as string, contractAddress, network);
}
