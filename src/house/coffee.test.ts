import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Coffee } from './coffee.ts';

test('more pots come when the queue grows, every cup is filled, and the extra pots leave', () => {
  const coffee = new Coffee();
  coffee.order(8);
  let filled = 0;
  let seconds = 0;
  for (; coffee.working && seconds < 60; seconds += 0.05) filled += coffee.step(0.05);
  assert.equal(filled, 8);
  assert.equal(coffee.waiting, 0);
  assert.equal(coffee.most, 3);
  assert.ok(seconds < 8 * 0.95, 'several pots are faster than one');
  for (let i = 0; i < 100; i++) coffee.step(0.05);
  assert.equal(coffee.pots.length, 1);
});

test('one pot is enough for a small order', () => {
  const coffee = new Coffee();
  coffee.order(2);
  while (coffee.working) coffee.step(0.05);
  assert.equal(coffee.most, 1);
});
