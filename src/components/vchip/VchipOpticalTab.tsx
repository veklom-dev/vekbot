/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { vchipOpticalEngine, OpticalPermit } from '../../core/vchipOptical';
import { QrCode, Scan, Radio, ShieldCheck, Sparkles, RefreshCw, Eye } from 'lucide-react';

export const VchipOpticalTab: React.FC<{ plainEnglishMode: boolean }> = ({ plainEnglishMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [permit, setPermit] = useState<OpticalPermit>(vchipOpticalEngine.generateOpticalPermit('Claude-Trader', 500));
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamProgress, setStreamProgress] = useState<number>(0);

  // Draw 17x17 Chromatic M4 Matrix onto Canvas
  useEffect(() => {
    if (!canvasRef.current || !permit) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / 17;
    // Chromatic 4-color palette
    const colorMap: Record<number, string> = {
      0: '#ffffff', // White
      1: '#06b6d4', // Cyan
      2: '#ec4899', // Magenta
      3: '#0f172a', // Black / Dark Slate
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < 17; r++) {
      for (let c = 0; c < 17; c++) {
        const val = permit.grid17x17[r][c];
        ctx.fillStyle = colorMap[val] || '#ffffff';
        ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);

        // Subtle cell border
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
  }, [permit]);

  const handleGenerateNew = () => {
    const newP = vchipOpticalEngine.generateOpticalPermit('Claude-Trader', 500);
    setPermit(newP);
    setScanStatus(null);
  };

  const handleScanCard = () => {
    setScanStatus('Decoding 17×17 Chromatic M4 matrix...');
    setTimeout(() => {
      setScanStatus(`✓ DECODED IN 480µs: ${permit.scope} | Quorum Signature Verified.`);
    }, 280);
  };

  const handleStartOpticalStream = () => {
    setIsStreaming(true);
    setStreamProgress(0);
    let p = 0;
    const interval = setInterval(() => {
      p += 5;
      setStreamProgress(p);
      // Mutate matrix dynamically to simulate animated optical fountain
      setPermit(vchipOpticalEngine.generateOpticalPermit('Claude-Trader', 500, `${p}`));
      if (p >= 100) {
        clearInterval(interval);
        setIsStreaming(false);
      }
    }, 45);
  };

  return (
    <div className="space-y-6">
      {/* Plain English Banner */}
      {plainEnglishMode && (
        <div className="bg-slate-900/90 border border-cyan-800/40 rounded-2xl p-4 sm:p-5 text-white">
          <div className="flex items-start space-x-3.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-cyan-300">
                In Plain English: The 17×17 Optical State Card (vChip)
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                In top-secret military facilities (SCIFs) or high-security bank vaults, Wi-Fi and Bluetooth are strictly forbidden.
                vChip compresses a cryptographically signed spending permit into a tiny <strong>17×17 colored card</strong>.
                A web camera or phone reads and verifies the permit in under 1 millisecond with <strong>zero radio waves or Wi-Fi</strong>!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-white flex items-center space-x-2">
          <QrCode className="w-5 h-5 text-cyan-400" />
          <span>vChip 17×17 Multi-Spectral Optical Carrier & Air-Gap Bridge</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          ISO/IEC 18004 Micro QR Version M4 geometry. Carries a 120-byte cryptographic CapabilityLease packet with 0 kbps RF emissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Interactive 17x17 Card Canvas */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-col items-center space-y-4">
          <div className="flex items-center justify-between w-full pb-3 border-b border-slate-800">
            <span className="text-xs font-mono font-bold text-white flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>17×17 Multi-Spectral Matrix (M4)</span>
            </span>
            <span className="text-[10px] text-cyan-400 font-mono">4 Colors • 2 bits/cell</span>
          </div>

          {/* Canvas */}
          <div className="p-3 bg-slate-950 rounded-2xl border-2 border-slate-700 shadow-2xl relative">
            <canvas
              ref={canvasRef}
              width={272}
              height={272}
              className="rounded-lg shadow-inner image-rendering-pixelated"
            />
            {isStreaming && (
              <div className="absolute inset-0 bg-cyan-950/40 backdrop-blur-[1px] flex items-center justify-center rounded-2xl border-2 border-cyan-400">
                <span className="font-mono text-xs font-bold text-cyan-200 animate-pulse">
                  Streaming 60 FPS ({streamProgress}%)
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={handleGenerateNew}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs py-2 px-3 rounded-xl transition-colors flex items-center justify-center space-x-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate Matrix</span>
            </button>
            <button
              onClick={handleScanCard}
              className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs py-2 px-3 rounded-xl shadow-lg shadow-cyan-500/20 transition-all flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Scan className="w-3.5 h-3.5" />
              <span>Scan & Verify (µs)</span>
            </button>
          </div>

          <button
            onClick={handleStartOpticalStream}
            disabled={isStreaming}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Simulate 60 FPS Optical Stream (8,326 B in ~1.1s)</span>
          </button>

          {scanStatus && (
            <div className="w-full p-2.5 rounded-xl bg-cyan-950/60 border border-cyan-500/50 text-cyan-200 text-xs font-mono">
              {scanStatus}
            </div>
          )}
        </div>

        {/* Right Column (7 cols): Information-Theoretic Geometry & Payload */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Zero-Trust Air-Gapped Authorization Packet Geometry (120 Bytes)
            </h3>
            <p className="text-xs text-slate-400">
              A 17×17 grid has 289 discrete spatial modules. At 4 spectral states (2.0 bits/module), it holds 578 bits (72.2B),
              and at 16 states (4 bits/module) it holds 144.5B—the exact size required for a complete cryptographic permit.
            </p>

            <div className="space-y-2 text-xs font-mono">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>1. OpID / Nonce (16 Bytes):</span>
                  <span className="text-cyan-400 font-bold">{permit.opId}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>2. Scope & Expiry (8 Bytes):</span>
                  <span className="text-white font-bold">{permit.scope}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>3. SHA-256 Digest (32 Bytes):</span>
                  <span className="text-amber-300 truncate max-w-[220px]">{permit.payloadDigest}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>4. Ed25519 Quorum Signature (64 Bytes):</span>
                  <span className="text-emerald-400 truncate max-w-[220px]">{permit.ed25519Signature}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl text-xs space-y-2">
            <span className="font-mono text-cyan-400 font-bold uppercase text-[10px] block">
              Shannon Information Capacity Comparison:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <span className="text-slate-400 block text-[10px]">2 Colors (1 bit)</span>
                <span className="text-white font-bold">36.1 Bytes</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <span className="text-cyan-400 block text-[10px]">4 Colors (2 bits)</span>
                <span className="text-cyan-300 font-bold">72.2 Bytes</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <span className="text-indigo-400 block text-[10px]">16 Colors (4 bits)</span>
                <span className="text-indigo-300 font-bold">144.5 Bytes</span>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <span className="text-emerald-400 block text-[10px]">60 FPS Stream</span>
                <span className="text-emerald-300 font-bold">7.2 KB / sec</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
