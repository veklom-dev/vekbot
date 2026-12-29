import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const DRY_RUN = process.argv.includes('--dry-run');
const NETWORK = process.argv.includes('--mainnet') ? 'base-mainnet' : 'base-sepolia';

const RPC_URL =
  process.env.BASE_RPC_URL ||
  (NETWORK === 'base-mainnet' ? 'https://mainnet.base.org' : 'https://sepolia.base.org');
const CHAIN_ID = NETWORK === 'base-mainnet' ? 8453 : 84532;
const VERIFIER_URL =
  NETWORK === 'base-mainnet'
    ? 'https://api.basescan.org/api'
    : 'https://api-sepolia.basescan.org/api';

const AGENT_ADDRESS = process.env.AGENT_ADDRESS || '';
const DAILY_LIMIT_USDC = process.env.DAILY_LIMIT_USDC || '150000000'; // $150.00 USDC (6 decimals)
const PER_TX_CAP_USDC = process.env.PER_TX_CAP_USDC || '50000000'; // $50.00 USDC (6 decimals)
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY || '';
const BASESCAN_API_KEY = process.env.BASESCAN_API_KEY || '';

const contractPath = path.resolve('contracts/VeklomAuthorityGate.sol');
if (!fs.existsSync(contractPath)) {
  console.error(`Contract not found at ${contractPath}`);
  process.exit(1);
}

console.log(`Re-compiling VeklomAuthorityGate.sol for ${NETWORK} (chainId=${CHAIN_ID})...`);
execSync('node scripts/compileContract.mjs', { stdio: 'inherit' });

const forgeArgs = [
  'forge create contracts/VeklomAuthorityGate.sol:VeklomAuthorityGate',
  `--rpc-url ${RPC_URL}`,
  '--private-key $DEPLOYER_PRIVATE_KEY',
  `--constructor-args ${AGENT_ADDRESS || '<AGENT_ADDRESS>'} ${DAILY_LIMIT_USDC} ${PER_TX_CAP_USDC}`,
  '--evm-version paris',
  '--optimizer-runs 200',
  '--broadcast',
  ...(BASESCAN_API_KEY || DRY_RUN
    ? ['--verify', `--verifier-url ${VERIFIER_URL}`, '--etherscan-api-key $BASESCAN_API_KEY']
    : []),
];

if (DRY_RUN) {
  console.log('\n[DRY RUN] Ready to deploy and verify with Foundry:');
  console.log(forgeArgs.join(' \\\n  '));
  console.log('\nRequired env vars: DEPLOYER_PRIVATE_KEY, AGENT_ADDRESS, BASESCAN_API_KEY (optional for deploy, required for --verify).');
  process.exit(0);
}

if (!DEPLOYER_PRIVATE_KEY || !AGENT_ADDRESS) {
  console.error('Missing required env vars: DEPLOYER_PRIVATE_KEY and AGENT_ADDRESS.');
  console.error('Run with --dry-run to preview the exact deploy + BaseScan verification command.');
  process.exit(1);
}

try {
  execSync('forge --version', { stdio: 'ignore' });
} catch {
  console.error('Foundry (`forge`) is not installed. Install from https://getfoundry.sh/ or deploy using the compiled artifact in src/core/veklomContractArtifact.ts.');
  process.exit(1);
}

const cmd = forgeArgs
  .join(' ')
  .replace('$DEPLOYER_PRIVATE_KEY', DEPLOYER_PRIVATE_KEY)
  .replace('$BASESCAN_API_KEY', BASESCAN_API_KEY);

execSync(cmd, { stdio: 'inherit' });
