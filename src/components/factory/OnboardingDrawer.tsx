/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 28-Second 3-Click Onboarding Panel
 * Collapses 30-60-90 day enterprise onboarding into:
 *   1. Select Role Preset (Tier 1 Triage / Tier 2 Specialist / Tier 3 Critical Sign-Off)
 *   2. Select Vertical Pack & Visual Drafting Look
 *   3. Flip Studio Simulator ↔ Live Watch Mode
 */

import React, { useEffect } from 'react';
import {
  DRAFTING_THEMES,
  DraftingTheme,
  OperatorRoleTier,
  StageOperatingMode,
  VerticalPack,
} from '../../core/spatialStage';
import { Check, X } from 'lucide-react';

interface OnboardingDrawerProps {
  open: boolean;
  roleTier: OperatorRoleTier;
  verticalPack: VerticalPack;
  theme: DraftingTheme;
  operatingMode: StageOperatingMode;
  onSelectRole: (role: OperatorRoleTier) => void;
  onSelectPack: (pack: VerticalPack) => void;
  onSelectTheme: (theme: DraftingTheme) => void;
  onSelectMode: (mode: StageOperatingMode) => void;
  onClose: () => void;
}

const ROLES: Array<{ id: OperatorRoleTier; label: string; scope: string }> = [
  { id: 'tier-1-triage', label: 'Tier 1 · Triage Operator', scope: 'Exception validation & intake approvals' },
  { id: 'tier-2-specialist', label: 'Tier 2 · Cross-System Specialist', scope: 'Agent re-routing & root-cause overrides' },
  { id: 'tier-3-signoff', label: 'Tier 3 · Critical Sign-Off', scope: 'Policy overrides & full emergency authority' },
];

const PACKS: Array<{ id: VerticalPack; label: string; feed: string }> = [
  { id: 'defi-treasury', label: 'DeFi Treasury Vault', feed: 'Gnosis Safe · Base L2 · Smart Allowance' },
  { id: 'ai-worker-fleet', label: 'AI Worker Fleet Pack', feed: 'Token velocity · LockerPhycer · 17-Phase FSM' },
  { id: 'payment-rails', label: 'Payment Rails Control', feed: 'ISO 20022 · ERC-7579 Disposable Cards' },
  { id: 'sre-overnight', label: 'SRE Overnight Watch', feed: 'OpenTelemetry · 4–6h Global Relay' },
];

export const OnboardingDrawer: React.FC<OnboardingDrawerProps> = ({
  open,
  roleTier,
  verticalPack,
  theme,
  operatingMode,
  onSelectRole,
  onSelectPack,
  onSelectTheme,
  onSelectMode,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="28-Second Workspace Setup"
      className="fixed inset-x-0 top-[57px] z-50 border-b border-white/12 bg-[#0a1210] shadow-2xl max-h-[calc(100vh-57px)] overflow-y-auto capsule-scroll"
    >
      <div className="max-w-7xl mx-auto px-5 py-5">
        <div className="flex items-center justify-between pb-4 border-b border-white/8">
          <div>
            <h2 className="text-sm font-bold text-white">28-Second Launch Preset</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Studio Mode (training simulator) and Watch Mode (live operations) share the exact same canvas and safety locks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup panel"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {/* Step 1: Role Preset */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-white">01. Select Role Preset</div>
            <div className="space-y-1.5">
              {ROLES.map((r) => {
                const active = roleTier === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectRole(r.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600/20 border-emerald-400/60 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{r.label}</span>
                      {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{r.scope}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Vertical Pack & Drafting Look */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-white">02. Select Vertical Pack &amp; Look</div>
            <div className="grid grid-cols-2 gap-1.5">
              {PACKS.map((p) => {
                const active = verticalPack === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPack(p.id)}
                    className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600/20 border-emerald-400/60 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/20'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{p.label}</div>
                    <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.feed}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {DRAFTING_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTheme(t.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors ${
                    theme === t.id
                      ? 'bg-white/14 border-white/40 text-white font-medium'
                      : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: t.swatch }} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Flip to Live */}
          <div className="space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-white">03. Operating Mode</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectMode('studio')}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                    operatingMode === 'studio'
                      ? 'bg-amber-500/20 border-amber-400/60 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">Studio Mode</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Safe training simulator &amp; full layout remix
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMode('watch')}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                    operatingMode === 'watch'
                      ? 'bg-emerald-600/20 border-emerald-400/60 text-white'
                      : 'bg-white/[0.03] border-white/10 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">Live Watch Mode</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Production monitoring with Zone 1 locks
                  </div>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs cursor-pointer transition-colors"
            >
              Apply Preset &amp; Enter Stage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
