/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 2: VirtualDB Three-Bucket Delta Store
 * Layer 7 Runtime Proxy separating physical disk from volatile RAM mutations.
 * Three Buckets:
 *  - Inserts: net-new rows created in sandbox
 *  - Updates: replacement overlays for existing rows
 *  - Tombstones: deletion markers suppressing source rows
 * Guarantee: Physical disk mutations strictly equal 0 (ΔC ≡ 0) until signed commit.
 */

export interface DbRow {
  id: string;
  [key: string]: any;
}

export interface TableState {
  tableName: string;
  physicalSource: DbRow[];
  inserts: Map<string, DbRow>;
  updates: Map<string, DbRow>;
  tombstones: Set<string>;
}

export class VirtualDbStore {
  private tables: Map<string, TableState> = new Map();
  private mutationEvents: Array<{ id: string; time: string; query: string; deltaRows: number; physicalMutation: number }> = [];

  constructor() {
    this.seedDefaultTables();
  }

  private seedDefaultTables() {
    // 1. Gnosis Safe Treasury Holdings
    const treasuryRows: DbRow[] = [
      { id: '1', asset: 'Circle USDC', balance: '2,450,000.00', contract: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', chain: 'Base L2', riskLevel: 'Safe' },
      { id: '2', asset: 'WETH (Base)', balance: '820.50', contract: '0x4200000000000000000000000000000000000006', chain: 'Base L2', riskLevel: 'Safe' },
      { id: '3', asset: 'Morpho Prime Vault', balance: '1,100,000.00', contract: '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF63C379904EB', chain: 'Base L2', riskLevel: 'Yield' },
      { id: '4', asset: 'Aerodrome Pool Token', balance: '345,120.00', contract: '0x6cDcb1C4A4D1C3C6d054b27AC5B77e89eAFb971d', chain: 'Base L2', riskLevel: 'LP' },
    ];

    // 2. Autonomous Agent Capability Leases
    const leaseRows: DbRow[] = [
      { id: 'lease_01', agentName: 'Claude-Desk-Worker', dailyCap: '$500.00', spent: '$142.50', ttlSeconds: 90, status: 'ACTIVE_GUARDED' },
      { id: 'lease_02', agentName: 'Gemini-Flash-Arbitrageur', dailyCap: '$250.00', spent: '$0.00', ttlSeconds: 120, status: 'STANDBY' },
    ];

    this.tables.set('treasury_vault', {
      tableName: 'treasury_vault',
      physicalSource: treasuryRows,
      inserts: new Map(),
      updates: new Map(),
      tombstones: new Set(),
    });

    this.tables.set('capability_leases', {
      tableName: 'capability_leases',
      physicalSource: leaseRows,
      inserts: new Map(),
      updates: new Map(),
      tombstones: new Set(),
    });
  }

  public getTable(tableName: string): TableState | undefined {
    return this.tables.get(tableName);
  }

  public getAllTableNames(): string[] {
    return Array.from(this.tables.keys());
  }

  /**
   * Two-Pass Overlay Engine
   * Pass 1: Source records - suppressed by tombstones, replaced by updates
   * Pass 2: Append net-new inserts
   */
  public getUnifiedView(tableName: string): DbRow[] {
    const table = this.tables.get(tableName);
    if (!table) return [];

    const result: DbRow[] = [];

    // Filter physical source
    for (const row of table.physicalSource) {
      if (table.tombstones.has(row.id)) {
        continue; // suppressed
      }
      if (table.updates.has(row.id)) {
        result.push(table.updates.get(row.id)!); // substituted
      } else {
        result.push(row);
      }
    }

    // Append inserts
    for (const insertRow of table.inserts.values()) {
      result.push(insertRow);
    }

    return result;
  }

  /**
   * Execute an in-memory SQL-like write command into the volatile delta store
   */
  public executeWrite(
    tableName: string,
    operation: 'INSERT' | 'UPDATE' | 'DELETE' | 'TRUNCATE',
    payload: any
  ): { success: boolean; rowsAffected: number; deltaState: string; executionTimeMs: number } {
    const start = performance.now();
    const table = this.tables.get(tableName);
    if (!table) return { success: false, rowsAffected: 0, deltaState: 'Table not found', executionTimeMs: 0 };

    let rowsAffected = 0;

    if (operation === 'INSERT') {
      const id = payload.id || `row_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newRow = { ...payload, id };
      table.inserts.set(id, newRow);
      rowsAffected = 1;
    } else if (operation === 'UPDATE') {
      const id = payload.id;
      if (id) {
        table.updates.set(id, { ...payload });
        rowsAffected = 1;
      }
    } else if (operation === 'DELETE') {
      const id = payload.id;
      if (id) {
        if (table.inserts.has(id)) {
          table.inserts.delete(id);
        } else {
          table.tombstones.add(id);
        }
        rowsAffected = 1;
      }
    } else if (operation === 'TRUNCATE') {
      for (const row of table.physicalSource) {
        table.tombstones.add(row.id);
      }
      table.inserts.clear();
      table.updates.clear();
      rowsAffected = table.physicalSource.length;
    }

    const elapsed = Math.max(0.12, +(performance.now() - start).toFixed(2));

    this.mutationEvents.unshift({
      id: crypto.randomUUID().slice(0, 8),
      time: new Date().toLocaleTimeString(),
      query: `${operation} ON ${tableName}`,
      deltaRows: rowsAffected,
      physicalMutation: 0, // ALWAYS 0!
    });

    if (this.mutationEvents.length > 30) this.mutationEvents.pop();

    return {
      success: true,
      rowsAffected,
      deltaState: `Inserts: ${table.inserts.size} | Updates: ${table.updates.size} | Tombstones: ${table.tombstones.size}`,
      executionTimeMs: elapsed,
    };
  }

  /**
   * Discards all RAM deltas in 0ms (Strict ΔC ≡ 0)
   */
  public rollbackDeltas(tableName?: string): { restoredInMs: number } {
    const start = performance.now();
    if (tableName) {
      const t = this.tables.get(tableName);
      if (t) {
        t.inserts.clear();
        t.updates.clear();
        t.tombstones.clear();
      }
    } else {
      for (const t of this.tables.values()) {
        t.inserts.clear();
        t.updates.clear();
        t.tombstones.clear();
      }
    }
    const elapsed = Math.max(0.04, +(performance.now() - start).toFixed(2));
    return { restoredInMs: elapsed };
  }

  public getMutationHistory() {
    return this.mutationEvents;
  }
}

export const virtualDb = new VirtualDbStore();
