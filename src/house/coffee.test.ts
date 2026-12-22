import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Coffee } from './coffee.ts';

const STEP = 0.05;

test('nothing is on the fire before the first guest', () => {
  const coffee = new Coffee();
  for (let i = 0; i < 100; i++) coffee.step(STEP);
  assert.equal(coffee.pots.length, 0);
});

test('more pots come when the queue grows, every cup is filled, and all the pots leave', () => {
  const coffee = new Coffee();
  coffee.order(8);
  let filled = 0;
  let seconds = 0;
  for (; coffee.working && seconds < 60; seconds += STEP) filled += coffee.step(STEP);
  assert.equal(filled, 8);
  assert.equal(coffee.waiting, 0);
  assert.equal(coffee.most, 3);
  assert.ok(seconds < 8 * 0.95, 'several pots are faster than one');
  for (let i = 0; i < 100; i++) coffee.step(STEP);
  assert.equal(coffee.pots.length, 0);
});

test('one pot is enough for a small order', () => {
  const coffee = new Coffee();
  coffee.order(2);
  while (coffee.working) coffee.step(STEP);
  assert.equal(coffee.most, 1);
});

test('guests who come while the pots are leaving are served too', () => {
  const coffee = new Coffee();
  coffee.order(8);
  while (coffee.working) coffee.step(STEP);
  for (let i = 0; i < 20; i++) coffee.step(STEP);
  assert.ok(coffee.pots.length > 0, 'the pots have not all left yet');
  coffee.order(8);
  while (coffee.pots.length) coffee.step(STEP);
  assert.equal(coffee.done, 16);
});
