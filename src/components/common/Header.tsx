/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { simulationEngine, SimulationState } from '../../core/simulationEngine';
import { ShieldCheck, ShieldAlert, AlertOctagon, Orbit, Gauge, BookOpen, Sparkles, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  simState: SimulationState;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, onTabChange, simState }) => {
  return (
    <header className="border-b border-slate-800 bg-slate-950/95 sticky top-0 z-40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Brand & Identity */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 p-0.5 shadow-lg shadow-blue-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <span className="font-mono font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-blue-500 text-sm">
                V⚡
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-base font-black tracking-tight text-white flex items-center space-x-1.5">
                <span>VEKBOT</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono font-medium">
                  reprewindai-dev
                </span>
              </h1>
              <span className="text-slate-600 text-xs">•</span>
              <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                Zero-Trust Consequence Firewall & 3D Spatial Cockpit
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-mono">
              Base Layer 2 (8453) • Gnosis Safe ERC-7579 • Strict ΔC ≡ 0
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Plain English / 12-Year-Old Explainer Toggle */}
          <button
            onClick={() => simulationEngine.togglePlainEnglish()}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              simState.plainEnglishMode
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
            }`}
            title="Toggle between Simple Plain English (12-year-old clear) and Deep-Tech Engineering Spec"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Explainer Mode:</span>
            <span className="font-semibold">{simState.plainEnglishMode ? 'Plain English' : 'Deep-Tech Spec'}</span>
          </button>

          {/* 2D Raceway vs 3D Spatial Cockpit Toggle */}
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => simulationEngine.setView('raceway')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                simState.activeView === 'raceway'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">2D Raceway</span>
            </button>
            <button
              onClick={() => simulationEngine.setView('spatial')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                simState.activeView === 'spatial'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Orbit className="w-3.5 h-3.5 text-sky-300" />
              <span>3D Spatial</span>
            </button>
          </div>

          {/* 1-TAP ESTOP Emergency Freeze */}
          <button
            onClick={() => simState.estopActive ? simulationEngine.resumeEStop() : simulationEngine.triggerEStop()}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-lg transition-all border cursor-pointer ${
              simState.estopActive
                ? 'bg-amber-600 hover:bg-amber-500 text-white border-amber-400'
                : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500 hover:shadow-rose-500/25'
            }`}
            title="Halts all trading and AI worker execution in under 0.051ms"
          >
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>{simState.estopActive ? 'RESUME' : '1-TAP ESTOP'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs (When in 2D Raceway View) */}
      {simState.activeView === 'raceway' && (
        <div className="border-t border-slate-800/80 bg-slate-950/60 overflow-x-auto scrollbar-none">
          <div className="max-w-7xl mx-auto px-4 flex space-x-1">
            {[
              { id: 'dashboard', label: '🏎️ High-Speed Raceway', sub: 'Speed Dials & Settle' },
              { id: 'allowance', label: '🛡️ Smart Allowance', sub: 'Spending Caps & Warning' },
              { id: 'cards', label: '💳 Spend Cards (ERC-7579)', sub: 'Capability Leases' },
              { id: 'virtualdb', label: '🪞 VirtualDB (CoW Mirror)', sub: '3-Bucket Zero Mutation' },
              { id: 'threats', label: '🔐 LockerPhycer & BYOK', sub: 'Threat Radar & Scrub' },
              { id: 'silicon', label: '⚙️ Silicon Engine (CR0-CR4)', sub: 'Digital Odometer' },
              { id: 'vchip', label: '📶 vChip 17×17 Optical', sub: 'Air-Gap Matrix' },
              { id: 'audit', label: '⚖️ Proof Vault (10 Crucibles)', sub: 'FRE 902 Forensic Notary' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-all whitespace-nowrap cursor-pointer flex flex-col items-start ${
                  currentTab === tab.id
                    ? 'border-blue-500 text-white bg-blue-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span className="font-semibold">{tab.label}</span>
                <span className="text-[10px] text-slate-500">{tab.sub}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
