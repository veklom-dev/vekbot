> **Smart-Contract Warning — TESTNET-ONLY & UNAUDITED:** The Solidity contracts in this repository (`contracts/VeklomAuthorityGate.sol`) are **TESTNET-ONLY & UNAUDITED**. Do not deploy or route real mainnet funds until an independent third-party security audit is completed.

<div align="center">

<img src="./assets/veklom-logo.svg" alt="VEKLOM" width="240">

# VEKBOT — 3D Autonomous Consequence Cockpit

### Atomic EVM spend gate and 3D operator cockpit for autonomous AI agents on Base L2

**A VEKLOM Technology Product**

[Website](https://veklom.com/) |
[Repository](https://github.com/veklom-dev/vekbot) |
[Manifest](./veklom.yaml)

</div>

---

# 01. Corporate & Product Identity

| Field | Value |
|---|---|
| Legal Entity | Veklom Inc. |
| Jurisdiction | Canada |
| Corporate Statute | Canada Business Corporations Act |
| Product | VEKBOT |
| Product ID | VKLM-VEKBOT-001 |
| Division | Governed Execution & Base L2 |
| Repository Type | Source |
| Product Version | 0.0.0 |
| Documentation Version | 1.0.0-draft (VGS-004) |
| Development Status | EXPERIMENTAL |
| Verification Status | PENDING |
| Ownership Status | PENDING |
| License | See [`LICENSE`](./LICENSE) (All Rights Reserved — Evaluation & Discovery Only; formal review pending) |
| Maintainer | veklom-dev |
| Last Reviewed | 2026-12-28 |

---

# 02. Executive Overview

## What is VEKBOT?
VEKBOT is a 3D autonomous consequence cockpit paired with an on-chain Solidity spend gate (`contracts/VeklomAuthorityGate.sol`) targeting Base Mainnet (`8453`) and Base Sepolia (`84532`). It enforces hard per-transaction caps, rolling 24-hour daily budgets, and an operator emergency pause switch directly at the EVM execution layer so unauthorized or oversized agent spends revert atomically.

## Who is it for?
- Developers building autonomous AI agents that interact with Base L2 wallets
- Security and enterprise evaluators testing fail-closed agent spend controls

## Who is it not for?
- Unattended production treasury custody prior to independent smart contract auditing and mainnet deployment

---

# 03. Capabilities & Maturity

| ID | Capability | Status | Evidence |
|---|---|---|---|
| VKLM-CAP-001 | `VeklomAuthorityGate.sol` spend gate (`solc 0.8.24`, 2,837 bytes) | IMPLEMENTED | `scripts/compileContract.mjs` (`sha256: 9d1ee14652108811...`) |
| VKLM-CAP-002 | Live Base L2 / Sepolia RPC reader & `eth_call` pre-flight | IMPLEMENTED | `src/core/baseChain.ts` / `src/core/baseChain.test.ts` |
| VKLM-CAP-003 | Base Sepolia / Mainnet live contract deployment | PLANNED | `scripts/deployBaseSepolia.mjs --dry-run` |

---

# 08. Installation & Downloads

```bash
npm install
npm run lint
npm run build
npx tsx --test server/vaultStore.test.ts src/core/baseChain.test.ts src/core/localVault.test.ts src/core/spatialStage.test.ts src/core/walletConnector.test.ts src/core/zeroCopyBus.test.ts
```

Default local port: **`4500`** (`PORT=4500`, clear of CapabilityOS `:3000–3099` / `:8000–8099`).

### Base Sepolia Deploy (Dry-Run)
```bash
node scripts/deployBaseSepolia.mjs --dry-run
```

---

# 14. Machine Discovery & Integration

- Product ID: `VKLM-VEKBOT-001`
- Machine-readable manifest: [veklom.yaml](./veklom.yaml)
- Canonical website: https://veklom.com

Discovery does not grant execution authority, access to private infrastructure, or commercial licensing rights.

---

# 19. Federal Incorporation Disclaimer

Veklom Inc. is identified as a Canadian corporation incorporated under the Canada Business Corporations Act. Federal incorporation does not constitute Government of Canada endorsement, regulatory certification, patent protection, trademark registration, automatic transfer of intellectual property, or a guarantee of commercial or technical performance.

---

# 20. Legal Notices

Copyright © 2026 Veklom Inc. All rights reserved. See [LICENSE](./LICENSE).

---

# 21. Corporate Footer

**VEKLOM** — *Where Cloud Meets Its Private Side.*
Canadian Technology · Governed Execution · Sovereign Infrastructure
https://veklom.com | Standard: **VGS-004** (1.0.0-draft) | Last Reviewed: 2026-12-28
