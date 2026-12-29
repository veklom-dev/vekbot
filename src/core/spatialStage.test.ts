import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCapsules,
  canRemoveCapsule,
  flipCapsuleSlot,
  cloneCapsule,
  computeCapsuleEdgeDistance,
  computeMagneticBusLinks,
  buildOrthogonalPath,
  serializeBlueprint,
  parseBlueprint,
  MAGNETIC_SNAP_DISTANCE_PX,
} from './spatialStage';

test('Zone 1 Admin-Pinned capsules cannot be removed while Zone 2/3 can', () => {
  const capsules = createInitialCapsules('defi-treasury');
  const zone1 = capsules.find((c) => c.zone === 1);
  const zone2 = capsules.find((c) => c.zone === 2);

  assert.ok(zone1, 'Should have Zone 1 capsule');
  assert.ok(zone2, 'Should have Zone 2 capsule');
  assert.equal(canRemoveCapsule(zone1!), false);
  assert.equal(canRemoveCapsule(zone2!), true);
});

test('flipCapsuleSlot toggles activeSlot in place without altering other capsules', () => {
  const initial = createInitialCapsules('defi-treasury');
  const target = initial[0];
  assert.equal(target.activeSlot, 'A');

  const flipped = flipCapsuleSlot(initial, target.id);
  assert.equal(flipped[0].activeSlot, 'B');
  assert.equal(flipped[1].activeSlot, 'A');
});

test('cloneCapsule spawns a linked Zone 3 mirror defaulting to the opposite A/B slot', () => {
  const initial = createInitialCapsules('defi-treasury');
  const source = initial[0];
  const next = cloneCapsule(initial, source.id);

  assert.equal(next.length, initial.length + 1);
  const clone = next[next.length - 1];
  assert.equal(clone.clonedFrom, source.id);
  assert.equal(clone.activeSlot, source.activeSlot === 'A' ? 'B' : 'A');
  assert.equal(clone.zone, 3);
  assert.equal(canRemoveCapsule(clone), true);
});

test('Magnetic Orthogonal Bus auto-snaps capsules within 195px and skips distant ones', () => {
  const capsules = createInitialCapsules('defi-treasury').slice(0, 2);
  // Put them 100px apart horizontally
  capsules[0].x = 0;
  capsules[0].y = 0;
  capsules[0].width = 300;
  capsules[1].x = 400; // 100px edge gap <= 195px
  capsules[1].y = 0;

  assert.equal(computeCapsuleEdgeDistance(capsules[0], capsules[1]), 100);
  const snapped = computeMagneticBusLinks(capsules, []);
  assert.equal(snapped.length, 1);
  assert.equal(snapped[0].autoMagnetic, true);

  // Push apart past 195px
  capsules[1].x = 300 + MAGNETIC_SNAP_DISTANCE_PX + 40;
  const unsnapped = computeMagneticBusLinks(capsules, []);
  assert.equal(unsnapped.length, 0);
});

test('buildOrthogonalPath produces valid Manhattan SVG path and blueprint round-trips cleanly', () => {
  const capsules = createInitialCapsules('defi-treasury');
  const { d } = buildOrthogonalPath(capsules[0], capsules[1]);
  assert.ok(d.startsWith('M ') && d.includes(' L '), 'Should produce orthogonal SVG line commands');

  const json = serializeBlueprint({
    version: 'veklom-factory-1.0',
    theme: 'drafting-green',
    operatingMode: 'watch',
    roleTier: 'tier-2-specialist',
    verticalPack: 'defi-treasury',
    capsules,
    manualLinks: [],
  });
  const parsed = parseBlueprint(json);
  assert.ok(parsed);
  assert.equal(parsed?.capsules.length, capsules.length);
  assert.equal(parsed?.theme, 'drafting-green');
});
