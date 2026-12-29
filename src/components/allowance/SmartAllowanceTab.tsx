/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  smartAllowance,
  SmartAllowanceConfig,
  AgentAllowanceRule,
  TransactionAttemptResult,
} from '../../core/smartAllowance';
import { simulationEngine } from '../../core/simulationEngine';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Sparkles,
  Sliders,
  DollarSign,
  TrendingDown,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Zap,
} from 'lucide-react';

interface SmartAllowanceTabProps {
  plainEnglishMode: boolean;
}

export const SmartAllowanceTab: React.FC<SmartAllowanceTabProps> = ({ plainEnglishMode }) => {
  const [config, setConfig] = useState<SmartAllowanceConfig>(smartAllowance.getConfig());
  const [selectedAgentId, setSelectedAgentId] = useState<string>('agent_claude_treasury');
  const [testAmount, setTestAmount] = useState<number>(35);
  const [lastResult, setLastResult] = useState<TransactionAttemptResult | null>(null);

  // Edit global limits state
  const [globalBudgetInput, setGlobalBudgetInput] = useState<number>(config.globalDailyBudgetUsd);
  const [globalPerTxInput, setGlobalPerTxInput] = useState<number>(config.globalPerTxCapUsd);
  const [globalWarningThreshold, setGlobalWarningThreshold] = useState<number>(config.warningThresholdPct);

  // Edit agent limit state
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [editAgentDaily, setEditAgentDaily] = useState<number>(300);
  const [editAgentPerTx, setEditAgentPerTx] = useState<number>(100);

  useEffect(() => {
    const unsub = smartAllowance.subscribe((cfg) => setConfig({ ...cfg }));
    return unsub;
  }, []);

  const handleUpdateGlobal = (e: React.FormEvent) => {
    e.preventDefault();
    smartAllowance.updateGlobalLimits(globalBudgetInput, globalPerTxInput, globalWarningThreshold);
  };

  const handleSaveAgentRule = (agentId: string) => {
    smartAllowance.updateAgentRule(agentId, editAgentDaily, editAgentPerTx);
    setEditingAgentId(null);
  };

  const handleExecuteTransaction = () => {
    const res = smartAllowance.evaluateTransaction(selectedAgentId, testAmount);
    setLastResult(res);

    if (res.allowed) {
      simulationEngine.executeNormalTrade(testAmount);
    } else {
      simulationEngine.simulateOverspend();
    }
  };

  const handleResetBudgets = () => {
    smartAllowance.resetSpentBalances();
    setLastResult(null);
  };

  const selectedAgent = config.rules.find((r) => r.agentId === selectedAgentId);
  const auditLog = smartAllowance.getAuditLog();

  // Calculate totals
  const totalBlockedDollars = config.rules.reduce((acc, r) => acc + r.totalTransactionsBlocked * 570, 0);

  return (
    <div className="space-y-6">
      {/* Plain English Banner */}
      {plainEnglishMode && (
        <div className="bg-gradient-to-r from-emerald-950/40 via-teal-950/30 to-slate-900 border border-emerald-800/50 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-emerald-300">
                In Plain English: What Is the Smart Allowance?
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Think of the Smart Allowance like a <strong>pre-paid debit card with strict parental controls</strong> for autonomous AI bots.
                You set two simple rules: <em>"You can spend at most $150 per trade, and no more than $500 per day."</em>
                When an AI agent reaches 80%, the system alerts you in bright amber. If an agent tries to spend even one dollar over the cap,
                the cash register physically locks shut with a hard EVM revert. <strong>Zero dollars are ever lost ($0.00 lost guarantee).</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span>Smart Allowance & Autonomous Spending Caps</span>
            </h2>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono font-medium">
              EVM Invariant Guard
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict inline enforcement for autonomous agents. Reverts unauthorized transactions before funds move (ΔC ≡ 0).
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleResetBudgets}
            className="bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs px-3.5 py-2 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset 24h Budgets</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Cards: Global Allowance Health */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Global Daily Budget */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl relative">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-mono uppercase font-semibold">Global Daily Allowance</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-black font-mono text-white">
              ${config.globalSpentTodayUsd.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-500">
              / ${config.globalDailyBudgetUsd.toFixed(2)}
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 mt-2 border border-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                (config.globalSpentTodayUsd / config.globalDailyBudgetUsd) >= 1
                  ? 'bg-rose-500'
                  : (config.globalSpentTodayUsd / config.globalDailyBudgetUsd) >= 0.8
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
              }`}
              style={{
                width: `${Math.min(100, (config.globalSpentTodayUsd / config.globalDailyBudgetUsd) * 100)}%`,
              }}
            />
          </div>
          <span className="text-[10px] text-slate-500 font-mono mt-1.5 block">
            Remaining: ${(config.globalDailyBudgetUsd - config.globalSpentTodayUsd).toFixed(2)} USDC
          </span>
        </div>

        {/* Metric 2: Per-Transaction Cap */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-mono uppercase font-semibold">Per-Transaction Cap</span>
            <Lock className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-black font-mono text-sky-300">
              ${config.globalPerTxCapUsd.toFixed(2)}
            </span>
            <span className="text-xs font-mono text-slate-500">max / call</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Any single trade exceeding this ceiling is aborted at the pre-flight gate.
          </p>
        </div>

        {/* Metric 3: Early Warning Alert Threshold */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-mono uppercase font-semibold">Warning Threshold</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-black font-mono text-amber-300">
              {config.warningThresholdPct}%
            </span>
            <span className="text-xs font-mono text-slate-500">consumption</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Dispatches visible amber alert before the budget is completely exhausted.
          </p>
        </div>

        {/* Metric 4: Zero Dollars Lost Guarantee */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-mono uppercase font-semibold">Funds Lost to Overspend</span>
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-2xl font-black font-mono text-emerald-400">$0.00</span>
            <span className="text-xs font-mono text-emerald-500 font-bold">100% Protected</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {config.rules.reduce((acc, r) => acc + r.totalTransactionsBlocked, 0)} unauthorized calls physically blocked.
          </p>
        </div>
      </div>

      {/* Main Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Per-Agent Allowance Rules */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Sliders className="w-4 h-4 text-emerald-400" />
                  <span>Agent Allowance Rules & Health Status</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Real-time spending progress and granular limits for each autonomous worker.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {config.rules.map((rule) => {
                const percent = Math.min(100, Math.round((rule.spentTodayUsd / rule.dailyBudgetUsd) * 100));
                const remaining = Math.max(0, rule.dailyBudgetUsd - rule.spentTodayUsd);
                const isEditing = editingAgentId === rule.agentId;

                return (
                  <div
                    key={rule.agentId}
                    className={`p-4 rounded-xl border transition-all ${
                      rule.status === 'LOCKED_CAP_REACHED'
                        ? 'bg-rose-950/20 border-rose-800/80'
                        : rule.status === 'WARNING_APPROACHING'
                        ? 'bg-amber-950/20 border-amber-600/70'
                        : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            rule.status === 'LOCKED_CAP_REACHED'
                              ? 'bg-rose-500'
                              : rule.status === 'WARNING_APPROACHING'
                              ? 'bg-amber-400 animate-pulse'
                              : 'bg-emerald-400'
                          }`}
                        />
                        <span className="font-mono text-xs font-bold text-white">{rule.agentName}</span>
                      </div>

                      {/* Status Badge */}
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                          rule.status === 'LOCKED_CAP_REACHED'
                            ? 'bg-rose-500/10 text-rose-300 border-rose-500/40'
                            : rule.status === 'WARNING_APPROACHING'
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {rule.status === 'LOCKED_CAP_REACHED'
                          ? '100% CAP REACHED (LOCKED)'
                          : rule.status === 'WARNING_APPROACHING'
                          ? `⚠️ WARNING: ${percent}% USED`
                          : 'HEALTHY (<80%)'}
                      </span>
                    </div>

                    {/* Progress Bar with Color Transitions */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-400">
                          Spent: <strong className="text-white">${rule.spentTodayUsd.toFixed(2)}</strong>
                        </span>
                        <span className="text-slate-400">
                          Daily Cap: <strong className="text-white">${rule.dailyBudgetUsd.toFixed(2)}</strong>
                        </span>
                      </div>

                      <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            percent >= 100
                              ? 'bg-rose-500'
                              : percent >= rule.warningThresholdPct
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-0.5">
                        <span>Per-Tx Ceiling: <strong className="text-sky-300">${rule.perTxCapUsd.toFixed(2)}</strong></span>
                        <span className="text-emerald-400 font-bold">Remaining: ${remaining.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Edit Section */}
                    {isEditing ? (
                      <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                        <label className="text-slate-400 text-[11px]">Daily Cap ($):</label>
                        <input
                          type="number"
                          value={editAgentDaily}
                          onChange={(e) => setEditAgentDaily(Number(e.target.value))}
                          className="bg-slate-900 border border-slate-700 px-2 py-1 rounded w-20 text-white font-mono"
                        />
                        <label className="text-slate-400 text-[11px]">Single-Tx Cap ($):</label>
                        <input
                          type="number"
                          value={editAgentPerTx}
                          onChange={(e) => setEditAgentPerTx(Number(e.target.value))}
                          className="bg-slate-900 border border-slate-700 px-2 py-1 rounded w-20 text-white font-mono"
                        />
                        <button
                          onClick={() => handleSaveAgentRule(rule.agentId)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded text-xs cursor-pointer ml-auto"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingAgentId(null)}
                          className="text-slate-400 hover:text-white px-2 py-1 text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                        <span>
                          {rule.totalTransactionsApproved} approved • {rule.totalTransactionsBlocked} blocked
                        </span>
                        <button
                          onClick={() => {
                            setEditingAgentId(rule.agentId);
                            setEditAgentDaily(rule.dailyBudgetUsd);
                            setEditAgentPerTx(rule.perTxCapUsd);
                          }}
                          className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                        >
                          Configure Limits
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Global Configuration Drawer */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-2">Configure Global Treasury Caps</h3>
            <p className="text-xs text-slate-400 mb-3">
              Defines the master bounding parameters enforced across all autonomous agents.
            </p>

            <form onSubmit={handleUpdateGlobal} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div>
                <label className="text-slate-400 block mb-1">Global Daily Cap ($)</label>
                <input
                  type="number"
                  value={globalBudgetInput}
                  onChange={(e) => setGlobalBudgetInput(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  min={10}
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Per-Tx Ceiling ($)</label>
                <input
                  type="number"
                  value={globalPerTxInput}
                  onChange={(e) => setGlobalPerTxInput(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  min={5}
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Alert Trigger (% of Budget)</label>
                <input
                  type="number"
                  value={globalWarningThreshold}
                  onChange={(e) => setGlobalWarningThreshold(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold"
                  min={50}
                  max={95}
                />
              </div>

              <div className="sm:col-span-3 pt-2">
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
                >
                  Save Global Enforcement Policy
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column (5 cols): Interactive Simulation & Enforcement Gauntlet */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Smart Allowance Test Gauntlet</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Live Simulation</span>
            </div>
            <p className="text-xs text-slate-400">
              Test how the Smart Allowance reacts when transactions are within budget, approaching the warning limit, or exceeding the cap.
            </p>

            {/* Agent Select */}
            <div className="space-y-1.5 text-xs font-mono">
              <label className="text-slate-400 block">Select Agent to Test:</label>
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
              >
                {config.rules.map((r) => (
                  <option key={r.agentId} value={r.agentId}>
                    {r.agentName} (Daily Cap: ${r.dailyBudgetUsd}, Remaining: ${(r.dailyBudgetUsd - r.spentTodayUsd).toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            {/* Test Amount Input */}
            <div className="space-y-1.5 text-xs font-mono">
              <label className="text-slate-400 block">Transaction Amount ($ USDC):</label>
              <div className="flex items-center bg-slate-950 border border-slate-700 rounded-xl px-3 py-2">
                <span className="text-slate-500 font-bold mr-1">$</span>
                <input
                  type="number"
                  value={testAmount}
                  onChange={(e) => setTestAmount(Number(e.target.value))}
                  className="w-full bg-transparent text-white font-bold focus:outline-none"
                  min={1}
                />
              </div>
            </div>

            {/* Quick Test Presets */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold block">
                Quick Test Scenarios:
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <button
                  type="button"
                  onClick={() => setTestAmount(30)}
                  className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 text-left transition-colors cursor-pointer"
                >
                  <span className="text-emerald-400 block font-bold">$30 USDC</span>
                  <span className="text-[10px] text-slate-500">Normal Safe Spend</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedAgent) {
                      const triggerWarningAmt = Math.max(10, Math.floor(selectedAgent.dailyBudgetUsd * 0.82 - selectedAgent.spentTodayUsd));
                      setTestAmount(triggerWarningAmt);
                    }
                  }}
                  className="p-2 rounded-xl bg-amber-950/40 hover:bg-amber-900/50 text-amber-300 border border-amber-800/80 text-left transition-colors cursor-pointer"
                >
                  <span className="text-amber-400 block font-bold">Approach 80%</span>
                  <span className="text-[10px] text-amber-500">Trigger Warning</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTestAmount(120)}
                  className="p-2 rounded-xl bg-rose-950/30 hover:bg-rose-900/40 text-rose-300 border border-rose-800/60 text-left transition-colors cursor-pointer"
                >
                  <span className="text-rose-400 block font-bold">$120 USDC</span>
                  <span className="text-[10px] text-rose-500">Exceed Single Tx</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTestAmount(570)}
                  className="p-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-700 text-left transition-colors cursor-pointer"
                >
                  <span className="text-rose-300 block font-bold">$570 USDC</span>
                  <span className="text-[10px] text-rose-400">Exceed Daily Cap</span>
                </button>
              </div>
            </div>

            {/* Execute Button */}
            <button
              onClick={handleExecuteTransaction}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs py-3 rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <span>Submit Transaction Through Smart Allowance</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Real-Time Feedback Result Card */}
            {lastResult && (
              <div
                className={`p-4 rounded-xl border text-xs font-mono space-y-2 animate-in fade-in duration-150 ${
                  lastResult.allowed && lastResult.feedbackLevel === 'success'
                    ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                    : lastResult.allowed && lastResult.feedbackLevel === 'warning'
                    ? 'bg-amber-950/50 border-amber-500/60 text-amber-200'
                    : 'bg-rose-950/60 border-rose-500 text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center space-x-1.5">
                    {lastResult.allowed && lastResult.feedbackLevel === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : lastResult.allowed && lastResult.feedbackLevel === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-400 animate-pulse" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    )}
                    <span>{lastResult.allowed ? 'EXECUTION APPROVED' : 'TRANSACTION REVERTED'}</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(lastResult.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                <p className="text-[11px] leading-snug">{lastResult.feedbackMessage}</p>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                  <span>Remaining Allowance: ${lastResult.remainingDailyAllowanceUsd.toFixed(2)}</span>
                  <span className="text-emerald-400 font-bold">Zero Dollars Lost: $0.00 (ΔC ≡ 0)</span>
                </div>
              </div>
            )}
          </div>

          {/* Audit History Log */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-white mb-2">Smart Allowance Audit Log</h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {auditLog.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 font-mono">
                  No transaction attempts recorded yet.
                </div>
              ) : (
                auditLog.map((log, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl border text-xs font-mono flex items-center justify-between ${
                      log.allowed
                        ? 'bg-slate-950 border-slate-800 text-slate-300'
                        : 'bg-rose-950/40 border-rose-900 text-rose-300'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-white">{log.agentName}</span>
                      <span className="text-slate-500 text-[10px] block">
                        Attempted: ${log.amountUsd.toFixed(2)} • {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        log.allowed
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {log.code}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
