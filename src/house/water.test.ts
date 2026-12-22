import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insidePool, Water } from './water.ts';

const loudest = (water: Water) => {
  let most = 0;
  for (let u = -0.9; u < 0.9; u += 0.05)
    for (let v = -0.9; v < 0.9; v += 0.05) if (insidePool(u, v)) most = Math.max(most, Math.abs(water.height(u, v)));
  return most;
};
const run = (water: Water, seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 60) water.advance(1 / 60);
};

test('a touch spreads to the rest of the pool', () => {
  const water = new Water();
  water.touch(-0.6, 0);
  assert.equal(water.height(0.6, 0), 0);
  run(water, 2);
  assert.ok(Math.abs(water.height(0.6, 0)) > 0.0001);
});

test('the water calms down and never grows on its own', () => {
  const water = new Water();
  for (let i = 0; i < 20; i++) water.touch(Math.sin(i) * 0.6, Math.cos(i) * 0.6);
  const start = loudest(water);
  run(water, 30);
  assert.ok(loudest(water) < start / 5);
});

test('a touch outside the pool does nothing', () => {
  const water = new Water();
  water.touch(0.97, 0.97);
  assert.equal(loudest(water), 0);
});
