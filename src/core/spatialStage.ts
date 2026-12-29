/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modular Spatial Stage State, Authority Zones, Magnetic Orthogonal Bus Wiring,
 * 28-Second Role/Vertical Presets, and Blueprint Serialization.
 */

export type DraftingTheme =
  | 'drafting-green'
  | 'midnight-slate'
  | 'clean-obsidian'
  | 'blueprint-steel';

export type PencilInkColor =
  | '#38bdf8' // Ocean Blue
  | '#f59e0b' // Warm Gold
  | '#34d399' // Mint Green
  | '#f472b6' // Bright Pink
  | '#f8fafc'; // Chalk White

export type AuthorityZone = 1 | 2 | 3;
// Zone 1: Admin-Pinned / Hard-Locked (cannot be hidden or deleted)
// Zone 2: Bounded Customization (movable, minimizable, A/B flippable)
// Zone 3: Open Studio Mode (full clone, rewire, add/remove freedom)

export type CapsuleKind =
  | 'sovereign-perimeter'
  | 'smart-allowance'
  | 'agent-proxy'
  | 'safety-board'
  | 'raceway-telemetry'
  | 'base-live-rail'
  | 'virtualdb-proof'
  | 'spend-cards'
  | 'lockerphycer'
  | 'silicon-odometer'
  | 'vchip-optical'
  | 'workforce-relay';

export type OperatorRoleTier = 'tier-1-triage' | 'tier-2-specialist' | 'tier-3-signoff';
export type VerticalPack = 'defi-treasury' | 'ai-worker-fleet' | 'payment-rails' | 'sre-overnight';
export type StageOperatingMode = 'studio' | 'watch';
export type InteractionTool = 'select' | 'pencil';

export interface SpatialCapsule {
  id: string;
  kind: CapsuleKind;
  title: string;
  slotALabel: string;
  slotBLabel: string;
  activeSlot: 'A' | 'B';
  zone: AuthorityZone;
  x: number;
  y: number;
  width: number;
  minimized: boolean;
  clonedFrom?: string;
}

export interface OrthogonalBusLink {
  id: string;
  fromId: string;
  toId: string;
  autoMagnetic: boolean;
  label: string;
}

export interface InkStroke {
  id: string;
  color: PencilInkColor;
  points: Array<{ x: number; y: number }>;
}

export interface WorkspaceBlueprint {
  version: 'veklom-factory-1.0';
  theme: DraftingTheme;
  operatingMode: StageOperatingMode;
  roleTier: OperatorRoleTier;
  verticalPack: VerticalPack;
  capsules: SpatialCapsule[];
  manualLinks: OrthogonalBusLink[];
}

export const MAGNETIC_SNAP_DISTANCE_PX = 195;
export const EDGE_WIRE_PROXIMITY_PX = 24;

export const DRAFTING_THEMES: Array<{ id: DraftingTheme; label: string; cssClass: string; swatch: string }> = [
  { id: 'drafting-green', label: 'Drafting Green', cssClass: 'grid-drafting-green', swatch: '#10b981' },
  { id: 'midnight-slate', label: 'Midnight Slate', cssClass: 'grid-midnight-slate', swatch: '#38bdf8' },
  { id: 'clean-obsidian', label: 'Clean Obsidian', cssClass: 'grid-clean-obsidian', swatch: '#a1a1aa' },
  { id: 'blueprint-steel', label: 'Blueprint Steel', cssClass: 'grid-blueprint-steel', swatch: '#60a5fa' },
];

export const PENCIL_INKS: Array<{ name: string; hex: PencilInkColor }> = [
  { name: 'Ocean Blue', hex: '#38bdf8' },
  { name: 'Warm Gold', hex: '#f59e0b' },
  { name: 'Mint Green', hex: '#34d399' },
  { name: 'Bright Pink', hex: '#f472b6' },
  { name: 'Chalk White', hex: '#f8fafc' },
];

export const CAPSULE_CATALOG: Array<{
  kind: CapsuleKind;
  title: string;
  subtitle: string;
  slotALabel: string;
  slotBLabel: string;
  defaultZone: AuthorityZone;
  defaultWidth: number;
}> = [
  {
    kind: 'sovereign-perimeter',
    title: 'Sovereign Perimeter (3D)',
    subtitle: 'Live 3D force-field & Gnosis Safe execution gate',
    slotALabel: '3D Force Field',
    slotBLabel: 'Law 0 Matrix',
    defaultZone: 1,
    defaultWidth: 580,
  },
  {
    kind: 'smart-allowance',
    title: 'Smart Allowance Gate',
    subtitle: 'Daily & per-tx spending caps + live server Agent Spend Proxy',
    slotALabel: 'Guard & Test',
    slotBLabel: 'Agent Spend Proxy',
    defaultZone: 1,
    defaultWidth: 440,
  },
  {
    kind: 'agent-proxy',
    title: 'Agent Spend Proxy',
    subtitle: 'Server-enforced API keys, outbound spend gate & live curl proxy',
    slotALabel: 'Spend Proxy',
    slotBLabel: 'Spend Proxy',
    defaultZone: 2,
    defaultWidth: 560,
  },
  {
    kind: 'safety-board',
    title: 'Safety Site Board',
    subtitle: 'Shared server zero-loss board, SHA-256 ledger & 8-vector live drill',
    slotALabel: 'Public Safety',
    slotBLabel: '8-Vector Drill',
    defaultZone: 1,
    defaultWidth: 660,
  },
  {
    kind: 'raceway-telemetry',
    title: 'Zero-Copy Raceway',
    subtitle: 'Double-buffered SAB telemetry & parallel settle',
    slotALabel: 'Raceway Cue',
    slotBLabel: 'RCPT-1410 Bus',
    defaultZone: 2,
    defaultWidth: 500,
  },
  {
    kind: 'base-live-rail',
    title: 'Base L2 Live Rail',
    subtitle: 'Live Base RPC + real VeklomAuthorityGate.sol Base Sepolia deployer',
    slotALabel: 'Live RPC Feed',
    slotBLabel: 'On-Chain Gate',
    defaultZone: 2,
    defaultWidth: 660,
  },
  {
    kind: 'virtualdb-proof',
    title: 'VirtualDB & Proof Vault',
    subtitle: '3-bucket RAM mirror, 10 Crucibles & FRE 902 notary',
    slotALabel: 'RAM Mirror',
    slotBLabel: '10 Crucibles',
    defaultZone: 2,
    defaultWidth: 520,
  },
  {
    kind: 'spend-cards',
    title: 'ERC-7579 Spend Cards',
    subtitle: 'Disposable TTL capability leases for AI agents',
    slotALabel: 'Active Cards',
    slotBLabel: 'Event Ledger',
    defaultZone: 3,
    defaultWidth: 460,
  },
  {
    kind: 'lockerphycer',
    title: 'LockerPhycer & BYOK',
    subtitle: 'Pre-ingress threat radar & 17-phase microVM FSM',
    slotALabel: 'Threat Radar',
    slotBLabel: '17-Phase FSM',
    defaultZone: 3,
    defaultWidth: 480,
  },
  {
    kind: 'silicon-odometer',
    title: 'Silicon Odometer (CR0–CR4)',
    subtitle: 'Monotonic anti-replay registers & epoch rotation',
    slotALabel: 'Odometer',
    slotBLabel: 'CR Bank',
    defaultZone: 3,
    defaultWidth: 430,
  },
  {
    kind: 'vchip-optical',
    title: 'vChip 17×17 Optical',
    subtitle: 'Multi-spectral air-gap permit matrix (0 kbps RF)',
    slotALabel: '17×17 Card',
    slotBLabel: '120B Spec',
    defaultZone: 3,
    defaultWidth: 420,
  },
  {
    kind: 'workforce-relay',
    title: '4–6h Relay & Article 14',
    subtitle: 'Follow-the-Sun shifts, competency tiers & compliance',
    slotALabel: 'Global Relay',
    slotBLabel: 'EU AI Act 14',
    defaultZone: 2,
    defaultWidth: 460,
  },
];

export function createInitialCapsules(pack: VerticalPack = 'defi-treasury'): SpatialCapsule[] {
  const baseCapsules: SpatialCapsule[] = [
    {
      id: 'cap-perimeter',
      kind: 'sovereign-perimeter',
      title: 'Sovereign Perimeter (3D)',
      slotALabel: '3D Force Field',
      slotBLabel: 'Law 0 Matrix',
      activeSlot: 'A',
      zone: 1,
      x: 32,
      y: 16,
      width: 660,
      minimized: false,
    },
    {
      id: 'cap-allowance',
      kind: 'smart-allowance',
      title: 'Smart Allowance Gate',
      slotALabel: 'Guard & Test',
      slotBLabel: 'Agent Spend Proxy',
      activeSlot: 'A',
      zone: 1,
      x: 748,
      y: 16,
      width: 660,
      minimized: false,
    },
    {
      id: 'cap-safety-board',
      kind: 'safety-board',
      title: 'Safety Site Board',
      slotALabel: 'Public Safety',
      slotBLabel: '8-Vector Drill',
      activeSlot: 'A',
      zone: 1,
      x: 32,
      y: 412,
      width: 660,
      minimized: false,
    },
    {
      id: 'cap-base-live',
      kind: 'base-live-rail',
      title: 'Base L2 Live Rail',
      slotALabel: 'Live RPC Feed',
      slotBLabel: 'On-Chain Gate',
      activeSlot: 'A',
      zone: 2,
      x: 748,
      y: 412,
      width: 660,
      minimized: false,
    },
  ];

  if (pack === 'ai-worker-fleet') {
    baseCapsules[3] = {
      id: 'cap-locker',
      kind: 'lockerphycer',
      title: 'LockerPhycer & BYOK',
      slotALabel: 'Threat Radar',
      slotBLabel: '17-Phase FSM',
      activeSlot: 'A',
      zone: 2,
      x: 748,
      y: 412,
      width: 660,
      minimized: false,
    };
  } else if (pack === 'sre-overnight') {
    baseCapsules[3] = {
      id: 'cap-relay',
      kind: 'workforce-relay',
      title: '4–6h Relay & Article 14',
      slotALabel: 'Global Relay',
      slotBLabel: 'EU AI Act 14',
      activeSlot: 'A',
      zone: 2,
      x: 748,
      y: 412,
      width: 660,
      minimized: false,
    };
  } else if (pack === 'payment-rails') {
    baseCapsules[3] = {
      id: 'cap-cards',
      kind: 'spend-cards',
      title: 'ERC-7579 Spend Cards',
      slotALabel: 'Active Cards',
      slotBLabel: 'Event Ledger',
      activeSlot: 'A',
      zone: 2,
      x: 748,
      y: 412,
      width: 660,
      minimized: false,
    };
  }

  return baseCapsules;
}

/**
 * Pure authority check: Zone 1 (Admin-Pinned) capsules can NEVER be deleted or hidden.
 */
export function canRemoveCapsule(capsule: SpatialCapsule): boolean {
  return capsule.zone !== 1;
}

/**
 * Flips a single capsule's active view between Slot A and Slot B in place.
 */
export function flipCapsuleSlot(capsules: SpatialCapsule[], id: string): SpatialCapsule[] {
  return capsules.map((cap) =>
    cap.id === id ? { ...cap, activeSlot: cap.activeSlot === 'A' ? 'B' : 'A' } : cap
  );
}

function getEffectiveHeight(capsule: SpatialCapsule, heightsById?: Record<string, number>): number {
  if (capsule.minimized) return 48;
  const measured = heightsById?.[capsule.id];
  return measured && measured > 40 ? measured : 340;
}

/**
 * Clones an existing capsule reading from the same shared memory stream,
 * automatically initializing the clone to the opposite A/B slot and placing it
 * in a non-overlapping adjacent position so both views remain clickable side-by-side.
 */
export function cloneCapsule(
  capsules: SpatialCapsule[],
  sourceId: string,
  heightsById?: Record<string, number>
): SpatialCapsule[] {
  const source = capsules.find((c) => c.id === sourceId);
  if (!source) return capsules;

  const srcHeight = getEffectiveHeight(source, heightsById);
  const rightCandidateX = source.x + source.width + 32;
  const rightBlocked =
    rightCandidateX + source.width > 1420 ||
    capsules.some(
      (c) =>
        Math.abs(c.x - rightCandidateX) < 120 && Math.abs(c.y - source.y) < 140
    );

  const cloneX = rightBlocked ? source.x : rightCandidateX;
  const cloneY = rightBlocked ? source.y + srcHeight + 28 : source.y;

  const clone: SpatialCapsule = {
    ...source,
    id: `cap-clone-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
    title: `${source.title} (Mirror)`,
    activeSlot: source.activeSlot === 'A' ? 'B' : 'A',
    zone: 3, // Clones are always Zone 3 removable
    x: cloneX,
    y: cloneY,
    minimized: false,
    clonedFrom: source.id,
  };

  return [...capsules, clone];
}

/**
 * Computes edge-to-edge Euclidean distance between two capsules on the spatial stage.
 */
export function computeCapsuleEdgeDistance(
  a: SpatialCapsule,
  b: SpatialCapsule,
  heightsById?: Record<string, number>
): number {
  const aHeight = getEffectiveHeight(a, heightsById);
  const bHeight = getEffectiveHeight(b, heightsById);

  const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
  const dy = Math.max(0, a.y - (b.y + bHeight), b.y - (a.y + aHeight));
  return Math.hypot(dx, dy);
}

/**
 * Automatically snaps magnetic orthogonal bus connectors between capsules
 * whose bounding boxes fall within 195px (MAGNETIC_SNAP_DISTANCE_PX).
 */
export function computeMagneticBusLinks(
  capsules: SpatialCapsule[],
  manualLinks: OrthogonalBusLink[],
  heightsById?: Record<string, number>
): OrthogonalBusLink[] {
  const links: OrthogonalBusLink[] = [...manualLinks];
  const existingPairs = new Set(
    manualLinks.map((l) => [l.fromId, l.toId].sort().join('::'))
  );

  for (let i = 0; i < capsules.length; i++) {
    for (let j = i + 1; j < capsules.length; j++) {
      const a = capsules[i];
      const b = capsules[j];
      const pairKey = [a.id, b.id].sort().join('::');
      if (existingPairs.has(pairKey)) continue;

      const dist = computeCapsuleEdgeDistance(a, b, heightsById);
      if (dist <= MAGNETIC_SNAP_DISTANCE_PX) {
        existingPairs.add(pairKey);
        links.push({
          id: `mag-${pairKey}`,
          fromId: a.id,
          toId: b.id,
          autoMagnetic: true,
          label: 'SAB · 0-Copy',
        });
      }
    }
  }

  return links;
}

/**
 * Generates an SVG orthogonal (90-degree Manhattan elbow) path string between two capsules.
 */
export function buildOrthogonalPath(
  a: SpatialCapsule,
  b: SpatialCapsule,
  heightsById?: Record<string, number>
): {
  d: string;
  midX: number;
  midY: number;
} {
  const aHeight = getEffectiveHeight(a, heightsById);
  const bHeight = getEffectiveHeight(b, heightsById);

  const aCenterX = a.x + a.width / 2;
  const aCenterY = a.y + aHeight / 2;
  const bCenterX = b.x + b.width / 2;
  const bCenterY = b.y + bHeight / 2;

  const dx = bCenterX - aCenterX;
  const dy = bCenterY - aCenterY;

  let startX = aCenterX;
  let startY = aCenterY;
  let endX = bCenterX;
  let endY = bCenterY;

  if (Math.abs(dx) >= Math.abs(dy)) {
    // Horizontal connection
    startX = dx >= 0 ? a.x + a.width : a.x;
    endX = dx >= 0 ? b.x : b.x + b.width;
    const midX = Math.round((startX + endX) / 2);
    return {
      d: `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`,
      midX,
      midY: Math.round((startY + endY) / 2),
    };
  } else {
    // Vertical connection
    startY = dy >= 0 ? a.y + aHeight : a.y;
    endY = dy >= 0 ? b.y : b.y + bHeight;
    const midY = Math.round((startY + endY) / 2);
    return {
      d: `M ${startX} ${startY} L ${startX} ${midY} L ${endX} ${midY} L ${endX} ${endY}`,
      midX: Math.round((startX + endX) / 2),
      midY,
    };
  }
}

/**
 * Generates the dynamic 36x36 inline SVG 3D pencil cursor data URI pinned at hotspot (3, 32).
 */
export function buildPencilCursorCss(inkHex: PencilInkColor): string {
  const encodedHex = encodeURIComponent(inkHex);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='%23e2e8f0'/><stop offset='100%' stop-color='%23475569'/></linearGradient></defs><path d='M25 4 L32 11 L13 30 L5 32 L7 24 Z' fill='url(%23g)' stroke='%230f172a' stroke-width='1.5' stroke-linejoin='round'/><path d='M7 24 L13 30 L5 32 Z' fill='%23cbd5e1' stroke='%230f172a' stroke-width='1.2'/><path d='M5 32 L3 33 L7 28 Z' fill='${encodedHex}'/><circle cx='3.5' cy='32' r='2.4' fill='${encodedHex}' stroke='%230f172a' stroke-width='0.9'/></svg>`;
  return `url("data:image/svg+xml,${svg}") 3 32, crosshair`;
}

export function serializeBlueprint(bp: WorkspaceBlueprint): string {
  return JSON.stringify(bp, null, 2);
}

export function parseBlueprint(raw: string): WorkspaceBlueprint | null {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 'veklom-factory-1.0' && Array.isArray(parsed.capsules)) {
      return parsed as WorkspaceBlueprint;
    }
    return null;
  } catch {
    return null;
  }
}
