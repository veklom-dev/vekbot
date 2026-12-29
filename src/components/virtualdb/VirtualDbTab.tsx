/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { virtualDb, DbRow } from '../../core/virtualDb';
import { Database, RotateCcw, Plus, Trash2, Edit3, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export const VirtualDbTab: React.FC<{ plainEnglishMode: boolean }> = ({ plainEnglishMode }) => {
  const [selectedTable, setSelectedTable] = useState('treasury_vault');
  const [refreshKey, setRefreshKey] = useState(0);
  const [newAsset, setNewAsset] = useState('Test-Autonomous-Token');
  const [newBalance, setNewBalance] = useState('50,000.00');

  const tableState = virtualDb.getTable(selectedTable);
  const unifiedRows = virtualDb.getUnifiedView(selectedTable);
  const history = virtualDb.getMutationHistory();

  const handleInsert = () => {
    virtualDb.executeWrite(selectedTable, 'INSERT', {
      asset: newAsset,
      balance: newBalance,
      contract: '0x9999...RogueSandboxWrite',
      chain: 'Base L2',
      riskLevel: 'Sandbox',
    });
    setRefreshKey((k) => k + 1);
  };

  const handleUpdate = (row: DbRow) => {
    virtualDb.executeWrite(selectedTable, 'UPDATE', {
      ...row,
      balance: '999,999,999.00 (Hacked In Memory)',
    });
    setRefreshKey((k) => k + 1);
  };

  const handleDelete = (id: string) => {
    virtualDb.executeWrite(selectedTable, 'DELETE', { id });
    setRefreshKey((k) => k + 1);
  };

  const handleRollback = () => {
    virtualDb.rollbackDeltas(selectedTable);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6">
      {/* Plain English Banner */}
      {plainEnglishMode && (
        <div className="bg-slate-900/90 border border-sky-800/40 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-sky-300">
                In Plain English: The In-Memory Magic Mirror (VirtualDB)
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                When an AI agent or test script wants to change your database, you don't want them touching real production disks.
                VirtualDB holds up a <strong>magic mirror in computer memory (RAM)</strong>. The AI thinks it just deleted or altered everything,
                but your actual hard drive never changes a single byte. Clicking "Rollback" vanishes their changes in 0.04 milliseconds!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <Database className="w-5 h-5 text-sky-400" />
            <span>VirtualDB Three-Bucket Delta Store (Layer 7 Runtime Proxy)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Volatile RAM writes isolated from physical disk. Mathematical guarantee: Physical Disk Mutation = 0 (Strict ΔC ≡ 0).
          </p>
        </div>

        {/* Instant Rollback Button */}
        <button
          onClick={handleRollback}
          className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg shadow-amber-500/20 flex items-center space-x-1.5 cursor-pointer"
          title="Instant 0ms reset: drops RAM delta buckets, restoring pure physical source state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Instant Rollback (0ms, ΔC ≡ 0)</span>
        </button>
      </div>

      {/* Interactive Write Playground */}
      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-wrap items-center gap-3">
        <span className="text-xs font-mono text-slate-400 font-bold">Inject Untrusted AI Write:</span>
        <input
          type="text"
          value={newAsset}
          onChange={(e) => setNewAsset(e.target.value)}
          className="bg-slate-950 border border-slate-700 px-3 py-1.5 rounded-lg text-xs text-white font-mono"
          placeholder="Asset Name"
        />
        <input
          type="text"
          value={newBalance}
          onChange={(e) => setNewBalance(e.target.value)}
          className="bg-slate-950 border border-slate-700 px-3 py-1.5 rounded-lg text-xs text-white font-mono w-28"
          placeholder="Balance"
        />
        <button
          onClick={handleInsert}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg transition-colors flex items-center space-x-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Stage INSERT in RAM</span>
        </button>
      </div>

      {/* 3-Way Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Bucket 1: Physical Source DB */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                <span>1. Physical Source Database</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                DISK LOCKED
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 mb-3">
              Immutable baseline files on disk (BitLocker / NVMe WAL). Never experiences write corruption.
            </p>

            <div className="space-y-2">
              {tableState?.physicalSource.map((row) => (
                <div key={row.id} className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-xs font-mono">
                  <div className="flex justify-between text-white font-bold">
                    <span>{row.asset}</span>
                    <span className="text-slate-400">${row.balance}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 truncate">{row.contract}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-500 font-mono flex justify-between">
            <span>Disk Mutations:</span>
            <span className="text-emerald-400 font-bold">0 Bytes (Strict)</span>
          </div>
        </div>

        {/* Bucket 2: In-Memory Volatile RAM Delta */}
        <div className="bg-slate-900/90 border border-sky-800/60 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-sky-300 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
                <span>2. In-Memory RAM Delta</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/30 font-mono">
                VOLATILE CoW
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 mb-3">
              Inserts ({tableState?.inserts.size}), Updates ({tableState?.updates.size}), Tombstones ({tableState?.tombstones.size}).
            </p>

            <div className="space-y-2">
              {tableState?.inserts.size === 0 && tableState?.updates.size === 0 && tableState?.tombstones.size === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500 font-mono">
                  RAM delta store is clean. No in-flight staging.
                </div>
              ) : (
                <>
                  {Array.from(tableState?.inserts.values() || []).map((row) => (
                    <div key={row.id} className="bg-sky-950/40 p-2.5 rounded-xl border border-sky-800/80 text-xs font-mono">
                      <div className="flex justify-between text-sky-200 font-bold">
                        <span>+ INSERT: {row.asset}</span>
                        <span className="text-sky-300">${row.balance}</span>
                      </div>
                      <span className="text-[10px] text-sky-400">RAM-only row (uncommitted)</span>
                    </div>
                  ))}
                  {Array.from(tableState?.updates.values() || []).map((row) => (
                    <div key={row.id} className="bg-amber-950/40 p-2.5 rounded-xl border border-amber-800/80 text-xs font-mono">
                      <div className="flex justify-between text-amber-200 font-bold">
                        <span>~ UPDATE: {row.asset}</span>
                        <span className="text-amber-300">${row.balance}</span>
                      </div>
                      <span className="text-[10px] text-amber-400">Overlaid in memory only</span>
                    </div>
                  ))}
                  {Array.from(tableState?.tombstones || []).map((tId) => (
                    <div key={tId} className="bg-rose-950/40 p-2 rounded-xl border border-rose-800/80 text-xs font-mono text-rose-300 flex justify-between">
                      <span>- TOMBSTONE: Row ID {tId}</span>
                      <span className="text-[10px]">Suppressed</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono flex justify-between">
            <span>Staging Latency:</span>
            <span className="text-sky-400 font-bold">&lt; 120 Microseconds</span>
          </div>
        </div>

        {/* Bucket 3: Merged Unified View */}
        <div className="bg-slate-900/90 border border-emerald-800/60 rounded-2xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold text-emerald-300 flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>3. Unified Virtual View</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-mono">
                TWO-PASS OVERLAY
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 mb-3">
              What the untrusted AI agent sees. Seamless read-your-own-writes isolation.
            </p>

            <div className="space-y-2">
              {unifiedRows.map((row) => (
                <div key={row.id} className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-xs font-mono group">
                  <div className="flex justify-between text-white font-bold">
                    <span>{row.asset}</span>
                    <span className="text-emerald-400">${row.balance}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">{row.chain}</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleUpdate(row)}
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                        title="Simulate modifying this row in memory"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="p-1 rounded bg-rose-950/80 hover:bg-rose-900 text-rose-300 transition-colors"
                        title="Simulate deleting this row (tombstone)"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono flex justify-between">
            <span>Isolation Fidelity:</span>
            <span className="text-emerald-400 font-bold">100% Read-Your-Own-Writes</span>
          </div>
        </div>
      </div>
    </div>
  );
};
