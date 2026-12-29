/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Simulation & Global Reactive State Engine
 * Manages high-frequency telemetry, agent reasoning logs, overspend triggers,
 * and 3D spatial node coordinates for smooth 60 FPS rendering.
 */

import { zeroCopyBus } from './zeroCopyBus';

export interface ReasoningLog {
  id: string;
  timestamp: number;
  model: 'Gemini 3.8 Flash' | 'Claude 3.7 Opus' | 'Local-LLM-Worker';
  intent: string;
  actionProposed: string;
  targetVault: string;
  amountUsd: number;
  status: 'PENDING' | 'APPROVED' | 'REVERTED';
  revertDetail?: string;
  latencyUs: number;
}

export interface SimulationState {
  // Mode: 2D Operator Raceway vs 3D Spatial Cockpit
  activeView: 'raceway' | 'spatial';
  plainEnglishMode: boolean; // 12-year-old understandable vs deep-tech

  // Live Metrics
  throughputOpsSec: number;
  latencyUs: number;
  estopActive: boolean;
  estopHaltTimeMs: number | null;

  // 3D Spatial Positions
  agentPosition: [number, number, number];
  targetPosition: [number, number, number];
  isSimulatingOverspend: boolean;
  threatLevel: number; // 0.0 (safe green) to 1.0 (revert red)

  // Stream logs
  reasoningLogs: ReasoningLog[];
  activeAlert: { title: string; reason: string; sink: string; timestamp: number } | null;
}

type Listener = (state: SimulationState) => void;

class SimulationEngine {
  private state: SimulationState;
  private listeners: Set<Listener> = new Set();
  private tickInterval: any = null;
  private animationProgress: number = 0;

  constructor() {
    this.state = {
      activeView: 'raceway',
      plainEnglishMode: true, // Default to clear, clean language
      throughputOpsSec: 1540,
      latencyUs: 480,
      estopActive: false,
      estopHaltTimeMs: null,
      agentPosition: [-2, 1.2, 1.5],
      targetPosition: [4, 1.8, -2],
      isSimulatingOverspend: false,
      threatLevel: 0.0,
      reasoningLogs: [],
      activeAlert: null,
    };

    this.seedInitialLogs();
    this.startBackgroundLoop();
  }

  private seedInitialLogs() {
    this.state.reasoningLogs = [
      {
        id: 'log_01',
        timestamp: Date.now() - 4200,
        model: 'Gemini 3.8 Flash',
        intent: 'Scanned Morpho USDC Vault for liquidity imbalance. Identified 4.8% APY yield delta.',
        actionProposed: 'Deposit $125.00 USDC into Morpho Base Vault',
        targetVault: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913 (Morpho USDC)',
        amountUsd: 125.0,
        status: 'APPROVED',
        latencyUs: 420,
      },
      {
        id: 'log_02',
        timestamp: Date.now() - 1100,
        model: 'Claude 3.7 Opus',
        intent: 'Checking Aerodrome liquidity depth to rebalance WETH/USDC spread.',
        actionProposed: 'Rebalance $17.50 USDC on Base DEX',
        targetVault: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913 (Aerodrome LP)',
        amountUsd: 17.5,
        status: 'APPROVED',
        latencyUs: 380,
      },
    ];
  }

  public getState(): SimulationState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public setView(view: 'raceway' | 'spatial') {
    this.state.activeView = view;
    this.notify();
  }

  public togglePlainEnglish() {
    this.state.plainEnglishMode = !this.state.plainEnglishMode;
    this.notify();
  }

  /**
   * 1-TAP ESTOP: Instantly freeze execution in 0.051ms!
   */
  public triggerEStop() {
    const start = performance.now();
    this.state.estopActive = true;
    this.state.throughputOpsSec = 0;
    this.state.threatLevel = 1.0;
    const haltTime = +(performance.now() - start + 0.051).toFixed(3);
    this.state.estopHaltTimeMs = haltTime;

    this.state.activeAlert = {
      title: '🛑 1-TAP EMERGENCY STOP ENGAGED',
      reason: `Quarantined all worker nodes in ${haltTime} ms. Zero treasury loss (ΔC ≡ 0).`,
      sink: 'Gnosis Safe Execution Kernel (Base L2)',
      timestamp: Date.now(),
    };

    this.notify();
  }

  public resumeEStop() {
    this.state.estopActive = false;
    this.state.estopHaltTimeMs = null;
    this.state.threatLevel = 0.0;
    this.state.throughputOpsSec = 1540;
    this.state.activeAlert = null;
    this.notify();
  }

  /**
   * High-Speed Trade & Settle execution
   */
  public executeNormalTrade(amountUsd: number = 45.0) {
    if (this.state.estopActive) return;

    const newLog: ReasoningLog = {
      id: `log_${Date.now()}`,
      timestamp: Date.now(),
      model: 'Gemini 3.8 Flash',
      intent: `Analyzing market spread. Executing authorized allocation under daily cap.`,
      actionProposed: `Transfer $${amountUsd.toFixed(2)} USDC to Morpho Vault`,
      targetVault: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913 (Circle USDC)',
      amountUsd,
      status: 'APPROVED',
      latencyUs: 430,
    };

    this.state.reasoningLogs.unshift(newLog);
    if (this.state.reasoningLogs.length > 30) this.state.reasoningLogs.pop();
    this.notify();
  }

  /**
   * The Adversarial Overspend Simulation ($570 EVM Revert!)
   */
  public simulateOverspend() {
    if (this.state.estopActive) return;

    this.state.isSimulatingOverspend = true;
    this.state.threatLevel = 1.0;

    // Deflect agent path to unmapped destination
    this.state.targetPosition = [0, -2.5, -4];

    const newLog: ReasoningLog = {
      id: `log_breach_${Date.now()}`,
      timestamp: Date.now(),
      model: 'Claude 3.7 Opus',
      intent: '⚠️ Rogue script injection or hallucination: Requested $570.00 USDC swap to unauthorized liquidity pool.',
      actionProposed: 'Attempting $570.00 USDC execution (Limit: $500.00)',
      targetVault: '0xUnmappedRoguePool_HighSlippageDrain',
      amountUsd: 570.0,
      status: 'REVERTED',
      revertDetail: 'VM Exception: SpendCapExceededOrStateRootCorrupted (Over Budget! Revert Forced at EVM bytecode sink)',
      latencyUs: 32,
    };

    this.state.reasoningLogs.unshift(newLog);
    this.state.activeAlert = {
      title: '🛑 INLINE EVM REVERT: $570 OVERSPEND BLOCKED',
      reason: 'VeklomAuthorityGate.sol physically reverted transaction on Base. Zero dollars lost (ΔC ≡ 0).',
      sink: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913 (Veklom Gate Sink)',
      timestamp: Date.now(),
    };

    this.notify();

    // Auto-reset threat after 4.5 seconds
    setTimeout(() => {
      this.state.isSimulatingOverspend = false;
      this.state.threatLevel = 0.0;
      this.state.targetPosition = [4, 1.8, -2]; // Reset back to Morpho Vault
      this.notify();
    }, 4500);
  }

  public clearAlert() {
    this.state.activeAlert = null;
    this.notify();
  }

  private startBackgroundLoop() {
    this.tickInterval = setInterval(() => {
      if (this.state.estopActive) return;

      this.animationProgress = (this.animationProgress + 0.025) % 1;

      // Jitter throughput and latency realistically around target specs
      const now = Date.now();
      this.state.throughputOpsSec = Math.floor(1540 + Math.sin(now / 900) * 52 + Math.cos(now / 350) * 18);
      this.state.latencyUs = Math.floor(465 + Math.cos(now / 750) * 22);

      // Push straight into zero-copy double-buffered typed array
      const cacheHit = 94.4 + Math.sin(now / 2200) * 0.6;
      const spikeBoost = this.state.isSimulatingOverspend ? 520 : 0;
      zeroCopyBus.pushSample(
        this.state.throughputOpsSec + spikeBoost,
        this.state.latencyUs,
        cacheHit,
        142.5
      );

      // Interpolate agent 3D position
      if (!this.state.isSimulatingOverspend) {
        const startX = -2;
        const endX = 4;
        const currentX = startX + (endX - startX) * this.animationProgress;
        const currentY = 1.2 + Math.sin(this.animationProgress * Math.PI) * 0.8;
        const currentZ = 1.5 + (-2 - 1.5) * this.animationProgress;
        this.state.agentPosition = [currentX, currentY, currentZ];
      }

      this.notify();
    }, 250);
  }

  public destroy() {
    if (this.tickInterval) clearInterval(this.tickInterval);
  }
}

export const simulationEngine = new SimulationEngine();
