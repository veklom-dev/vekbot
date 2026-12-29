/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { cappoGovernor, CapabilityLease } from '../../core/cappoLeases';
import { simulationEngine } from '../../core/simulationEngine';
import { CreditCard, Plus, ShieldCheck, ShieldAlert, Clock, AlertTriangle, CheckCircle2, Lock, Sparkles } from 'lucide-react';

export const SpendCardsTab: React.FC<{ plainEnglishMode: boolean }> = ({ plainEnglishMode }) => {
  const [leases, setLeases] = useState<CapabilityLease[]>(cappoGovernor.getLeases());
  const [executionLog, setExecutionLog] = useState(cappoGovernor.getExecutionLog());
  const [newAgentName, setNewAgentName] = useState('Claude-3.7-Sonnet-Runner');
  const [newCapAmount, setNewCapAmount] = useState(100);
  const [newTtlSeconds, setNewTtlSeconds] = useState(90);
  const [testAmount, setTestAmount] = useState(570);
  const [lastEvalResult, setLastEvalResult] = useState<any>(null);

  const handleMintCard = () => {
    cappoGovernor.mintLease(newAgentName, newCapAmount, newTtlSeconds);
    setLeases([...cappoGovernor.getLeases()]);
  };

  const handleTestExecution = (leaseId: string, amount: number) => {
    const res = cappoGovernor.evaluateExecution(leaseId, amount);
    setLastEvalResult(res);
    setLeases([...cappoGovernor.getLeases()]);
    setExecutionLog([...cappoGovernor.getExecutionLog()]);

    if (!res.approved) {
      simulationEngine.simulateOverspend();
    } else {
      simulationEngine.executeNormalTrade(amount);
    }
  };

  return (
    <div className="space-y-6">
      {/* Plain English Banner */}
      {plainEnglishMode && (
        <div className="bg-slate-900/90 border border-indigo-800/40 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-indigo-300">
                In Plain English: The Smart Allowance Piggy Bank (CAPPO)
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Imagine giving a hyper-intelligent AI bot a debit card with a strict $50 limit that automatically deletes itself after 90 seconds.
                Even if a hacker tries to trick the bot into sending $5,000, the cash register (VeklomAuthorityGate.sol on Base) slams shut instantly.
                The bot literally <em>cannot</em> spend more than you allowed.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header & Mint Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            <span>Disposable Agent Spend Cards (ERC-7579 Capability Leases)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Clamped directly onto Gnosis Safe smart accounts on Base Layer 2. Zero treasury loss guarantee.
          </p>
        </div>

        {/* Mint New Card Modal Trigger */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <input
            type="text"
            value={newAgentName}
            onChange={(e) => setNewAgentName(e.target.value)}
            className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-xl text-xs text-white placeholder-slate-500 font-mono w-48"
            placeholder="Agent Label"
          />
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white font-mono">
            <span className="text-slate-500 mr-1">$</span>
            <input
              type="number"
              value={newCapAmount}
              onChange={(e) => setNewCapAmount(Number(e.target.value))}
              className="w-14 bg-transparent focus:outline-none font-bold"
            />
          </div>
          <button
            onClick={handleMintCard}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-indigo-500/20 flex items-center space-x-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Issue Card</span>
          </button>
        </div>
      </div>

      {/* Active Spend Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {leases.map((lease) => {
          const remaining = Math.max(0, lease.spendingCapUsd - lease.currentSpentUsd);
          const percentUsed = Math.min(100, Math.round((lease.currentSpentUsd / lease.spendingCapUsd) * 100));

          return (
            <div
              key={lease.id}
              className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border border-slate-800 hover:border-slate-700 p-5 rounded-2xl relative overflow-hidden group shadow-xl transition-all"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="font-mono text-xs font-bold text-white">{lease.agentLabel}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 font-mono">
                  ERC-7579 LEASE
                </span>
              </div>

              {/* Card Body */}
              <div className="my-4 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-slate-400">Spending Allowance:</span>
                  <span className="text-lg font-black font-mono text-white">${lease.spendingCapUsd.toFixed(2)} USDC</span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      percentUsed > 80 ? 'bg-rose-500' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                    }`}
                    style={{ width: `${percentUsed}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1">
                  <span>Spent: ${lease.currentSpentUsd.toFixed(2)}</span>
                  <span className="text-emerald-400 font-bold">Remaining: ${remaining.toFixed(2)}</span>
                </div>
              </div>

              {/* Card Footer Parameters */}
              <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 text-[11px] font-mono space-y-1 text-slate-400">
                <div className="flex justify-between">
                  <span>Target Asset:</span>
                  <span className="text-sky-300">Circle USDC (Base)</span>
                </div>
                <div className="flex justify-between">
                  <span>Session TTL:</span>
                  <span className="text-amber-400">{lease.ttlSeconds}s Rolling Window</span>
                </div>
                <div className="flex justify-between">
                  <span>Safe Clamp:</span>
                  <span className="text-slate-300 truncate max-w-[130px]">{lease.safeAccount}</span>
                </div>
              </div>

              {/* Interactive Test Actions for This Card */}
              <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleTestExecution(lease.id, 25.0)}
                  className="bg-slate-800 hover:bg-slate-700 text-white font-medium text-[11px] py-1.5 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  Spend $25.00
                </button>
                <button
                  onClick={() => handleTestExecution(lease.id, 570.0)}
                  className="bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/80 font-bold text-[11px] py-1.5 px-2 rounded-lg transition-colors cursor-pointer flex items-center justify-center space-x-1"
                  title="Test $570 overspend to trigger inline bytecode revert"
                >
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  <span>Try $570 Overspend</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Evaluation Result Toast / Notice */}
      {lastEvalResult && (
        <div
          className={`p-4 rounded-2xl border text-xs font-mono transition-all animate-in fade-in duration-200 ${
            lastEvalResult.approved
              ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
              : 'bg-rose-950/40 border-rose-500 text-rose-200'
          }`}
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
            <span className="font-bold flex items-center space-x-2">
              {lastEvalResult.approved ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>On-Chain Execution Approved: {lastEvalResult.eventSignature}</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>Hard EVM Bytecode Revert: {lastEvalResult.eventSignature}</span>
                </>
              )}
            </span>
            <span className="text-[10px] text-slate-400">Tx: {lastEvalResult.txHash.slice(0, 18)}...</span>
          </div>
          {lastEvalResult.revertReason && (
            <p className="mt-2 text-rose-300 font-bold text-xs">{lastEvalResult.revertReason}</p>
          )}
          <div className="mt-2 text-[11px] text-slate-300">
            Remaining Daily Headroom: ${lastEvalResult.remainingDailyAllowance.toFixed(2)} USDC | Invariant ΔC ≡ 0 Preserved.
          </div>
        </div>
      )}

      {/* On-Chain Execution Log (VeklomAuthorityGate Events) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-2">
          On-Chain Event Ledger (VeklomAuthorityGate.sol)
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          Structured, indexable events emitted directly into Base EVM blocks on every validation attempt.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Agent</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Target Address</th>
                <th className="py-2.5 px-3">Reason / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {executionLog.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-950/50">
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        ev.type === 'APPROVED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {ev.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-400">{new Date(ev.timestamp).toLocaleTimeString()}</td>
                  <td className="py-2.5 px-3 text-white font-bold">{ev.agentLabel}</td>
                  <td className="py-2.5 px-3 text-amber-300">${ev.amountUsd.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-slate-400 truncate max-w-[140px]">{ev.targetVault}</td>
                  <td className="py-2.5 px-3 text-slate-300">{ev.reason || 'Allowlist & Budget Verified'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
