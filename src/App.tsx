/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * VEKBOT — Veklom Modular Command Factory
 * Clean 3-zone top bar + Zero-Tab Spatial Stage + Full-Stage 3D Sovereign Perimeter.
 */

import React, { useEffect, useState } from 'react';
import { simulationEngine, SimulationState } from './core/simulationEngine';
import {
  CAPSULE_CATALOG,
  createInitialCapsules,
  DraftingTheme,
  OperatorRoleTier,
  OrthogonalBusLink,
  parseBlueprint,
  serializeBlueprint,
  SpatialCapsule,
  StageOperatingMode,
  VerticalPack,
} from './core/spatialStage';
import {
  clearSavedBlueprint,
  loadSavedBlueprint,
  saveBlueprintLocal,
} from './core/localVault';
import { serverVaultClient } from './core/serverVaultClient';
import { CommandFactoryStage } from './components/factory/CommandFactoryStage';
import { OnboardingDrawer } from './components/factory/OnboardingDrawer';
import { SovereignPerimeter3D } from './components/factory/SovereignPerimeter3D';
import { AlertOctagon, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { VekbotEcosystemLanding } from './components/VekbotEcosystemLanding';

function VekbotCockpitWorkspace({ onBackToEcosystem }: { onBackToEcosystem?: () => void }) {
  const [savedInit] = useState(() => loadSavedBlueprint());
  const [simState, setSimState] = useState<SimulationState>(simulationEngine.getState());
  const [full3D, setFull3D] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [theme, setTheme] = useState<DraftingTheme>(savedInit?.theme ?? 'drafting-green');
  const [operatingMode, setOperatingMode] = useState<StageOperatingMode>(
    savedInit?.operatingMode ?? 'watch'
  );
  const [roleTier, setRoleTier] = useState<OperatorRoleTier>(
    savedInit?.roleTier ?? 'tier-2-specialist'
  );
  const [verticalPack, setVerticalPack] = useState<VerticalPack>(
    savedInit?.verticalPack ?? 'defi-treasury'
  );
  const [capsules, setCapsules] = useState<SpatialCapsule[]>(() => {
    if (!savedInit?.capsules?.length) return createInitialCapsules('defi-treasury');
    return savedInit.capsules.map((cap) => {
      const meta = CAPSULE_CATALOG.find((m) => m.kind === cap.kind);
      return meta
        ? { ...cap, slotALabel: meta.slotALabel, slotBLabel: meta.slotBLabel }
        : cap;
    });
  });
  const [manualLinks, setManualLinks] = useState<OrthogonalBusLink[]>(
    () => savedInit?.manualLinks ?? []
  );
  const [full3DNode, setFull3DNode] = useState<{
    name: string;
    type: string;
    address: string;
    status: string;
    desc: string;
  } | null>(null);
  const [exportToast, setExportToast] = useState<string | null>(null);

  useEffect(() => {
    return simulationEngine.subscribe((s) => setSimState({ ...s }));
  }, []);

  // Auto-persist workspace blueprint locally (debounced so drags stay silky smooth)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveBlueprintLocal({
        version: 'veklom-factory-1.0',
        theme,
        operatingMode,
        roleTier,
        verticalPack,
        capsules,
        manualLinks,
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [theme, operatingMode, roleTier, verticalPack, capsules, manualLinks]);

  // Keyboard shortcut: 'S' toggles Full 3D Sovereign Perimeter vs Spatial Command Stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 's' || e.key === 'S') {
        setFull3D((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectPack = (pack: VerticalPack) => {
    setVerticalPack(pack);
    setCapsules(createInitialCapsules(pack));
    setManualLinks([]);
  };

  const handleExportBlueprint = () => {
    const json = serializeBlueprint({
      version: 'veklom-factory-1.0',
      theme,
      operatingMode,
      roleTier,
      verticalPack,
      capsules,
      manualLinks,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veklom-blueprint-${verticalPack}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportToast('Workspace blueprint exported as JSON.');
    window.setTimeout(() => setExportToast(null), 3000);
  };

  return (
    <div className="min-h-screen bg-[#07110e] text-slate-100 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      {/* Strict 3-Zone Top Bar Contract: [Wordmark] — [4 concise nav links] — [1 Admin-Pinned CTA] */}
      <header className="sticky top-0 z-50 h-[57px] bg-[#081210]/96 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto h-full px-5 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            {onBackToEcosystem && (
              <button
                type="button"
                onClick={onBackToEcosystem}
                className="px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/30 hover:border-emerald-300 text-emerald-300 text-xs font-mono cursor-pointer"
              >
                ← Ecosystem
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFull3D(false);
                setSetupOpen(false);
              }}
              className="text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              VEKBOT
            </button>
          </div>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav aria-label="Workspace views" className="hidden md:flex items-center gap-7 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setFull3D(false);
                setSetupOpen(false);
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                !full3D && !setupOpen
                  ? 'text-white border-b border-emerald-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Spatial Stage
            </button>
            <button
              type="button"
              onClick={() => {
                setSetupOpen(false);
                setFull3D(true);
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                full3D ? 'text-white border-b border-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              3D Perimeter
            </button>
            <button
              type="button"
              onClick={() => setSetupOpen((v) => !v)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                setupOpen ? 'text-white border-b border-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
            >
              28s Setup
            </button>
            <button
              type="button"
              onClick={handleExportBlueprint}
              className="whitespace-nowrap shrink-0 pb-0.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Export JSON
            </button>
          </nav>

          {/* Zone 3: 1 Admin-Pinned Primary Action (Zone 1 Emergency Stop) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const nextStop = !simState.estopActive;
                if (nextStop) {
                  simulationEngine.triggerEStop();
                } else {
                  simulationEngine.resumeEStop();
                }
                if (serverVaultClient.isAdminUnlocked()) {
                  void serverVaultClient.updateServerPolicy({ emergencyStopped: nextStop });
                }
              }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                simState.estopActive
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              <AlertOctagon className="w-3.5 h-3.5" />
              <span>{simState.estopActive ? 'Resume Execution' : 'Emergency Stop'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Secondary Switcher (only visible <768px) */}
      <div className="md:hidden flex items-center justify-around px-3 py-2 bg-[#081210] border-b border-white/8 text-xs">
        <button
          type="button"
          onClick={() => {
            setFull3D(false);
            setSetupOpen(false);
          }}
          className={!full3D ? 'text-emerald-300 font-semibold' : 'text-slate-400'}
        >
          Spatial Stage
        </button>
        <button
          type="button"
          onClick={() => {
            setSetupOpen(false);
            setFull3D(true);
          }}
          className={full3D ? 'text-emerald-300 font-semibold' : 'text-slate-400'}
        >
          3D Perimeter
        </button>
        <button
          type="button"
          onClick={() => setSetupOpen((v) => !v)}
          className={setupOpen ? 'text-emerald-300 font-semibold' : 'text-slate-400'}
        >
          28s Setup
        </button>
      </div>

      {/* 28-Second Onboarding Drawer (on-demand only, never an arrival popup) */}
      <OnboardingDrawer
        open={setupOpen}
        roleTier={roleTier}
        verticalPack={verticalPack}
        theme={theme}
        operatingMode={operatingMode}
        onSelectRole={setRoleTier}
        onSelectPack={handleSelectPack}
        onSelectTheme={setTheme}
        onSelectMode={setOperatingMode}
        onClose={() => setSetupOpen(false)}
      />

      {/* Inline Alert Banner (only shown during active revert or ESTOP) */}
      {(simState.activeAlert || exportToast) && (
        <div
          role="alert"
          className={`px-5 py-2.5 border-b text-xs ${
            simState.activeAlert
              ? 'bg-rose-950/95 border-rose-500/50 text-rose-100'
              : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
          }`}
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-300" />
              <span className="font-semibold truncate">
                {simState.activeAlert ? simState.activeAlert.title : exportToast}
              </span>
              {simState.activeAlert && (
                <span className="hidden sm:inline text-rose-200/80 font-mono truncate">
                  · {simState.activeAlert.reason}
                </span>
              )}
            </div>
            {simState.activeAlert && (
              <button
                type="button"
                onClick={() => simulationEngine.clearAlert()}
                aria-label="Dismiss alert"
                className="p-1 rounded hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content: Full-Stage 3D Sovereign Perimeter OR Zero-Tab Spatial Stage */}
      <main className="flex-1 relative">
        {full3D ? (
          <div className="relative w-full h-[calc(100vh-57px)] bg-[#060d0b]">
            <SovereignPerimeter3D
              heightClass="h-full"
              fullStage={true}
              onSelectNode={setFull3DNode}
            />

            {/* Optional clicked node inspection card (solid backing, no backdrop-blur over WebGL) */}
            {full3DNode && (
              <div className="absolute top-4 left-4 w-72 rounded-xl bg-[#0b1412] border border-white/15 p-4 shadow-2xl text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <span className="text-[11px] text-emerald-300 font-medium">{full3DNode.type}</span>
                  <button
                    type="button"
                    onClick={() => setFull3DNode(null)}
                    aria-label="Close node details"
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-bold text-white mt-2">{full3DNode.name}</div>
                <p className="text-slate-300 mt-1 leading-relaxed">{full3DNode.desc}</p>
                <div className="mt-2 font-mono text-[11px] text-slate-400 break-all">
                  {full3DNode.address}
                </div>
              </div>
            )}

            {/* Clean Bottom Dock for Full 3D Stage (solid backing, zero center occlusion) */}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-xl bg-[#0b1412]/96 border border-white/14 px-4 py-2.5 flex items-center gap-3 shadow-2xl text-xs max-w-[94vw] flex-wrap justify-center">
              <span className="font-mono text-emerald-300 tabular-nums whitespace-nowrap">
                {simState.isSimulatingOverspend
                  ? 'EVM Revert Forced · ΔC ≡ 0'
                  : `Invariant ΔC ≡ 0 · ${simState.throughputOpsSec} ops/s`}
              </span>
              <div className="h-4 w-px bg-white/15 hidden sm:block" />
              <button
                type="button"
                onClick={() => simulationEngine.simulateOverspend()}
                disabled={simState.estopActive}
                className="px-3 py-1.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/40 text-rose-200 font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                Simulate $570 Revert
              </button>
              <button
                type="button"
                onClick={() => simulationEngine.executeNormalTrade(45)}
                disabled={simState.estopActive}
                className="px-3 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 font-medium whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                Send $45 Trade
              </button>
              <button
                type="button"
                onClick={() => setFull3D(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/18 text-white font-medium whitespace-nowrap cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Back to Stage</span>
              </button>
            </div>
          </div>
        ) : (
          <CommandFactoryStage
            capsules={capsules}
            manualLinks={manualLinks}
            theme={theme}
            operatingMode={operatingMode}
            roleTier={roleTier}
            simState={simState}
            onChangeCapsules={setCapsules}
            onChangeManualLinks={setManualLinks}
            onChangeTheme={setTheme}
            onChangeMode={setOperatingMode}
            onResetLayout={() => {
              clearSavedBlueprint();
              setCapsules(createInitialCapsules(verticalPack));
              setManualLinks([]);
            }}
            onExpandFull3D={() => setFull3D(true)}
            onImportBlueprintJson={(raw) => {
              const bp = parseBlueprint(raw);
              if (!bp) return false;
              setTheme(bp.theme);
              setOperatingMode(bp.operatingMode);
              setRoleTier(bp.roleTier);
              setVerticalPack(bp.verticalPack);
              setCapsules(bp.capsules);
              setManualLinks(bp.manualLinks ?? []);
              return true;
            }}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [showCockpit, setShowCockpit] = useState(false);
  if (showCockpit) {
    return <VekbotCockpitWorkspace onBackToEcosystem={() => setShowCockpit(false)} />;
  }
  return <VekbotEcosystemLanding onOpenCockpit={() => setShowCockpit(true)} />;
}
