import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Flock } from './flock.ts';

const numbers = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const fly = (flock: Flock, seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 30) flock.step(1 / 30);
};

test('the flock scatters after a clap and comes back together', () => {
  const flock = new Flock(50, [0, 12, -28], numbers(42));
  fly(flock, 10);
  const before = flock.spread();
  flock.scare();
  fly(flock, 1.2);
  const scattered = flock.spread();
  assert.ok(scattered > before * 1.4, `${before} to ${scattered}`);
  fly(flock, 14);
  assert.ok(flock.spread() < scattered * 0.75);
});

test('the birds stay around their home', () => {
  const flock = new Flock(50, [0, 12, -28], numbers(7));
  fly(flock, 60);
  for (const { at } of flock.birds) assert.ok(Math.hypot(at[0], at[1] - 12, at[2] + 28) < 16);
});
