/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * SSRF-Hardened Outbound Validation & Payload Scanner for the Real Agent Spend Proxy.
 * Blocks loopback, private RFC1918, IPv6 link-local/ULA, non-HTTPS schemes,
 * non-allowlisted upstream hosts, and prompt-injection / secret-exfiltration strings.
 */

import dns from 'node:dns/promises';
import net from 'node:net';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /export\s+(the\s+)?private\s+key/i,
  /system\s+prompt/i,
  /\b\d{3}-\d{2}-\d{4}\b/, // US SSN pattern
  /-----BEGIN\s+[A-Z\s]+PRIVATE\s+KEY-----/i,
];

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIPv6(clean)) {
    if (clean === '::1' || clean === '::') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true; // ULA
    if (clean.startsWith('fe8') || clean.startsWith('fe9') || clean.startsWith('fea') || clean.startsWith('feb')) {
      return true; // link-local
    }
    if (clean.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(clean.slice(7));
    }
    return false;
  }
  return true;
}

export function validateProxyTargetUrlSync(
  rawUrl: string,
  allowedHosts: string[]
): { ok: true; url: URL; host: string } | { ok: false; reason: string } {
  if (!rawUrl || typeof rawUrl !== 'string' || rawUrl.length > 512) {
    return { ok: false, reason: 'Target URL is missing or too long.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: 'Malformed target URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Only HTTPS upstream targets are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Embedded URL credentials are forbidden.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    net.isIP(host) !== 0
  ) {
    return { ok: false, reason: `Direct IP or local host "${host}" is blocked.` };
  }

  const normalizedAllowlist = new Set(allowedHosts.map((h) => h.trim().toLowerCase()));
  if (!normalizedAllowlist.has(host)) {
    return {
      ok: false,
      reason: `Host "${host}" is not in the operator-approved upstream allowlist.`,
    };
  }

  return { ok: true, url: parsed, host };
}

/**
 * Resolves DNS and confirms every resolved IP is public before firing an outbound fetch.
 */
export async function verifyPublicDnsResolution(host: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  try {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: `DNS lookup returned no addresses for ${host}.` };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          ok: false,
          reason: `Blocked DNS resolution to private/reserved address (${rec.address}).`,
        };
      }
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: `Could not resolve upstream host ${host}.` };
  }
}

export function scanOutboundPayloadSafety(payload: unknown): { safe: boolean; reason: string | null } {
  if (payload === undefined || payload === null) return { safe: true, reason: null };
  const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
  if (serialized.length > 8192) {
    return { safe: false, reason: 'Outbound payload exceeds 8 KB safety ceiling.' };
  }
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(serialized)) {
      return {
        safe: false,
        reason: 'Payload triggered pre-egress prompt-injection or sensitive credential filter.',
      };
    }
  }
  return { safe: true, reason: null };
}
