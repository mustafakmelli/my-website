import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moodAt } from './sound.ts';

test('the closed door is quiet, and every scene has its own mood', () => {
  assert.equal(moodAt(0).open, 0);
  assert.equal(moodAt(1).open, 1);
  assert.ok(moodAt(3).water > moodAt(4.4).water);
  assert.equal(moodAt(8.6).pigeons, 1);
  assert.equal(moodAt(99).pigeons, 1);
});

test('sound levels never jump during the walk', () => {
  for (let page = 0; page < 9; page += 0.01) {
    const [a, b] = [moodAt(page), moodAt(page + 0.01)];
    for (const key of Object.keys(a) as (keyof typeof a)[]) assert.ok(Math.abs(a[key] - b[key]) < 0.03);
  }
});
