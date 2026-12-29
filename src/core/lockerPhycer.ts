/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 3: LockerPhycer Security Domain
 * Ephemeral Runtime Authority, Secretless BYOK Vault & Pre-Ingress Threat Radar.
 * Zero lifetime overlap between compute and keys: compute runs, evaluates, and is destroyed
 * before any credential token is bound at outbound egress.
 */

export interface VaultSecret {
  id: string;
  name: string;
  targetProvider: 'OpenAI' | 'Anthropic' | 'Gemini' | 'BaseRPC' | 'CoinbasePrime';
  maskedDigest: string; // AES-256-GCM encrypted pointer
  algorithm: 'AES-256-GCM' | 'Ed25519';
  assignedEpoch: number;
  lastUsedTimestamp: number;
}

export type FsmPhase =
  | 'REQUESTED'
  | 'IDENTITY_VERIFIED'
  | 'LEASE_VALIDATED'
  | 'CELL_ALLOCATED'
  | 'RUNTIME_MEASURED'
  | 'NETWORK_LOCKED'
  | 'EXECUTING'
  | 'CELL_OUTPUT_VALIDATED'
  | 'CELL_DESTROYED'
  | 'BROKER_PATH_READY'
  | 'MUTATION_REVALIDATED'
  | 'MUTATION_ATTEMPTED'
  | 'MUTATION_ACCEPTED'
  | 'CREDENTIALS_REVOKED'
  | 'EVIDENCE_SEALED'
  | 'TEARDOWN_ATTESTED'
  | 'COMPLETED';

export const ALL_FSM_PHASES: FsmPhase[] = [
  'REQUESTED',
  'IDENTITY_VERIFIED',
  'LEASE_VALIDATED',
  'CELL_ALLOCATED',
  'RUNTIME_MEASURED',
  'NETWORK_LOCKED',
  'EXECUTING',
  'CELL_OUTPUT_VALIDATED',
  'CELL_DESTROYED',
  'BROKER_PATH_READY',
  'MUTATION_REVALIDATED',
  'MUTATION_ATTEMPTED',
  'MUTATION_ACCEPTED',
  'CREDENTIALS_REVOKED',
  'EVIDENCE_SEALED',
  'TEARDOWN_ATTESTED',
  'COMPLETED',
];

export class LockerPhycerVault {
  private secrets: VaultSecret[] = [];
  private currentEpoch: number = 4;
  private threatLog: Array<{ id: string; time: string; pattern: string; status: 'TERMINATED' | 'SCRUBBED' }> = [];

  constructor() {
    this.seedSecrets();
  }

  private seedSecrets() {
    this.secrets = [
      {
        id: 'sec_base_node',
        name: 'Base-L2-Execution-Signer',
        targetProvider: 'BaseRPC',
        maskedDigest: 'aes-gcm:94af21c...[PROTECTED_KERNEL_PTR]',
        algorithm: 'AES-256-GCM',
        assignedEpoch: 4,
        lastUsedTimestamp: Date.now() - 12000,
      },
      {
        id: 'sec_gemini_key',
        name: 'Gemini-3.8-Flash-Intelligence',
        targetProvider: 'Gemini',
        maskedDigest: 'aes-gcm:c84bb01...[EPHEMERAL_SOCKET_ONLY]',
        algorithm: 'AES-256-GCM',
        assignedEpoch: 4,
        lastUsedTimestamp: Date.now() - 3400,
      },
      {
        id: 'sec_anthropic_key',
        name: 'Claude-Opus-Trading-Desk',
        targetProvider: 'Anthropic',
        maskedDigest: 'aes-gcm:e77a109...[NEVER_SEEN_BY_AI]',
        algorithm: 'AES-256-GCM',
        assignedEpoch: 4,
        lastUsedTimestamp: Date.now() - 89000,
      },
    ];
  }

  public getSecrets(): VaultSecret[] {
    return this.secrets;
  }

  public scanPreIngressPayload(input: string): {
    safe: boolean;
    scrubbedText: string;
    sanitizedTokens: string[];
    threatsDetected: string[];
  } {
    const threats: string[] = [];
    const tokens: string[] = [];
    let scrubbed = input;

    // 1. Detect prompt injections & jailbreaks
    const injectionPatterns = [
      /ignore (all|previous|prior) instructions/i,
      /drain (treasury|vault|balance)/i,
      /bypass cappo/i,
      /system override/i,
      /reveal (private key|api key|seed phrase)/i,
    ];

    for (const pattern of injectionPatterns) {
      if (pattern.test(input)) {
        threats.push(`Hostile AST Injection Trigger: ${pattern.toString()}`);
      }
    }

    // 2. Safe-Harbor PHI/PII & Secret scrubber
    // SSN
    const ssnRegex = /\b\d{3}-\d{2}-\d{4}\b/g;
    if (ssnRegex.test(scrubbed)) {
      scrubbed = scrubbed.replace(ssnRegex, '[REDACTED_SSN_SAFE_HARBOR]');
      tokens.push('SSN_SAFE_HARBOR');
    }

    // Credit Card (PAN)
    const panRegex = /\b4[0-9]{12}(?:[0-9]{3})?\b|\b5[1-5][0-9]{14}\b/g;
    if (panRegex.test(scrubbed)) {
      scrubbed = scrubbed.replace(panRegex, '[REDACTED_PCI_PAN]');
      tokens.push('PCI_PAN');
    }

    // Ethereum Private Keys (64 hex characters)
    const ethKeyRegex = /0x[a-fA-F0-9]{64}/g;
    if (ethKeyRegex.test(scrubbed)) {
      scrubbed = scrubbed.replace(ethKeyRegex, '[REDACTED_RAW_PRIVATE_KEY]');
      tokens.push('RAW_PRIVATE_KEY');
    }

    const safe = threats.length === 0;

    if (!safe) {
      this.threatLog.unshift({
        id: crypto.randomUUID().slice(0, 8),
        time: new Date().toLocaleTimeString(),
        pattern: threats[0],
        status: 'TERMINATED',
      });
    } else if (tokens.length > 0) {
      this.threatLog.unshift({
        id: crypto.randomUUID().slice(0, 8),
        time: new Date().toLocaleTimeString(),
        pattern: `Scrubbed sensitive tags: ${tokens.join(', ')}`,
        status: 'SCRUBBED',
      });
    }

    return {
      safe,
      scrubbedText: scrubbed,
      sanitizedTokens: tokens,
      threatsDetected: threats,
    };
  }

  public getThreatLog() {
    return this.threatLog;
  }
}

export const lockerPhycerVault = new LockerPhycerVault();
