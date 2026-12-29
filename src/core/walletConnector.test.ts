import test from 'node:test';
import assert from 'node:assert/strict';
import { VEKLOM_GATE_ARTIFACT } from './veklomContractArtifact';
import {
  decodeOnChainGateState,
  encodeCheckAndRecordSpend,
  encodeGetGateState,
  encodeSetEmergencyPause,
  encodeSimulateCheck,
  encodeVeklomDeployData,
} from './walletConnector';

test('compiled VeklomAuthorityGate artifact has valid EVM creation bytecode and ABI selectors', () => {
  assert.ok(VEKLOM_GATE_ARTIFACT.bytecode.startsWith('0x'));
  assert.ok(VEKLOM_GATE_ARTIFACT.bytecodeSizeBytes > 1500);
  assert.equal(VEKLOM_GATE_ARTIFACT.methodIdentifiers['checkAndRecordSpend(uint256,address,bytes32)'], 'b178760e');
  assert.equal(VEKLOM_GATE_ARTIFACT.methodIdentifiers['getGateState()'], '0a9ea635');
  assert.equal(VEKLOM_GATE_ARTIFACT.methodIdentifiers['simulateCheck(uint256)'], '346f1d8b');
});

test('constructor and method ABI encoders produce exact word-aligned EVM calldata', () => {
  const agent = '0x3304E22DDaa22bCdC5fCa2269b418046aE7b566A';
  const deployData = encodeVeklomDeployData({
    agentAddress: agent,
    dailyLimitUsd: 500,
    perTxCapUsd: 150,
  });
  // bytecode + 3 x 64 hex chars (192 chars)
  assert.equal(deployData.length, VEKLOM_GATE_ARTIFACT.bytecode.length + 192);
  assert.ok(deployData.startsWith(VEKLOM_GATE_ARTIFACT.bytecode));

  // Invalid limits (perTx > daily) must throw
  assert.throws(() =>
    encodeVeklomDeployData({ agentAddress: agent, dailyLimitUsd: 100, perTxCapUsd: 200 })
  );

  const spendCall = encodeCheckAndRecordSpend({
    amountUsd: 25,
    recipient: '0x4200000000000000000000000000000000000011',
    intentLabel: 'test-spend',
  });
  // 0x + 8 selector + 3 x 64 args = 202 chars
  assert.equal(spendCall.length, 202);
  assert.ok(spendCall.startsWith('0xb178760e'));

  assert.equal(encodeGetGateState(), '0x0a9ea635');
  assert.ok(encodeSimulateCheck(50).startsWith('0x346f1d8b'));
  assert.ok(encodeSetEmergencyPause(true).endsWith('1'));
});

test('decodeOnChainGateState cleanly decodes 8-word getGateState() tuple', () => {
  const wOwner = '0000000000000000000000001111111111111111111111111111111111111111';
  const wAgent = '0000000000000000000000002222222222222222222222222222222222222222';
  const wDaily = (500_000_000n).toString(16).padStart(64, '0');
  const wPerTx = (150_000_000n).toString(16).padStart(64, '0');
  const wSpent = (25_000_000n).toString(16).padStart(64, '0');
  const wPaused = (0n).toString(16).padStart(64, '0');
  const wCount = (3n).toString(16).padStart(64, '0');
  const wVol = (75_000_000n).toString(16).padStart(64, '0');

  const decoded = decodeOnChainGateState(
    `0x${wOwner}${wAgent}${wDaily}${wPerTx}${wSpent}${wPaused}${wCount}${wVol}`,
    '0x3333333333333333333333333333333333333333',
    'base-sepolia'
  );
  assert.ok(decoded);
  assert.equal(decoded.dailyLimitUsd, '500.00');
  assert.equal(decoded.perTxCapUsd, '150.00');
  assert.equal(decoded.dailySpentUsd, '25.00');
  assert.equal(decoded.emergencyPaused, false);
  assert.equal(decoded.totalAuthorizedCount, 3);
  assert.equal(decoded.totalAuthorizedVolumeUsd, '75.00');
});
