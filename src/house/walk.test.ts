import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cameraAt, follow, LAST, LONG, placeOn, startOf, STAY } from './walk.ts';

test('every scene stands still while the visitor reads, and the walk never goes back', () => {
  for (let scene = 1; scene <= LAST; scene++) {
    assert.equal(placeOn(startOf(scene)), scene);
    assert.equal(placeOn(startOf(scene) + STAY), scene);
  }
  let before = 0;
  for (let screens = 0; screens < LONG; screens += 0.01) {
    const now = placeOn(screens);
    assert.ok(now >= before);
    before = now;
  }
  assert.equal(before, LAST);
});

test('the camera moves without jumps', () => {
  let before = cameraAt(0, 1440, 900, [0, 0]);
  for (let scene = 0; scene <= LAST; scene += 0.005) {
    const now = cameraAt(scene, 1440, 900, [0, 0]);
    now.at.forEach((value, i) => assert.ok(Math.abs(value - before.at[i]) < 0.14, `jump at ${scene.toFixed(2)}`));
    assert.ok(Math.abs(now.turn - before.turn) < 0.05);
    before = now;
  }
});

test('a fast scroll does not make the visitor run to the next room', () => {
  let [scene, seconds] = [3, 0];
  while (scene < 3.99) {
    const next = follow(scene, 4, 1 / 60);
    assert.ok(next > scene && next <= 4);
    scene = next;
    seconds += 1 / 60;
  }
  assert.ok(seconds > 1.5 && seconds < 4, `it took ${seconds.toFixed(1)} seconds`);
});
