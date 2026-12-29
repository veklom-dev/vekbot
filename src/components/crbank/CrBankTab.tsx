/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { siliconEngine, ControlRegisters } from '../../core/crBank';
import { Cpu, RotateCcw, ArrowUpRight, Sparkles, Hash, Lock, ShieldCheck } from 'lucide-react';

export const CrBankTab: React.FC<{ plainEnglishMode: boolean }> = ({ plainEnglishMode }) => {
  const [registers, setRegisters] = useState<ControlRegisters>(siliconEngine.getRegisters());
  const [history, setHistory] = useState(siliconEngine.getHistory());
  const [spendAmount, setSpendAmount] = useState(25);

  const handleRatchet = () => {
    siliconEngine.ratchetForward(`Manual trade executed: $${spendAmount} USDC`, spendAmount);
    setRegisters(siliconEngine.getRegisters());
    setHistory([...siliconEngine.getHistory()]);
  };

  const handleRotateEpoch = () => {
    siliconEngine.rotateEpoch();
    setRegisters(siliconEngine.getRegisters());
    setHistory([...siliconEngine.getHistory()]);
  };

  return (
    <div className="space-y-6">
      {/* Plain English Banner */}
      {plainEnglishMode && (
        <div className="bg-slate-900/90 border border-amber-800/40 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-amber-300">
                In Plain English: The Digital Odometer (Silicon Engine & CR Bank)
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Just like a car odometer only rolls forward (+1 mile) and can never be wound backward,
                VEKBOT has a tamper-proof digital odometer (CR4). Every approved transaction clicks it forward.
                If an attacker tries to replay yesterday's transaction, the system checks the number and immediately rejects it
                because the odometer is already way past yesterday's number.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-amber-400" />
            <span>Silicon Engine & Control Register Bank (CR0–CR4)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Hardware security chip simulated in pure software. Deterministic state anchors that ratchet strictly forward.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleRotateEpoch}
            className="bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs px-3.5 py-2 rounded-xl transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rotate Epoch (CR1++)</span>
          </button>
          <button
            onClick={handleRatchet}
            className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-1.5 cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Tick Odometer (+1)</span>
          </button>
        </div>
      </div>

      {/* 5 Registers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* CR0 */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-sky-400">CR0 • Lineage Root</span>
            <Lock className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="font-mono text-xs text-white bg-slate-950 p-2.5 rounded-xl border border-slate-800 break-all">
            {registers.cr0}
          </div>
          <p className="text-[11px] text-slate-400">
            Sovereign cryptographic root of identity. Anchors all downstream authority grants.
          </p>
        </div>

        {/* CR1 */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-indigo-400">CR1 • Monotonic Epoch</span>
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="font-mono text-2xl font-black text-indigo-300 bg-slate-950 p-2 rounded-xl border border-slate-800">
            Epoch #{registers.cr1}
          </div>
          <p className="text-[11px] text-slate-400">
            Rotates each session/day. Old capability leases instantly invalidate upon rotation.
          </p>
        </div>

        {/* CR2 */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-emerald-400">CR2 • Rolling PCR Hash</span>
            <Hash className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="font-mono text-[11px] text-emerald-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800 break-all">
            {registers.cr2}
          </div>
          <p className="text-[11px] text-slate-400">
            SHA-256 rolling state accumulator. Binds every state mutation into an unbreakable chain.
          </p>
        </div>

        {/* CR3 */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-amber-400">CR3 • CAPPO Bounds</span>
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="font-mono text-xs text-amber-200 bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1">
            <div className="flex justify-between">
              <span>Spent / Daily Cap:</span>
              <span className="font-bold">${registers.cr3.currentSpentUsd.toFixed(2)} / ${registers.cr3.dailyCapUsd.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Max Call Depth:</span>
              <span>{registers.cr3.maxCallDepth} levels</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Physical spending headroom. Intercepts transaction before EVM submission if exceeded.
          </p>
        </div>

        {/* CR4 */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl space-y-2 lg:col-span-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-rose-400">CR4 • Consequence Odometer (Anti-Rollback)</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="font-mono text-3xl font-black text-rose-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-baseline justify-between">
            <span>#{registers.cr4.toLocaleString()}</span>
            <span className="text-xs text-slate-500 font-mono">Monotonic: Cannot Decrease</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Every valid transaction ticks this odometer forward. Replay attacks are instantly dropped fail-closed.
          </p>
        </div>
      </div>

      {/* Odometer History */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-2">Recent CR4 Odometer Transitions</h3>
        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
          {history.map((h, i) => (
            <div key={i} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-3">
                <span className="text-rose-400 font-bold">CR4: #{h.cr4}</span>
                <span className="text-white">{h.action}</span>
              </div>
              <span className="text-slate-500 text-[10px]">{new Date(h.timestamp).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
