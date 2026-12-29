import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import solc from 'solc';

const contractPath = path.resolve('contracts/VeklomAuthorityGate.sol');
const source = fs.readFileSync(contractPath, 'utf8');

const input = {
  language: 'Solidity',
  sources: {
    'VeklomAuthorityGate.sol': {
      content: source,
    },
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
    evmVersion: 'paris',
    outputSelection: {
      '*': {
        '*': ['abi', 'evm.bytecode.object', 'evm.methodIdentifiers'],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

if (output.errors) {
  const fatal = output.errors.filter((e) => e.severity === 'error');
  if (fatal.length > 0) {
    console.error('Solidity compilation failed:', fatal.map((e) => e.formattedMessage).join('\n'));
    process.exit(1);
  }
}

const contract = output.contracts['VeklomAuthorityGate.sol']['VeklomAuthorityGate'];
const bytecode = `0x${contract.evm.bytecode.object}`;
const bytecodeSha256 = crypto.createHash('sha256').update(bytecode).digest('hex');
const compilerVersion = solc.version();

const tsOutput = `/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * AUTO-GENERATED from contracts/VeklomAuthorityGate.sol via real solc (${compilerVersion}).
 * Contains verified EVM creation bytecode, ABI, and 4-byte method selectors for Base Sepolia / Base Mainnet.
 */

export const VEKLOM_GATE_ARTIFACT = {
  contractName: 'VeklomAuthorityGate',
  compilerVersion: ${JSON.stringify(compilerVersion)},
  evmVersion: 'paris',
  optimizerRuns: 200,
  bytecode: ${JSON.stringify(bytecode)},
  bytecodeSizeBytes: ${(contract.evm.bytecode.object.length / 2)},
  bytecodeSha256: ${JSON.stringify(bytecodeSha256)},
  methodIdentifiers: ${JSON.stringify(contract.evm.methodIdentifiers, null, 2)},
  abi: ${JSON.stringify(contract.abi, null, 2)},
  sourceCode: ${JSON.stringify(source)},
} as const;
`;

fs.writeFileSync(path.resolve('src/core/veklomContractArtifact.ts'), tsOutput, 'utf8');
console.log(
  `Compiled VeklomAuthorityGate.sol (${compilerVersion}) -> ${contract.evm.bytecode.object.length / 2} bytes, sha256=${bytecodeSha256.slice(0, 16)}...`
);
console.log('Method selectors:', contract.evm.methodIdentifiers);
