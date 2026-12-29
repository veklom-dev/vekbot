import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeAddressArray,
  decodeUint256,
  encodeErc20BalanceOf,
  encodeErc20Transfer,
  formatUnits,
  isValidEvmAddress,
  summarizePreflightVerdict,
  usdToUsdcRaw,
} from './baseChain';

test('isValidEvmAddress accepts valid 40-hex addresses and rejects malformed input', () => {
  assert.equal(isValidEvmAddress('0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'), true);
  assert.equal(isValidEvmAddress('0x1234'), false);
  assert.equal(isValidEvmAddress('not-an-address'), false);
  assert.equal(isValidEvmAddress('0xGGGG89fCD6eDb6E08f4c7C32D4f71b54bdA02913'), false);
});

test('encodeErc20BalanceOf and encodeErc20Transfer produce exact 32-byte padded EVM calldata', () => {
  const addr = '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF63C379904EB';
  const balData = encodeErc20BalanceOf(addr);
  assert.equal(balData.startsWith('0x70a08231'), true);
  assert.equal(balData.length, 2 + 8 + 64);
  assert.equal(balData.endsWith('bbbbbbbbbb9cc5e90e3b3af64bdaf63c379904eb'), true);

  const txData = encodeErc20Transfer(addr, usdToUsdcRaw(25));
  assert.equal(txData.startsWith('0xa9059cbb'), true);
  assert.equal(txData.length, 2 + 8 + 64 + 64);
  // 25 USDC = 25,000,000 raw = 0x17d7840
  assert.equal(txData.endsWith('017d7840'), true);
});

test('formatUnits formats ETH (18 decimals) and USDC (6 decimals) without float drift', () => {
  assert.equal(formatUnits(1_500_000_000_000_000_000n, 18, 4), '1.5');
  assert.equal(formatUnits(123_456_789_000n, 6, 2), '123,456.78');
  assert.equal(formatUnits(0n, 6, 2), '0.00');
  assert.equal(decodeUint256('0x17d7840'), 25_000_000n);
});

test('decodeAddressArray decodes ABI-encoded Gnosis Safe getOwners() output', () => {
  const owner1 = '1111111111111111111111111111111111111111';
  const owner2 = '2222222222222222222222222222222222222222';
  const encoded =
    '0x' +
    '0000000000000000000000000000000000000000000000000000000000000020' + // offset 32
    '0000000000000000000000000000000000000000000000000000000000000002' + // length 2
    `000000000000000000000000${owner1}` +
    `000000000000000000000000${owner2}`;
  const owners = decodeAddressArray(encoded);
  assert.deepEqual(owners, [`0x${owner1}`, `0x${owner2}`]);
});

test('summarizePreflightVerdict enforces Smart Allowance Gate before EVM dry-run', () => {
  const blocked = summarizePreflightVerdict({
    allowanceAllowed: false,
    allowanceReason: 'Exceeds $150 single-tx cap',
    evmExecuted: false,
    evmSuccess: false,
  });
  assert.equal(blocked.status, 'BLOCKED_BY_GATE');
  assert.match(blocked.verdict, /Smart Allowance Gate/);

  const reverted = summarizePreflightVerdict({
    allowanceAllowed: true,
    allowanceReason: 'OK',
    evmExecuted: true,
    evmSuccess: false,
    evmError: 'execution reverted: ERC20: transfer amount exceeds balance',
  });
  assert.equal(reverted.status, 'EVM_WOULD_REVERT');
  assert.match(reverted.verdict, /transfer amount exceeds balance/);

  const passed = summarizePreflightVerdict({
    allowanceAllowed: true,
    allowanceReason: 'OK',
    evmExecuted: true,
    evmSuccess: true,
  });
  assert.equal(passed.status, 'EVM_WOULD_PASS');
});
