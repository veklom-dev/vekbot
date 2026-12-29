/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Veklom Modular Command Factory — Zero-Tab Spatial Stage
 *
 * Eliminates legacy multi-tab clutter while preserving 100% of platform capabilities:
 * - Pure-CSS drafting-grid themes (Drafting Green, Midnight Slate, Clean Obsidian, Blueprint Steel)
 * - Movable, minimizable, clonable capsules with in-place A / B slot flipping
 * - Magnetic Orthogonal Bus auto-wiring (snaps within 195px + manual edge-port wiring)
 * - Ink-aware 36x36 inline SVG 3D pencil cursor (hotspot 3,32) with dashed freehand SVG annotations
 * - Global canvas right-click menu + compact collapsible floating + Command Dock
 * - Responsive stacked grid on mobile viewports (<768px) for zero horizontal overflow
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildOrthogonalPath,
  buildPencilCursorCss,
  canRemoveCapsule,
  CAPSULE_CATALOG,
  CapsuleKind,
  cloneCapsule,
  computeMagneticBusLinks,
  DRAFTING_THEMES,
  DraftingTheme,
  flipCapsuleSlot,
  InkStroke,
  InteractionTool,
  OperatorRoleTier,
  OrthogonalBusLink,
  PENCIL_INKS,
  PencilInkColor,
  SpatialCapsule,
  StageOperatingMode,
} from '../../core/spatialStage';
import { SimulationState } from '../../core/simulationEngine';
import { SpatialCapsuleShell } from './SpatialCapsuleShell';
import { CapsuleContent } from './CapsuleContent';
import {
  ChevronDown,
  ChevronUp,
  Eraser,
  MousePointer2,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react';

interface CommandFactoryStageProps {
  capsules: SpatialCapsule[];
  manualLinks: OrthogonalBusLink[];
  theme: DraftingTheme;
  operatingMode: StageOperatingMode;
  roleTier: OperatorRoleTier;
  simState: SimulationState;
  onChangeCapsules: React.Dispatch<React.SetStateAction<SpatialCapsule[]>>;
  onChangeManualLinks: React.Dispatch<React.SetStateAction<OrthogonalBusLink[]>>;
  onChangeTheme: (t: DraftingTheme) => void;
  onChangeMode: (m: StageOperatingMode) => void;
  onResetLayout: () => void;
  onExpandFull3D: () => void;
  onImportBlueprintJson?: (raw: string) => boolean;
}

export const CommandFactoryStage: React.FC<CommandFactoryStageProps> = ({
  capsules,
  manualLinks,
  theme,
  operatingMode,
  roleTier,
  simState,
  onChangeCapsules,
  onChangeManualLinks,
  onChangeTheme,
  onChangeMode,
  onResetLayout,
  onExpandFull3D,
  onImportBlueprintJson,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tool, setTool] = useState<InteractionTool>('select');
  const [inkColor, setInkColor] = useState<PencilInkColor>('#34d399');
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<InkStroke | null>(null);
  const [wiringFromId, setWiringFromId] = useState<string | null>(null);
  const [zOrder, setZOrder] = useState<string[]>(() => capsules.map((c) => c.id));
  const [dockOpen, setDockOpen] = useState(true);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [canvasMenu, setCanvasMenu] = useState<{ x: number; y: number } | null>(null);
  const [capsuleHeights, setCapsuleHeights] = useState<Record<string, number>>({});
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const themeObj = DRAFTING_THEMES.find((t) => t.id === theme) || DRAFTING_THEMES[0];

  const handleMeasureHeight = useCallback((id: string, height: number) => {
    setCapsuleHeights((prev) => {
      if (prev[id] !== undefined && Math.abs(prev[id] - height) < 2) return prev;
      return { ...prev, [id]: height };
    });
  }, []);

  const allLinks = useMemo(
    () => computeMagneticBusLinks(capsules, manualLinks, capsuleHeights),
    [capsules, manualLinks, capsuleHeights]
  );

  const stageMinHeight = useMemo(() => {
    const maxY = capsules.reduce(
      (acc, c) => Math.max(acc, c.y + (c.minimized ? 70 : (capsuleHeights[c.id] || 380))),
      790
    );
    return Math.max(790, maxY + 100);
  }, [capsules, capsuleHeights]);

  const pencilCursor = useMemo(
    () => (tool === 'pencil' ? buildPencilCursorCss(inkColor) : undefined),
    [tool, inkColor]
  );

  const bringToFront = (id: string) => {
    setZOrder((prev) => [...prev.filter((item) => item !== id), id]);
  };

  const handleMove = (id: string, x: number, y: number) => {
    onChangeCapsules((prev) => prev.map((c) => (c.id === id ? { ...c, x, y } : c)));
  };

  const handleFlipSlot = (id: string) => {
    onChangeCapsules((prev) => flipCapsuleSlot(prev, id));
  };

  const handleClone = (id: string) => {
    const next = cloneCapsule(capsules, id, capsuleHeights);
    const newest = next[next.length - 1];
    onChangeCapsules(next);
    if (newest && newest.id !== id) {
      setZOrder((z) => [...z, newest.id]);
    }
  };

  const handleToggleMinimize = (id: string) => {
    onChangeCapsules((prev) =>
      prev.map((c) => (c.id === id ? { ...c, minimized: !c.minimized } : c))
    );
  };

  const handleRemove = (id: string) => {
    onChangeCapsules((prev) => {
      const target = prev.find((c) => c.id === id);
      if (!target || !canRemoveCapsule(target)) return prev;
      return prev.filter((c) => c.id !== id);
    });
    onChangeManualLinks((prev) => prev.filter((l) => l.fromId !== id && l.toId !== id));
  };

  const handleAddCapsule = (kind: CapsuleKind, atX?: number, atY?: number) => {
    const meta = CAPSULE_CATALOG.find((c) => c.kind === kind);
    if (!meta) return;
    const offset = (capsules.length % 5) * 32;
    const newCap: SpatialCapsule = {
      id: `cap-${kind}-${Date.now().toString(36)}`,
      kind: meta.kind,
      title: meta.title,
      slotALabel: meta.slotALabel,
      slotBLabel: meta.slotBLabel,
      activeSlot: 'A',
      zone: meta.defaultZone === 1 ? 2 : meta.defaultZone,
      x: atX ?? 60 + offset,
      y: atY ?? 60 + offset,
      width: meta.defaultWidth,
      minimized: false,
    };
    onChangeCapsules((prev) => [...prev, newCap]);
    setZOrder((prev) => [...prev, newCap.id]);
    setAddMenuOpen(false);
    setCanvasMenu(null);
  };

  const handleWire = (id: string) => {
    if (!wiringFromId) {
      setWiringFromId(id);
      return;
    }
    if (wiringFromId === id) {
      setWiringFromId(null);
      return;
    }
    const pairKey = [wiringFromId, id].sort().join('::');
    const exists = manualLinks.some((l) => [l.fromId, l.toId].sort().join('::') === pairKey);
    if (!exists) {
      onChangeManualLinks((prev) => [
        ...prev,
        {
          id: `manual-${pairKey}-${Date.now().toString(36)}`,
          fromId: wiringFromId,
          toId: id,
          autoMagnetic: false,
          label: 'Wired Bus',
        },
      ]);
    }
    setWiringFromId(null);
  };

  // Freehand dashed pencil annotation directly on stage background
  const handleStagePointerDown = (e: React.PointerEvent) => {
    setCanvasMenu(null);
    setAddMenuOpen(false);
    if (tool !== 'pencil' || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, input, select, textarea, canvas, a, section')) return;

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setActiveStroke({
      id: `ink-${Date.now()}`,
      color: inkColor,
      points: [{ x, y }],
    });
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (!activeStroke || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, { x, y }] } : null
    );
  };

  const handleStagePointerUp = () => {
    if (!activeStroke) return;
    if (activeStroke.points.length > 1) {
      setStrokes((prev) => [...prev, activeStroke]);
    }
    setActiveStroke(null);
  };

  const handleStageContextMenu = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('section')) return;
    e.preventDefault();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCanvasMenu({
      x: Math.min(rect.width - 210, Math.max(12, e.clientX - rect.left)),
      y: Math.min(rect.height - 260, Math.max(12, e.clientY - rect.top)),
    });
  };

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;

  return (
    <div
      ref={stageRef}
      data-testid="spatial-command-stage"
      data-theme={theme}
      data-tool={tool}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onContextMenu={handleStageContextMenu}
      style={{
        minHeight: `calc(100vh - 3.75rem)`,
        cursor: pencilCursor,
      }}
      className={`relative w-full ${themeObj.cssClass} overflow-x-hidden pb-24`}
    >
      {/* Subtle Top Stage Info Strip (Clean unboxed metadata, zero pills) */}
      <div className="max-w-[1440px] mx-auto px-6 pt-3.5 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-slate-200">
            {operatingMode === 'watch' ? 'Live Watch Mode' : 'Studio Simulator'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{themeObj.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{capsules.length} capsules active</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{allLinks.length} orthogonal bus links</span>
        </div>
        <div className="text-[11px] text-slate-400">
          {wiringFromId
            ? 'Click any capsule wire port to connect orthogonal bus'
            : tool === 'pencil'
            ? 'Ink Pencil active — drag empty grid to sketch, hold card 0.3s to grab'
            : 'Drag any capsule header to arrange · Right-click canvas or use + dock'}
        </div>
      </div>

      {/* Desktop Spatial Canvas OR Mobile Stacked Capsules (single mounted tree, zero duplicate WebGL/RPC instances) */}
      {isDesktop ? (
      <div
        className="relative max-w-[1440px] mx-auto"
        style={{ height: `${stageMinHeight}px` }}
      >
        {/* SVG Layer 1: Magnetic Orthogonal Bus Connectors */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-0"
        >
          {allLinks.map((link) => {
            const a = capsules.find((c) => c.id === link.fromId);
            const b = capsules.find((c) => c.id === link.toId);
            if (!a || !b) return null;
            const { d, midX, midY } = buildOrthogonalPath(a, b, capsuleHeights);
            return (
              <g key={link.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={link.autoMagnetic ? 'rgba(52, 211, 153, 0.35)' : 'rgba(56, 189, 248, 0.55)'}
                  strokeWidth="2"
                  className="bus-flow-line"
                />
                <circle cx={midX} cy={midY} r="3" fill={link.autoMagnetic ? '#34d399' : '#38bdf8'} />
              </g>
            );
          })}
        </svg>

        {/* SVG Layer 2: Freehand Dashed Pencil Annotations */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-30"
        >
          {allStrokes.map((st) => (
            <polyline
              key={st.id}
              fill="none"
              stroke={st.color}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="6 5"
              points={st.points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
            />
          ))}
        </svg>

        {/* Positioned Capsules */}
        {capsules.map((cap) => {
          const zIdx = Math.max(10, 10 + zOrder.indexOf(cap.id));
          return (
            <SpatialCapsuleShell
              key={cap.id}
              capsule={cap}
              activeTool={tool}
              isWiringSource={wiringFromId === cap.id}
              onMove={handleMove}
              onFlipSlot={handleFlipSlot}
              onClone={handleClone}
              onToggleMinimize={handleToggleMinimize}
              onRemove={handleRemove}
              onStartOrCompleteWire={handleWire}
              onBringToFront={bringToFront}
              onMeasureHeight={handleMeasureHeight}
              zIndex={zIdx}
            >
              <CapsuleContent
                kind={cap.kind}
                activeSlot={cap.activeSlot}
                minimized={cap.minimized}
                simState={simState}
                operatingMode={operatingMode}
                roleTier={roleTier}
                onExpandFull3D={onExpandFull3D}
                onImportBlueprintJson={onImportBlueprintJson}
              />
            </SpatialCapsuleShell>
          );
        })}
      </div>
      ) : (
      /* Mobile Responsive Stacked Capsules (<768px — Zero Horizontal Scroll) */
      <div className="px-3 pt-3 space-y-4">
        {capsules.map((cap) => (
          <section
            key={cap.id}
            aria-label={cap.title}
            className="rounded-xl bg-[#0d1514]/96 border border-white/12 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/8">
              <h2 className="text-xs font-semibold text-white truncate">{cap.title}</h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleFlipSlot(cap.id)}
                  className="px-2 py-1 rounded bg-white/10 text-[11px] font-mono text-slate-200 cursor-pointer"
                >
                  {cap.activeSlot}: {cap.activeSlot === 'A' ? cap.slotALabel : cap.slotBLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMinimize(cap.id)}
                  className="px-2 py-1 rounded bg-white/8 text-[11px] text-slate-300 cursor-pointer"
                >
                  {cap.minimized ? 'Show' : 'Hide'}
                </button>
              </div>
            </div>
            {!cap.minimized && (
              <div className="p-3.5">
                <CapsuleContent
                  kind={cap.kind}
                  activeSlot={cap.activeSlot}
                  minimized={cap.minimized}
                  simState={simState}
                  operatingMode={operatingMode}
                  roleTier={roleTier}
                  onExpandFull3D={onExpandFull3D}
                  onImportBlueprintJson={onImportBlueprintJson}
                />
              </div>
            )}
          </section>
        ))}
      </div>
      )}

      {/* Global Canvas Right-Click Context Menu */}
      {canvasMenu && (
        <div
          role="menu"
          style={{ left: canvasMenu.x, top: canvasMenu.y }}
          className="absolute z-50 w-52 rounded-xl bg-[#0b1312] border border-white/15 shadow-2xl py-1.5 text-xs text-slate-200"
        >
          <div className="px-3 py-1 text-[10px] font-mono text-slate-500">Spawn Capsule Here</div>
          {CAPSULE_CATALOG.map((item) => (
            <button
              key={item.kind}
              type="button"
              role="menuitem"
              onClick={() => handleAddCapsule(item.kind, canvasMenu.x, canvasMenu.y)}
              className="w-full text-left px-3 py-1.5 hover:bg-white/10 cursor-pointer truncate"
            >
              + {item.title}
            </button>
          ))}
        </div>
      )}

      {/* Floating Bottom + Command Dock (Collapsible, Single-Row Controls) */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-20px)]">
        {/* Add Capsule Popover */}
        {addMenuOpen && (
          <div
            role="menu"
            aria-label="Add Capsule Catalog"
            className="mb-2 w-[320px] sm:w-[460px] mx-auto rounded-xl bg-[#0b1312] border border-white/15 shadow-2xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[55vh] overflow-y-auto capsule-scroll"
          >
            {CAPSULE_CATALOG.map((item) => (
              <button
                key={item.kind}
                type="button"
                role="menuitem"
                onClick={() => handleAddCapsule(item.kind)}
                className="text-left p-2.5 rounded-lg hover:bg-white/10 border border-transparent hover:border-white/10 transition-colors cursor-pointer"
              >
                <div className="text-xs font-semibold text-white">{item.title}</div>
                <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{item.subtitle}</div>
              </button>
            ))}
          </div>
        )}

        <div className="rounded-xl bg-[#0b1312]/96 border border-white/14 shadow-2xl px-2.5 py-1.5 flex items-center gap-2 flex-nowrap overflow-x-auto capsule-scroll">
          {/* Collapse / Expand Dock */}
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-label={dockOpen ? 'Collapse command dock' : 'Expand command dock'}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>

          {/* Primary + Add Capsule Button */}
          <button
            type="button"
            onClick={() => setAddMenuOpen((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Capsule</span>
          </button>

          {dockOpen && (
            <>
              <div className="h-5 w-px bg-white/12 hidden sm:block" />

              {/* Select vs Ink Pencil Mode */}
              <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => setTool('select')}
                  aria-label="Select and move tool"
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    tool === 'select' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <MousePointer2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Move</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTool('pencil')}
                  aria-label="Ink pencil annotation tool"
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                    tool === 'pencil' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" style={{ color: inkColor }} />
                  <span className="hidden sm:inline">Ink</span>
                </button>
              </div>

              {/* 5 Ink Swatches (when Pencil active) */}
              {tool === 'pencil' && (
                <div className="flex items-center gap-1">
                  {PENCIL_INKS.map((ink) => (
                    <button
                      key={ink.hex}
                      type="button"
                      onClick={() => setInkColor(ink.hex)}
                      aria-label={`Ink color ${ink.name}`}
                      title={ink.name}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                        inkColor === ink.hex ? 'border-white scale-110' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: ink.hex }}
                    />
                  ))}
                  {strokes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStrokes([])}
                      aria-label="Clear ink annotations"
                      title="Clear ink"
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}

              <div className="h-5 w-px bg-white/12 hidden sm:block" />

              {/* 4 Drafting Grid Theme Swatches */}
              <div className="flex items-center gap-1" role="group" aria-label="Drafting grid theme">
                {DRAFTING_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    aria-label={`Theme ${t.label}`}
                    title={t.label}
                    className={`w-5 h-5 rounded-md border cursor-pointer flex items-center justify-center ${
                      theme === t.id ? 'border-white bg-white/15' : 'border-white/15 bg-black/30 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.swatch }} />
                  </button>
                ))}
              </div>

              <div className="h-5 w-px bg-white/12 hidden sm:block" />

              {/* Studio / Watch Mode Flip */}
              <button
                type="button"
                onClick={() => onChangeMode(operatingMode === 'watch' ? 'studio' : 'watch')}
                className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-white/15 text-xs font-medium text-slate-200 whitespace-nowrap cursor-pointer"
              >
                {operatingMode === 'watch' ? 'Watch Mode' : 'Studio Mode'}
              </button>

              {/* Reset Stage Layout */}
              <button
                type="button"
                onClick={onResetLayout}
                aria-label="Reset spatial layout"
                title="Reset default 4-capsule layout"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
