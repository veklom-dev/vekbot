/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { simulationEngine, SimulationState } from '../../core/simulationEngine';
import { siliconEngine } from '../../core/crBank';
import {
  Gauge,
  Zap,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  Cpu,
  Lock,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Download,
  Terminal,
} from 'lucide-react';

interface RacewayDashboardProps {
  simState: SimulationState;
  onNavigateToTab: (tabId: string) => void;
}

export const RacewayDashboard: React.FC<RacewayDashboardProps> = ({ simState, onNavigateToTab }) => {
  const [tradeAmount, setTradeAmount] = useState<number>(45.0);
  const [multiverseRunning, setMultiverseRunning] = useState<boolean>(false);
  const [multiverseWinner, setMultiverseWinner] = useState<{
    route: string;
    latencyUs: number;
    slippagePct: number;
    branchesDiscarded: number;
    ed25519Receipt: string;
  } | null>(null);

  // Run the Multiverse Speculative Reality Simulator (Module 2)
  const handleRunMultiverseTrade = () => {
    setMultiverseRunning(true);
    setMultiverseWinner(null);

    setTimeout(() => {
      // Ratchet silicon engine CR4 odometer
      siliconEngine.ratchetForward(`Multiverse trade $${tradeAmount} USDC`, tradeAmount);
      simulationEngine.executeNormalTrade(tradeAmount);

      setMultiverseWinner({
        route: 'Base L2 -> Morpho Prime USDC Vault [Direct Route #42]',
        latencyUs: 384,
        slippagePct: 0.0012,
        branchesDiscarded: 99,
        ed25519Receipt: `ed25519:94af21...settled_${Date.now()}_ΔC=0`,
      });
      setMultiverseRunning(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      {/* Plain English Banner (When enabled) */}
      {simState.plainEnglishMode && (
        <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-slate-900 border border-blue-800/40 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-sky-300">
                In Plain English: The 200-MPH Digital Raceway for Money & AI
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Normal blockchains and databases are like highway toll booths: every car stops, waits in line, pays huge fees,
                and if something goes wrong, the highway closes for hours. <strong>VEKBOT is a digital race track</strong>:
                it lets autonomous AI agents execute 1,500+ trades per second with zero locks, zero rollback penalties, and a mathematical
                guarantee that an AI agent cannot spend a single penny more than its daily limit ($500).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Speed Dials & Core Performance Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Speed Dial 1: Throughput */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase font-semibold">Live Throughput</span>
            <Gauge className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-mono tracking-tight text-white">
              {simState.estopActive ? '0' : simState.throughputOpsSec.toLocaleString()}
            </span>
            <span className="text-xs font-mono text-sky-400 font-bold">ops / sec</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {simState.plainEnglishMode ? '100x faster than legacy blockchain toll booths' : 'Zero lock contention across parallel memory threads'}
          </p>
        </div>

        {/* Speed Dial 2: Latency */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase font-semibold">Settlement Latency</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-mono tracking-tight text-amber-300">
              {simState.estopActive ? '0' : simState.latencyUs}
            </span>
            <span className="text-xs font-mono text-amber-400 font-bold">µs (Microseconds)</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {simState.plainEnglishMode ? 'Sub-millisecond: Faster than the blink of an eye' : 'Pre-flight EVM bytecode verification under 500µs'}
          </p>
        </div>

        {/* Speed Dial 3: Invariant Protection */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden group hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase font-semibold">Active Protection</span>
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-black font-mono tracking-tight text-emerald-400">
              ΔC ≡ 0
            </span>
            <span className="text-xs font-mono text-emerald-500 font-bold">Guarantee</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {simState.plainEnglishMode ? 'Zero Treasury Loss: Unauthorized writes physically bounce' : 'Law 0: Computational Possession ≠ Consequence Authority'}
          </p>
        </div>

        {/* Speed Dial 4: Smart Allowance Headroom */}
        <div
          onClick={() => onNavigateToTab('allowance')}
          className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative overflow-hidden group hover:border-indigo-500/50 transition-all cursor-pointer"
          title="Click to view & customize Smart Allowance rules"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-mono uppercase font-semibold text-indigo-300">Smart Allowance</span>
            <Lock className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-mono tracking-tight text-indigo-300">
              $357.50
            </span>
            <span className="text-xs font-mono text-slate-400">/ $500.00</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2 flex items-center justify-between">
            <span>{simState.plainEnglishMode ? 'Piggy bank: Bot cannot spend > $500' : 'ERC-7579 rolling cap'}</span>
            <span className="text-indigo-400 font-bold group-hover:underline">Configure →</span>
          </p>
        </div>
      </div>

      {/* Main Raceway Operations (Interactive Simulator & Overspend Stress Test) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Multiverse Turbo Simulator */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-sky-400" />
                <span>High-Speed Trade & Settle Simulator</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Spawns 100 fast speculative branches in memory, picks the best rate in microseconds, and erases unchosen branches with zero rollback fee.
              </p>
            </div>
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 font-mono font-medium">
              Module 2: Multiverse
            </span>
          </div>

          {/* Trade Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Source Account</span>
              <span className="text-xs font-bold text-white font-mono mt-1 block">Gnosis Safe (Base L2)</span>
              <span className="text-[10px] text-emerald-400 font-mono">$3.89M Reserve</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Target Asset Sink</span>
              <span className="text-xs font-bold text-sky-300 font-mono mt-1 block">Circle USDC</span>
              <span className="text-[10px] text-slate-400 font-mono">0x8335...02913</span>
            </div>

            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] font-mono uppercase text-slate-500 block">Allocation Amount</span>
              <div className="flex items-center space-x-1 mt-0.5">
                <span className="text-xs text-slate-400 font-bold">$</span>
                <input
                  type="number"
                  value={tradeAmount}
                  onChange={(e) => setTradeAmount(Number(e.target.value) || 0)}
                  className="w-full bg-transparent text-white font-mono font-bold text-sm focus:outline-none"
                  min={1}
                  max={500}
                />
                <span className="text-[10px] text-slate-400">USDC</span>
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              onClick={handleRunMultiverseTrade}
              disabled={multiverseRunning || simState.estopActive}
              className="w-full sm:w-auto flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-xs py-3 px-5 rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{multiverseRunning ? 'Collapsing 100 Speculative Branches...' : `Fire Parallel Routes & Settle ($${tradeAmount} USDC)`}</span>
            </button>

            {/* Adversarial Overspend Simulation Trigger */}
            <button
              onClick={() => simulationEngine.simulateOverspend()}
              disabled={simState.estopActive}
              className="w-full sm:w-auto bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/80 font-bold text-xs py-3 px-4 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer"
              title="Test what happens when a rogue script or hallucinating bot attempts to exceed its allowance"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
              <span>Simulate Overspend ($570 EVM Revert)</span>
            </button>
          </div>

          {/* Multiverse Result Card */}
          {multiverseWinner && (
            <div className="bg-slate-950/80 border border-emerald-500/40 p-4 rounded-xl space-y-2 animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-400 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Optimal Route Committed in {multiverseWinner.latencyUs}µs</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {multiverseWinner.branchesDiscarded} losing routes erased for $0.00
                </span>
              </div>
              <p className="text-xs text-white font-mono">{multiverseWinner.route}</p>
              <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800">
                <span>Slippage: {multiverseWinner.slippagePct}%</span>
                <span className="text-sky-300">Receipt: {multiverseWinner.ed25519Receipt}</span>
              </div>
            </div>
          )}

          {/* Quick Real Dollar Problem Box */}
          <div className="bg-slate-950/50 border border-slate-800/80 p-3.5 rounded-xl text-xs space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
              The Real Dollar Problem Solved:
            </span>
            <p className="text-slate-300 text-xs">
              Traditional trading bots face front-running and heavy rollback fees when trades fail.
              VEKBOT wipes out failed paths in <strong>O(1) constant time (under 500µs)</strong>, ensuring you never pay rollback gas fees or leak private trading signals.
            </p>
          </div>
        </div>

        {/* Right Column (5 cols): Live Cognitive Reasoning & Intent Stream */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Cognitive Intent & Execution Stream</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Live On-Chain Log</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Real-time audit log tracking agent intent, destination assertions, and bytecode revert enforcement.
            </p>

            {/* Scrollable Log Feed */}
            <div className="mt-3 space-y-2.5 max-h-[310px] overflow-y-auto pr-1">
              {simState.reasoningLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-3 rounded-xl border text-xs font-mono transition-all ${
                    log.status === 'REVERTED'
                      ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                      : 'bg-slate-950/80 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-sky-400">{log.model}</span>
                    <span className="text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString()} • {log.latencyUs}µs
                    </span>
                  </div>
                  <p className="text-[11px] text-white mt-1 leading-snug">{log.intent}</p>
                  <div className="mt-2 pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 truncate max-w-[180px]">{log.targetVault}</span>
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                        log.status === 'REVERTED'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {log.status === 'REVERTED' ? 'REVERTED (ΔC=0)' : 'APPROVED'}
                    </span>
                  </div>
                  {log.revertDetail && (
                    <div className="mt-1.5 p-1.5 rounded bg-rose-950/80 text-[10px] text-rose-300 border border-rose-900">
                      {log.revertDetail}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Link to Spatial Cockpit */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Want to inspect these paths in 3D?</span>
            <button
              onClick={() => simulationEngine.setView('spatial')}
              className="text-xs text-sky-400 hover:text-sky-300 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <span>Launch 3D Cockpit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3 Core Buyer Personas Cards (Plain English & Business Value) */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">
          Who Uses This & What Real-World Dollar Problems Are Solved?
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
            <div className="flex items-center space-x-2 text-sky-400 font-bold text-xs">
              <TrendingUp className="w-4 h-4" />
              <span>DeFi Platforms & Market Makers</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>The Problem:</strong> Front-running, re-entrancy hacks, and expensive rollback fees. Rolling back failed trades costs massive latency.
            </p>
            <p className="text-[11px] text-emerald-400 font-medium">
              <strong>The Fix:</strong> VEKBOT wipes failed paths in constant time (under 500µs) with zero gas penalties.
            </p>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
            <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
              <Cpu className="w-4 h-4" />
              <span>AI Companies & Fund Managers</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>The Problem:</strong> Handing autonomous AI agents wallets ($5,000 for compute or arbitrage) risks runaway AI debt or prompt injection draining the treasury.
            </p>
            <p className="text-[11px] text-emerald-400 font-medium">
              <strong>The Fix:</strong> CAPPO locks the door the microsecond the limit is hit. Not a single extra cent can physically leave.
            </p>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
            <div className="flex items-center space-x-2 text-indigo-400 font-bold text-xs">
              <Layers className="w-4 h-4" />
              <span>Cross-Cloud & Bank Clearing</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>The Problem:</strong> Split-brain and zombie attacks when network links get cut between servers (AWS to GCP, Earth to Mars).
            </p>
            <p className="text-[11px] text-emerald-400 font-medium">
              <strong>The Fix:</strong> Monotonic CR0-CR4 register bank guarantees old state snapshots cannot be resurrected to steal funds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
