/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Base L2 Live Rail Capsule
 * Slot A: Live Base Mainnet (8453) / Base Sepolia (84532) RPC Inspector (blocks, gas, ETH, Circle USDC, Safe)
 * Slot B: Real On-Chain VeklomAuthorityGate.sol Base Sepolia Wallet Deployer, Live Contract Reader,
 *         Server-Verified BaseScan Receipt Logger, and Circle USDC eth_call Dry-Run.
 */

import React, { useEffect, useState } from 'react';
import {
  BASE_NETWORKS,
  baseChainClient,
  BaseNetworkId,
  EvmPreflightResult,
  isValidEvmAddress,
  LiveBaseSnapshot,
} from '../../core/baseChain';
import { smartAllowance } from '../../core/smartAllowance';
import { VEKLOM_GATE_ARTIFACT } from '../../core/veklomContractArtifact';
import {
  BASE_SEPOLIA_CHAIN_ID,
  connectInjectedWallet,
  DeploymentOutcome,
  deployVeklomAuthorityGateOnBaseSepolia,
  hasInjectedWallet,
  invokeOnChainGateSpend,
  OnChainGateState,
  readDeployedGateState,
} from '../../core/walletConnector';
import { serverVaultClient } from '../../core/serverVaultClient';
import {
  Download,
  ExternalLink,
  RefreshCw,
  Rocket,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from 'lucide-react';

interface BaseLiveRailCapsuleProps {
  activeSlot: 'A' | 'B';
}

export const BaseLiveRailCapsule: React.FC<BaseLiveRailCapsuleProps> = ({ activeSlot }) => {
  const initialTarget = baseChainClient.getTarget();
  const [network, setNetwork] = useState<BaseNetworkId>(initialTarget.network);
  const [addressInput, setAddressInput] = useState<string>(initialTarget.address);
  const [snapshot, setSnapshot] = useState<LiveBaseSnapshot | null>(() =>
    baseChainClient.getSnapshot()
  );
  const [loading, setLoading] = useState<boolean>(() => baseChainClient.isLoading());

  // Slot B sub-mode: On-Chain VeklomAuthorityGate vs Circle USDC eth_call dry-run
  const [slotBTab, setSlotBTab] = useState<'contract' | 'preflight'>('contract');

  // On-Chain Wallet & Deployment state
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletMsg, setWalletMsg] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);

  const [deployDailyUsd, setDeployDailyUsd] = useState<number>(500);
  const [deployPerTxUsd, setDeployPerTxUsd] = useState<number>(150);
  const [deployOutcome, setDeployOutcome] = useState<DeploymentOutcome | null>(null);

  // Inspect or verify existing deployed contract / tx hash
  const [inspectContractAddr, setInspectContractAddr] = useState<string>('');
  const [onChainState, setOnChainState] = useState<OnChainGateState | null>(null);
  const [verifyHashInput, setVerifyHashInput] = useState<string>('');

  // Slot B: Real On-Chain EVM eth_call Pre-Flight
  const [recipient, setRecipient] = useState<string>('0x4200000000000000000000000000000000000011');
  const [preflightAmount, setPreflightAmount] = useState<number>(25);
  const [preflightRunning, setPreflightRunning] = useState<boolean>(false);
  const [preflightResult, setPreflightResult] = useState<EvmPreflightResult | null>(null);

  useEffect(() => {
    return baseChainClient.subscribe((snap, isLoading) => {
      setSnapshot(snap);
      setLoading(isLoading);
    });
  }, []);

  const netMeta = BASE_NETWORKS[network];

  const handleSwitchNetwork = (nextNet: BaseNetworkId) => {
    const defaultPreset = BASE_NETWORKS[nextNet].presets[0].address;
    setNetwork(nextNet);
    setAddressInput(defaultPreset);
    setPreflightResult(null);
    void baseChainClient.inspect(nextNet, defaultPreset);
  };

  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPreflightResult(null);
    void baseChainClient.inspect(network, addressInput);
  };

  const handleSelectPreset = (addr: string) => {
    setAddressInput(addr);
    setPreflightResult(null);
    void baseChainClient.inspect(network, addr);
  };

  const handleConnectWallet = async () => {
    setWalletError(null);
    setWalletMsg(null);
    setWalletBusy(true);
    try {
      const conn = await connectInjectedWallet();
      setWalletAddr(conn.address);
      setWalletChainId(conn.chainId);
      setWalletMsg(
        conn.chainId === BASE_SEPOLIA_CHAIN_ID
          ? `Connected on Base Sepolia (${conn.address.slice(0, 8)}...${conn.address.slice(-4)})`
          : `Connected (${conn.address.slice(0, 8)}...) — deployment will switch to Base Sepolia (84532)`
      );
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Unable to connect wallet.');
    } finally {
      setWalletBusy(false);
    }
  };

  const handleDeployGate = async () => {
    if (!walletAddr) {
      await handleConnectWallet();
      return;
    }
    setWalletError(null);
    setWalletMsg('Confirm VeklomAuthorityGate deployment in your wallet (Base Sepolia)...');
    setWalletBusy(true);
    try {
      const outcome = await deployVeklomAuthorityGateOnBaseSepolia({
        fromAddress: walletAddr,
        agentAddress: walletAddr,
        dailyLimitUsd: deployDailyUsd,
        perTxCapUsd: deployPerTxUsd,
      });
      setDeployOutcome(outcome);
      if (outcome.contractAddress) {
        setInspectContractAddr(outcome.contractAddress);
        const state = await readDeployedGateState('base-sepolia', outcome.contractAddress);
        setOnChainState(state);
      }
      await serverVaultClient.refreshBoard();
      setWalletMsg(
        `Deployed on Base Sepolia Block #${outcome.blockNumber.toLocaleString()}${
          outcome.serverVerified ? ' · Verified on Public Safety Board' : ''
        }`
      );
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Deployment failed or rejected.');
      setWalletMsg(null);
    } finally {
      setWalletBusy(false);
    }
  };

  const handleTestOnChainSpend = async (amt: number) => {
    if (!walletAddr || !inspectContractAddr) return;
    setWalletError(null);
    setWalletMsg(`Sending $${amt} checkAndRecordSpend() to Base Sepolia...`);
    setWalletBusy(true);
    try {
      const outcome = await invokeOnChainGateSpend({
        fromAddress: walletAddr,
        contractAddress: inspectContractAddr,
        amountUsd: amt,
        recipient: '0x4200000000000000000000000000000000000011',
        intentLabel: `veklom-spend-${amt}`,
      });
      setDeployOutcome(outcome);
      const state = await readDeployedGateState('base-sepolia', inspectContractAddr);
      setOnChainState(state);
      await serverVaultClient.refreshBoard();
      setWalletMsg(`On-chain spend verified in Block #${outcome.blockNumber.toLocaleString()}`);
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'On-chain transaction reverted or cancelled.');
      setWalletMsg(null);
    } finally {
      setWalletBusy(false);
    }
  };

  const handleReadContractState = async () => {
    setWalletError(null);
    if (!isValidEvmAddress(inspectContractAddr)) {
      setWalletError('Enter a valid 42-char 0x VeklomAuthorityGate address on Base Sepolia.');
      return;
    }
    const state = await readDeployedGateState('base-sepolia', inspectContractAddr.trim());
    if (!state) {
      setWalletError('No VeklomAuthorityGate contract responded at that Base Sepolia address.');
      setOnChainState(null);
    } else {
      setOnChainState(state);
    }
  };

  const handleVerifyTxHash = async () => {
    setWalletError(null);
    setWalletMsg(null);
    const res = await serverVaultClient.verifyOnChainTxHash('base-sepolia', verifyHashInput.trim());
    if (!res.ok) {
      setWalletError(res.error || 'Transaction hash could not be verified.');
    } else if (res.record) {
      setWalletMsg(
        `Verified Block #${res.record.blockNumber.toLocaleString()} and recorded to Shared Safety Board.`
      );
      setVerifyHashInput('');
    }
  };

  const handleDownloadSolidity = () => {
    const blob = new Blob([VEKLOM_GATE_ARTIFACT.sourceCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'VeklomAuthorityGate.sol';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunPreflight = async (overrideAmount?: number) => {
    const amt = overrideAmount ?? preflightAmount;
    if (overrideAmount !== undefined) setPreflightAmount(overrideAmount);
    setPreflightRunning(true);
    try {
      const cfg = smartAllowance.getConfig();
      const exceedsTx = amt > cfg.globalPerTxCapUsd;
      const exceedsDaily = cfg.globalSpentTodayUsd + amt > cfg.globalDailyBudgetUsd;
      const allowanceAllowed = !exceedsTx && !exceedsDaily;
      const allowanceReason = exceedsTx
        ? `$${amt} exceeds $${cfg.globalPerTxCapUsd} per-tx cap`
        : exceedsDaily
        ? `$${amt} exceeds $${cfg.globalDailyBudgetUsd} daily budget`
        : `Within $${cfg.globalPerTxCapUsd}/tx & $${cfg.globalDailyBudgetUsd}/day caps`;

      const res = await baseChainClient.runUsdcPreflight({
        toAddress: recipient,
        amountUsd: amt,
        allowanceAllowed,
        allowanceReason,
      });
      setPreflightResult(res);
    } finally {
      setPreflightRunning(false);
    }
  };

  const explorerHref =
    snapshot && isValidEvmAddress(snapshot.address)
      ? `${BASE_NETWORKS[snapshot.network].explorerUrl}/address/${snapshot.address}`
      : null;

  if (activeSlot === 'B') {
    return (
      <div className="space-y-2.5 text-xs" data-testid="base-slot-b-body">
        {/* Sub-switcher: Real On-Chain Contract vs Live USDC eth_call */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-md border border-white/10">
            <button
              type="button"
              onClick={() => setSlotBTab('contract')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                slotBTab === 'contract'
                  ? 'bg-emerald-600/30 text-emerald-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              On-Chain Gate (Base Sepolia)
            </button>
            <button
              type="button"
              onClick={() => setSlotBTab('preflight')}
              className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                slotBTab === 'preflight'
                  ? 'bg-emerald-600/30 text-emerald-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              USDC eth_call Dry-Run
            </button>
          </div>
          <button
            type="button"
            onClick={handleDownloadSolidity}
            className="px-2 py-0.5 rounded bg-white/8 hover:bg-white/15 text-slate-200 text-[10px] font-mono cursor-pointer flex items-center gap-1"
          >
            <Download className="w-3 h-3" />
            <span>.sol</span>
          </button>
        </div>

        {slotBTab === 'contract' ? (
          <div className="space-y-2.5" data-testid="onchain-gate-panel">
            {/* Compiled Solidity Bytecode Proof */}
            <div className="bg-black/40 rounded-md px-2.5 py-2 border border-emerald-500/20 font-mono text-[10px] flex items-center justify-between gap-2">
              <span className="text-slate-200 truncate">
                <strong className="text-emerald-300">VeklomAuthorityGate.sol</strong> ·{' '}
                {VEKLOM_GATE_ARTIFACT.bytecodeSizeBytes.toLocaleString()}B EVM bytecode
              </span>
              <span className="text-slate-400 shrink-0">
                sha256:{VEKLOM_GATE_ARTIFACT.bytecodeSha256.slice(0, 8)}
              </span>
            </div>

            {/* Constructor Caps + Wallet Connect / Deploy */}
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] text-slate-400 block mb-0.5">On-Chain Daily Cap ($)</span>
                <input
                  type="number"
                  min={1}
                  aria-label="On-chain daily cap USD"
                  value={deployDailyUsd}
                  onChange={(e) => setDeployDailyUsd(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-black/45 border border-white/12 text-white font-mono tabular-nums text-xs"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-slate-400 block mb-0.5">On-Chain Per-Tx Cap ($)</span>
                <input
                  type="number"
                  min={1}
                  aria-label="On-chain per-tx cap USD"
                  value={deployPerTxUsd}
                  onChange={(e) => setDeployPerTxUsd(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-black/45 border border-white/12 text-white font-mono tabular-nums text-xs"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={walletBusy}
                onClick={() => void handleConnectWallet()}
                className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/18 text-white font-medium text-[11px] cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                <Wallet className="w-3.5 h-3.5 text-sky-300" />
                <span>
                  {walletAddr
                    ? `${walletAddr.slice(0, 6)}...${walletAddr.slice(-4)}${
                        walletChainId === BASE_SEPOLIA_CHAIN_ID ? ' (84532)' : ''
                      }`
                    : hasInjectedWallet()
                    ? 'Connect Wallet'
                    : 'Connect Wallet (MetaMask)'}
                </span>
              </button>

              <button
                type="button"
                disabled={walletBusy}
                onClick={() => void handleDeployGate()}
                className="flex-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>{walletBusy ? 'Waiting on Base Sepolia...' : 'Deploy on Base Sepolia'}</span>
              </button>
            </div>

            {/* Verify Any Real Base Sepolia Contract or Tx Hash */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-white/8">
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  aria-label="Inspect deployed VeklomAuthorityGate address"
                  placeholder="Read deployed 0x gate..."
                  value={inspectContractAddr}
                  onChange={(e) => setInspectContractAddr(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-black/45 border border-white/12 text-slate-200 font-mono text-[10px]"
                />
                <button
                  type="button"
                  onClick={() => void handleReadContractState()}
                  className="px-2 py-1 rounded bg-white/10 hover:bg-white/18 text-slate-200 text-[10px] font-mono cursor-pointer"
                >
                  Read
                </button>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  aria-label="Verify Base Sepolia transaction hash"
                  placeholder="Verify Base Sepolia tx 0x..."
                  value={verifyHashInput}
                  onChange={(e) => setVerifyHashInput(e.target.value)}
                  className="flex-1 min-w-0 px-2 py-1 rounded bg-black/45 border border-white/12 text-slate-200 font-mono text-[10px]"
                />
                <button
                  type="button"
                  onClick={() => void handleVerifyTxHash()}
                  className="px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-600/45 border border-sky-500/30 text-sky-200 text-[10px] font-mono cursor-pointer"
                >
                  Verify
                </button>
              </div>
            </div>

            {onChainState && (
              <div className="p-2 rounded bg-emerald-950/50 border border-emerald-500/35 font-mono text-[10px] space-y-1">
                <div className="flex justify-between text-emerald-200">
                  <span>On-Chain Spent: ${onChainState.dailySpentUsd} / ${onChainState.dailyLimitUsd}</span>
                  <span>Cap: ${onChainState.perTxCapUsd}/tx</span>
                </div>
                {walletAddr && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleTestOnChainSpend(25)}
                      className="px-2 py-0.5 rounded bg-emerald-600 text-white cursor-pointer"
                    >
                      Sign $25 On-Chain
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTestOnChainSpend(570)}
                      className="px-2 py-0.5 rounded bg-rose-600/40 border border-rose-500/40 text-rose-200 cursor-pointer"
                    >
                      Sign $570 (Will Revert)
                    </button>
                  </div>
                )}
              </div>
            )}

            {deployOutcome && (
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-emerald-300 bg-black/40 px-2 py-1.5 rounded border border-emerald-500/30">
                <a
                  href={deployOutcome.explorerTxUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline flex items-center gap-1"
                >
                  <span>BaseScan Tx {deployOutcome.txHash.slice(0, 10)}...</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {deployOutcome.explorerAddressUrl && deployOutcome.contractAddress && (
                  <a
                    href={deployOutcome.explorerAddressUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-300 hover:underline flex items-center gap-1"
                  >
                    <span>Contract {deployOutcome.contractAddress.slice(0, 8)}...</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )}

            {walletMsg && (
              <div role="status" className="text-[10px] font-mono text-emerald-300">
                {walletMsg}
              </div>
            )}
            {walletError && (
              <div role="alert" className="text-[10px] font-mono text-rose-300">
                {walletError}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Live Base L2 EVM Dry-Run (ERC-20 USDC eth_call)</span>
              <span className="font-mono text-emerald-300 tabular-nums">
                {snapshot?.blockNumber ? `Block #${snapshot.blockNumber.toLocaleString()}` : netMeta.name}
              </span>
            </div>

            <label className="block">
              <span className="text-[11px] text-slate-400 block mb-1">
                Recipient Address ({netMeta.name} USDC)
              </span>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                aria-label="Pre-flight recipient address"
                className="w-full px-2.5 py-1.5 rounded-md bg-black/40 border border-white/12 text-slate-200 font-mono text-[11px]"
              />
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                aria-label="Pre-flight USDC amount"
                value={preflightAmount}
                onChange={(e) => setPreflightAmount(Number(e.target.value))}
                className="w-24 px-2.5 py-1.5 rounded-md bg-black/40 border border-white/12 text-white font-mono tabular-nums text-xs"
              />
              <button
                type="button"
                disabled={preflightRunning}
                onClick={() => void handleRunPreflight()}
                className="flex-1 py-1.5 px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer disabled:opacity-50"
              >
                {preflightRunning ? 'Running Base eth_call...' : 'Run Live eth_call Dry-Run'}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={preflightRunning}
                onClick={() => void handleRunPreflight(25)}
                className="px-2.5 py-1 rounded bg-white/8 hover:bg-white/15 text-slate-200 text-[11px] font-mono cursor-pointer disabled:opacity-50"
              >
                $25 Live eth_call
              </button>
              <button
                type="button"
                disabled={preflightRunning}
                onClick={() => void handleRunPreflight(570)}
                className="px-2.5 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-[11px] font-mono cursor-pointer disabled:opacity-50"
              >
                $570 Over-Cap Gate
              </button>
            </div>

            {preflightResult && (
              <div
                role="status"
                data-testid="base-preflight-result"
                className={`p-2.5 rounded-md border text-[11px] space-y-1 ${
                  !preflightResult.allowanceAllowed
                    ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                    : preflightResult.evmSuccess
                    ? 'bg-emerald-950/60 border-emerald-500/45 text-emerald-200'
                    : 'bg-amber-950/60 border-amber-500/45 text-amber-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {preflightResult.evmSuccess ? (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{preflightResult.evmVerdict}</span>
                </div>
                <div className="font-mono text-[10px] text-slate-300 flex justify-between">
                  <span>
                    {preflightResult.evmExecuted
                      ? `RPC: ${preflightResult.rpcHost} (${preflightResult.rpcLatencyMs} ms)`
                      : 'Halted locally before RPC (0 gas spent)'}
                  </span>
                  <span>Block #{preflightResult.blockNumber.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-xs" data-testid="base-live-rail-body">
      {/* Network Selector + Live Refresh */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-md border border-white/10">
          {(['base-mainnet', 'base-sepolia'] as BaseNetworkId[]).map((netId) => (
            <button
              key={netId}
              type="button"
              onClick={() => handleSwitchNetwork(netId)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer transition-colors ${
                network === netId
                  ? 'bg-emerald-600/30 text-emerald-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {netId === 'base-mainnet' ? 'Base Mainnet (8453)' : 'Base Sepolia (84532)'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void baseChainClient.refresh()}
          aria-label="Refresh live Base L2 state"
          className="px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-slate-200 text-[11px] font-mono flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
          <span>{loading ? 'Syncing' : 'Sync'}</span>
        </button>
      </div>

      {/* Live On-Chain Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-black/35 rounded-md p-2.5 border border-white/8 font-mono">
        <div>
          <div className="text-[10px] text-slate-400">Live Block</div>
          <div className="text-sm font-bold text-white tabular-nums" data-testid="base-live-block">
            {snapshot && snapshot.blockNumber > 0
              ? `#${snapshot.blockNumber.toLocaleString()}`
              : loading
              ? 'Loading...'
              : '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Base Gas</div>
          <div className="text-sm font-bold text-amber-300 tabular-nums">
            {snapshot && snapshot.blockNumber > 0 ? `${snapshot.gasPriceGwei} gwei` : '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">ETH Balance</div>
          <div className="text-sm font-bold text-sky-300 tabular-nums truncate">
            {snapshot ? `${snapshot.ethBalanceFormatted} ETH` : '—'}
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">Circle USDC</div>
          <div className="text-sm font-bold text-emerald-300 tabular-nums truncate" data-testid="base-live-usdc">
            {snapshot ? `$${snapshot.usdcBalanceFormatted}` : '—'}
          </div>
        </div>
      </div>

      {/* Address Inspector Form */}
      <form onSubmit={handleInspectSubmit} className="flex items-center gap-2">
        <input
          type="text"
          aria-label="Base L2 wallet or Gnosis Safe address"
          placeholder="Paste any 0x wallet or Gnosis Safe address..."
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-black/40 border border-white/12 text-slate-200 font-mono text-[11px]"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs whitespace-nowrap cursor-pointer"
        >
          Inspect
        </button>
      </form>

      {/* Curated Live Address Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        {netMeta.presets.map((p) => (
          <button
            key={p.address}
            type="button"
            onClick={() => handleSelectPreset(p.address)}
            className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
              addressInput.toLowerCase() === p.address.toLowerCase()
                ? 'bg-emerald-600/25 border border-emerald-500/40 text-emerald-200'
                : 'bg-white/6 hover:bg-white/12 text-slate-300'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Live Account Metadata & Explorer Link */}
      {snapshot?.error ? (
        <div role="alert" className="text-[11px] font-mono text-rose-300">
          {snapshot.error}
        </div>
      ) : snapshot ? (
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/8 text-[11px] font-mono text-slate-400">
          <span className="truncate">
            {snapshot.accountType}
            {snapshot.safeThreshold ? ` (${snapshot.safeThreshold}/${snapshot.safeOwners.length})` : ''}
            {' · '}
            {snapshot.rpcHost} ({snapshot.rpcLatencyMs}ms)
          </span>
          {explorerHref && (
            <a
              href={explorerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-300 hover:text-emerald-200 flex items-center gap-1 shrink-0"
            >
              <span>BaseScan</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      ) : null}
    </div>
  );
};
