import test from 'node:test';
import assert from 'node:assert/strict';
import { ZeroCopyTelemetryBus, lttbDownsample, TelemetryPoint } from './zeroCopyBus';

test('ZeroCopyTelemetryBus pushes samples monotonically with zero tearing', () => {
  const bus = new ZeroCopyTelemetryBus(4, 256);
  const seq1 = bus.pushSample(1600, 420, 95.1, 150);
  const seq2 = bus.pushSample(1650, 410, 95.4, 155);
  assert.equal(seq2, seq1 + 1);

  const stats = bus.getStats();
  assert.equal(stats.tearingEvents, 0);
  assert.equal(stats.channels, 4);
  assert.equal(stats.samplesPerChannel, 256);
});

test('ZeroCopyTelemetryBus 100k burst benchmark completes without tearing and updates sequence', () => {
  const bus = new ZeroCopyTelemetryBus(4, 512);
  const beforeSeq = bus.getStats().sequenceCounter;
  const bench = bus.runBurstBenchmark(25000);

  assert.equal(bench.updates, 25000);
  assert.equal(bench.tearingEvents, 0);
  assert.equal(bench.sequence, beforeSeq + 25000);
  assert.ok(bench.durationMs > 0);
  assert.ok(bench.opsPerSecond > 10000);
});

test('lttbDownsample preserves endpoints and sharp anomaly spikes', () => {
  const data: TelemetryPoint[] = [];
  for (let i = 0; i < 500; i++) {
    data.push({ x: i, y: i === 250 ? 9999 : 100 });
  }
  const sampled = lttbDownsample(data, 40);
  assert.equal(sampled.length, 40);
  assert.equal(sampled[0].x, 0);
  assert.equal(sampled[sampled.length - 1].x, 499);
  assert.ok(
    sampled.some((p) => p.y === 9999),
    'LTTB downsampling must retain sharp anomaly spikes'
  );
});
