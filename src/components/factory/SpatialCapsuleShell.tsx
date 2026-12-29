/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Tactile Spatial Capsule Shell
 * - Single-elevation flat architectural card (zero nested clutter, zero candy pills)
 * - In-place A / B Slot Flip + Clone Mirror + Minimize + Zone 1 Admin-Pinned protection
 * - Header drag-to-move OR 0.3s long-press grab anywhere on capsule (even in Pencil mode)
 * - Left/Right 24px edge proximity handles for manual Orthogonal Bus wiring
 * - Right-click contextual menu mirroring floating + dock actions
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  canRemoveCapsule,
  InteractionTool,
  SpatialCapsule,
} from '../../core/spatialStage';
import {
  Copy,
  GitBranch,
  Lock,
  Maximize2,
  Minimize2,
  Move,
  Repeat2,
  X,
} from 'lucide-react';

interface SpatialCapsuleShellProps {
  capsule: SpatialCapsule;
  activeTool: InteractionTool;
  isWiringSource: boolean;
  onMove: (id: string, x: number, y: number) => void;
  onFlipSlot: (id: string) => void;
  onClone: (id: string) => void;
  onToggleMinimize: (id: string) => void;
  onRemove: (id: string) => void;
  onStartOrCompleteWire: (id: string) => void;
  onBringToFront: (id: string) => void;
  onMeasureHeight?: (id: string, height: number) => void;
  zIndex: number;
  children: React.ReactNode;
}

export const SpatialCapsuleShell: React.FC<SpatialCapsuleShellProps> = ({
  capsule,
  activeTool,
  isWiringSource,
  onMove,
  onFlipSlot,
  onClone,
  onToggleMinimize,
  onRemove,
  onStartOrCompleteWire,
  onBringToFront,
  onMeasureHeight,
  zIndex,
  children,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const dragOriginRef = useRef<{ startX: number; startY: number; capX: number; capY: number } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !onMeasureHeight) return;
    const report = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 20) onMeasureHeight(capsule.id, h);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [capsule.id, capsule.activeSlot, capsule.minimized, onMeasureHeight]);

  const removable = canRemoveCapsule(capsule);

  const beginDrag = (clientX: number, clientY: number) => {
    onBringToFront(capsule.id);
    setIsDragging(true);
    dragOriginRef.current = {
      startX: clientX,
      startY: clientY,
      capX: capsule.x,
      capY: capsule.y,
    };

    const handleMove = (ev: PointerEvent) => {
      if (!dragOriginRef.current) return;
      const dx = ev.clientX - dragOriginRef.current.startX;
      const dy = ev.clientY - dragOriginRef.current.startY;
      const nextX = Math.max(8, Math.round(dragOriginRef.current.capX + dx));
      const nextY = Math.max(8, Math.round(dragOriginRef.current.capY + dy));
      onMove(capsule.id, nextX, nextY);
    };

    const handleUp = () => {
      setIsDragging(false);
      dragOriginRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  // Long-press (~0.3s) anywhere on capsule body grabs it seamlessly
  const handleBodyPointerDown = (e: React.PointerEvent) => {
    setContextMenu(null);
    const target = e.target as HTMLElement;
    if (
      target.closest('button, input, select, textarea, canvas, a') ||
      e.button !== 0
    ) {
      return;
    }

    const startX = e.clientX;
    const startY = e.clientY;
    longPressTimerRef.current = window.setTimeout(() => {
      beginDrag(startX, startY);
    }, 300);

    const cancelHold = () => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      window.removeEventListener('pointerup', cancelHold);
      window.removeEventListener('pointermove', checkDrift);
    };

    const checkDrift = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 6) {
        cancelHold();
      }
    };

    window.addEventListener('pointerup', cancelHold);
    window.addEventListener('pointermove', checkDrift);
  };

  const handleHeaderPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    if (activeTool === 'pencil') {
      // Even in pencil mode, pressing and holding header 300ms grabs; quick tap stays clear
      handleBodyPointerDown(e);
      return;
    }
    e.stopPropagation();
    beginDrag(e.clientX, e.clientY);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onBringToFront(capsule.id);
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setContextMenu({
      x: Math.min(rect.width - 170, Math.max(8, e.clientX - rect.left)),
      y: Math.min(rect.height - 140, Math.max(8, e.clientY - rect.top)),
    });
  };

  const zoneLabel =
    capsule.zone === 1 ? 'Z1 Pinned' : capsule.zone === 2 ? 'Z2 Bounded' : 'Z3 Studio';

  return (
    <section
      ref={sectionRef}
      aria-label={capsule.title}
      data-testid={`capsule-${capsule.kind}`}
      data-slot={capsule.activeSlot}
      onPointerDown={handleBodyPointerDown}
      onContextMenu={handleContextMenu}
      style={{
        transform: `translate3d(${capsule.x}px, ${capsule.y}px, 0)`,
        width: `${capsule.width}px`,
        zIndex,
      }}
      className={`absolute top-0 left-0 max-w-[calc(100vw-24px)] rounded-xl bg-[#0d1514]/96 border transition-shadow duration-150 ${
        isWiringSource
          ? 'border-emerald-400 shadow-[0_0_0_2px_rgba(52,211,153,0.35)]'
          : isDragging
          ? 'border-emerald-400/70 shadow-2xl'
          : 'border-white/12 shadow-lg'
      }`}
    >
      {/* Edge Magnetic Bus Wire Port (Right) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onStartOrCompleteWire(capsule.id);
        }}
        title="Wire orthogonal bus to another capsule"
        aria-label={`Wire bus from ${capsule.title}`}
        className={`hidden md:flex items-center justify-center w-5 h-5 rounded-full absolute -right-2.5 top-1/2 -translate-y-1/2 border transition-colors cursor-pointer ${
          isWiringSource
            ? 'bg-emerald-500 border-emerald-200 text-slate-950'
            : 'bg-[#0d1514] border-white/20 text-slate-400 hover:border-emerald-400 hover:text-emerald-300'
        }`}
      >
        <GitBranch className="w-2.5 h-2.5" />
      </button>

      {/* Capsule Top Chrome */}
      <div
        onPointerDown={handleHeaderPointerDown}
        className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/8 select-none cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-2 min-w-0">
          {capsule.zone === 1 ? (
            <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <Move className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          )}
          <h2 className="text-[13px] font-semibold text-white truncate">{capsule.title}</h2>
          <span className="hidden sm:inline text-[11px] text-slate-500 whitespace-nowrap">
            · {zoneLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* In-Place A / B Flip Button */}
          <button
            type="button"
            onClick={() => onFlipSlot(capsule.id)}
            aria-label={`Flip ${capsule.title} between Slot A and Slot B`}
            title={`Flip view (${capsule.slotALabel} / ${capsule.slotBLabel})`}
            className="px-2 py-1 rounded-md bg-white/8 hover:bg-white/15 text-[11px] font-mono text-slate-200 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <Repeat2 className="w-3 h-3 text-emerald-400" />
            <span>
              {capsule.activeSlot}:{' '}
              {capsule.activeSlot === 'A' ? capsule.slotALabel : capsule.slotBLabel}
            </span>
          </button>

          {/* Clone Mirror Button */}
          <button
            type="button"
            onClick={() => onClone(capsule.id)}
            aria-label={`Clone ${capsule.title}`}
            title="Clone capsule reading the same shared memory slot"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          {/* Minimize / Restore Button */}
          <button
            type="button"
            onClick={() => onToggleMinimize(capsule.id)}
            aria-label={capsule.minimized ? `Expand ${capsule.title}` : `Minimize ${capsule.title}`}
            title={capsule.minimized ? 'Expand capsule' : 'Minimize capsule (suspends background loop)'}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {capsule.minimized ? (
              <Maximize2 className="w-3.5 h-3.5" />
            ) : (
              <Minimize2 className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Remove Button (Disabled for Zone 1 Admin-Pinned) */}
          {removable && (
            <button
              type="button"
              onClick={() => onRemove(capsule.id)}
              aria-label={`Remove ${capsule.title}`}
              title="Remove capsule from stage"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Capsule Body */}
      {!capsule.minimized && <div className="p-4">{children}</div>}

      {/* Capsule Right-Click Context Menu */}
      {contextMenu && (
        <div
          role="menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="absolute z-50 w-44 rounded-lg bg-[#0b1312] border border-white/15 shadow-2xl py-1 text-xs text-slate-200"
          onMouseLeave={() => setContextMenu(null)}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onFlipSlot(capsule.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/10 cursor-pointer"
          >
            Flip Slot A / B
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onClone(capsule.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/10 cursor-pointer"
          >
            Clone Live Mirror
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onStartOrCompleteWire(capsule.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/10 cursor-pointer"
          >
            Wire Orthogonal Bus
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMinimize(capsule.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-3 py-1.5 hover:bg-white/10 cursor-pointer"
          >
            {capsule.minimized ? 'Expand Capsule' : 'Minimize (Suspend Loop)'}
          </button>
          {removable ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onRemove(capsule.id);
                setContextMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-rose-500/20 text-rose-300 cursor-pointer border-t border-white/8 mt-1"
            >
              Remove Capsule
            </button>
          ) : (
            <div className="px-3 py-1.5 text-[11px] text-slate-500 border-t border-white/8 mt-1">
              Zone 1 Admin-Pinned
            </div>
          )}
        </div>
      )}
    </section>
  );
};
