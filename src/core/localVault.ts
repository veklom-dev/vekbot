/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Local Persistence Vault & Tamper-Evident Safety Site Ledger
 * Stores Smart Allowance policies, custom spatial workspace layouts, and a
 * hash-chained "Days Zero-Loss / Dollars Protected" public transparency log
 * locally in browser storage (zero cloud dependencies required).
 */

import { WorkspaceBlueprint, parseBlueprint, serializeBlueprint } from './spatialStage';
import { SmartAllowanceConfig } from './smartAllowance';

export type SafetyEventKind =
  | 'OVERSPEND_BLOCKED'
  | 'ATTACK_DRILL_PASSED'
  | 'EVM_PREFLIGHT_VERIFIED'
  | 'POLICY_UPDATED'
  | 'BREACH_RECORDED';

export interface SafetyRecordEntry {
  id: string;
  timestamp: number;
  kind: SafetyEventKind;
  summary: string;
  dollarsProtectedUsd: number;
  chainLabel: string;
  prevHash: string;
  entryHash: string;
}

export interface SafetyBoardState {
  startedAtMs: number;
  lastIncidentAtMs: number | null;
  lastDrillPassedCount: number;
  lastDrillTotalCount: number;
  lastDrillAtMs: number | null;
  entries: SafetyRecordEntry[];
}

export interface SafetyBoardMetrics {
  daysZeroLoss: number;
  totalDollarsProtectedUsd: number;
  attacksBlockedCount: number;
  chainIntact: boolean;
  totalRecordedEvents: number;
}

export const STORAGE_KEYS = {
  blueprint: 'veklom.factory.blueprint.v1',
  allowance: 'veklom.factory.allowance.v1',
  safetyBoard: 'veklom.factory.safetyBoard.v1',
} as const;

const GENESIS_HASH = '0000000000000000';

/**
 * Deterministic synchronous 64-bit hex digest (dual FNV-1a mix) so pure chain
 * verification runs synchronously in both browser and Node unit tests.
 */
export function computeEntryHash(prevHash: string, payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${prevHash}|${payload}`;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function buildCanonicalPayload(entry: Omit<SafetyRecordEntry, 'entryHash'>): string {
  return JSON.stringify({
    id: entry.id,
    timestamp: entry.timestamp,
    kind: entry.kind,
    summary: entry.summary,
    dollarsProtectedUsd: Number(entry.dollarsProtectedUsd.toFixed(2)),
    chainLabel: entry.chainLabel,
    prevHash: entry.prevHash,
  });
}

export function appendSafetyRecord(
  state: SafetyBoardState,
  input: {
    kind: SafetyEventKind;
    summary: string;
    dollarsProtectedUsd: number;
    chainLabel: string;
    timestamp?: number;
  }
): SafetyBoardState {
  const prevHash =
    state.entries.length > 0 ? state.entries[0].entryHash : GENESIS_HASH;
  const ts = input.timestamp ?? Date.now();
  const base: Omit<SafetyRecordEntry, 'entryHash'> = {
    id: `safe-${ts.toString(36)}-${state.entries.length + 1}`,
    timestamp: ts,
    kind: input.kind,
    summary: input.summary,
    dollarsProtectedUsd: Math.max(0, Number.isFinite(input.dollarsProtectedUsd) ? input.dollarsProtectedUsd : 0),
    chainLabel: input.chainLabel,
    prevHash,
  };
  const entryHash = computeEntryHash(prevHash, buildCanonicalPayload(base));
  const fullEntry: SafetyRecordEntry = { ...base, entryHash };

  const nextEntries = [fullEntry, ...state.entries].slice(0, 100);
  return {
    ...state,
    lastIncidentAtMs: input.kind === 'BREACH_RECORDED' ? ts : state.lastIncidentAtMs,
    entries: nextEntries,
  };
}

/**
 * Verifies every entry in reverse-chronological order against its predecessor hash.
 * Note: entries[0] is newest, entries[entries.length - 1] is oldest.
 */
export function verifySafetyChain(entries: SafetyRecordEntry[]): boolean {
  if (entries.length === 0) return true;
  for (let i = entries.length - 1; i >= 0; i--) {
    const current = entries[i];
    const expectedPrev = i === entries.length - 1 ? current.prevHash : entries[i + 1].entryHash;
    if (current.prevHash !== expectedPrev) return false;
    const { entryHash, ...rest } = current;
    const recomputed = computeEntryHash(current.prevHash, buildCanonicalPayload(rest));
    if (recomputed !== entryHash) return false;
  }
  return true;
}

export function computeSafetyBoardMetrics(
  state: SafetyBoardState,
  nowMs: number = Date.now()
): SafetyBoardMetrics {
  const referenceMs = state.lastIncidentAtMs ?? state.startedAtMs;
  const elapsedDays = Math.max(0, Math.floor((nowMs - referenceMs) / (1000 * 60 * 60 * 24)));
  let totalDollarsProtectedUsd = 0;
  let attacksBlockedCount = 0;

  for (const entry of state.entries) {
    totalDollarsProtectedUsd += entry.dollarsProtectedUsd;
    if (entry.kind === 'OVERSPEND_BLOCKED') {
      attacksBlockedCount += 1;
    }
  }

  return {
    daysZeroLoss: elapsedDays,
    totalDollarsProtectedUsd: Math.round(totalDollarsProtectedUsd * 100) / 100,
    attacksBlockedCount,
    chainIntact: verifySafetyChain(state.entries),
    totalRecordedEvents: state.entries.length,
  };
}

export function createInitialSafetyBoard(nowMs: number = Date.now()): SafetyBoardState {
  // Start clean with 1 verified baseline record (genesis check) — zero fake historical days
  const seed: SafetyBoardState = {
    startedAtMs: nowMs,
    lastIncidentAtMs: null,
    lastDrillPassedCount: 0,
    lastDrillTotalCount: 7,
    lastDrillAtMs: null,
    entries: [],
  };
  return appendSafetyRecord(seed, {
    kind: 'POLICY_UPDATED',
    summary: 'Genesis safety watch armed ($500/day · $150/tx fail-closed guard)',
    dollarsProtectedUsd: 0,
    chainLabel: 'Base 8453',
    timestamp: nowMs,
  });
}

/* -------------------------------------------------------------------------- */
/* Safe localStorage Adapters (Graceful in SSR / Node / Private Browsing)     */
/* -------------------------------------------------------------------------- */

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSavedBlueprint(): WorkspaceBlueprint | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(STORAGE_KEYS.blueprint);
  if (!raw) return null;
  return parseBlueprint(raw);
}

export function saveBlueprintLocal(bp: WorkspaceBlueprint): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.blueprint, serializeBlueprint(bp));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSavedBlueprint(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEYS.blueprint);
  } catch {
    // Ignore
  }
}

export function loadSavedAllowanceConfig(): SmartAllowanceConfig | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEYS.allowance);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.globalDailyBudgetUsd === 'number' &&
      typeof parsed.globalPerTxCapUsd === 'number' &&
      Array.isArray(parsed.rules)
    ) {
      return parsed as SmartAllowanceConfig;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAllowanceConfigLocal(cfg: SmartAllowanceConfig): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.allowance, JSON.stringify(cfg));
  } catch {
    // Ignore
  }
}

/* -------------------------------------------------------------------------- */
/* Reactive Safety Board Store (Persisted in localStorage)                    */
/* -------------------------------------------------------------------------- */

type SafetyListener = (state: SafetyBoardState) => void;

class SafetyBoardManager {
  private state: SafetyBoardState;
  private listeners: Set<SafetyListener> = new Set();

  constructor() {
    this.state = this.load();
  }

  private load(): SafetyBoardState {
    const storage = getStorage();
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEYS.safetyBoard);
        if (raw) {
          const parsed = JSON.parse(raw) as SafetyBoardState;
          if (parsed && typeof parsed.startedAtMs === 'number' && Array.isArray(parsed.entries)) {
            return parsed;
          }
        }
      } catch {
        // Fall through to clean initial state
      }
    }
    return createInitialSafetyBoard();
  }

  private persist() {
    const storage = getStorage();
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEYS.safetyBoard, JSON.stringify(this.state));
    } catch {
      // Ignore
    }
  }

  private notify() {
    this.persist();
    for (const fn of this.listeners) {
      fn(this.state);
    }
  }

  public getState(): SafetyBoardState {
    return this.state;
  }

  public subscribe(listener: SafetyListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  public recordEvent(input: {
    kind: SafetyEventKind;
    summary: string;
    dollarsProtectedUsd: number;
    chainLabel?: string;
  }) {
    this.state = appendSafetyRecord(this.state, {
      ...input,
      chainLabel: input.chainLabel ?? 'Base 8453',
    });
    this.notify();
  }

  public recordDrillOutcome(passed: number, total: number) {
    const now = Date.now();
    this.state = {
      ...appendSafetyRecord(this.state, {
        kind: 'ATTACK_DRILL_PASSED',
        summary: `Red-Team Defense Drill verified ${passed}/${total} live attack vectors`,
        dollarsProtectedUsd: 0,
        chainLabel: 'Base 8453',
        timestamp: now,
      }),
      lastDrillPassedCount: passed,
      lastDrillTotalCount: total,
      lastDrillAtMs: now,
    };
    this.notify();
  }

  public resetBoard() {
    this.state = createInitialSafetyBoard();
    this.notify();
  }
}

export const safetyBoard = new SafetyBoardManager();
