import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Simulation } from './simulation.ts';

/** Repeatable random numbers, so a failing test fails every time. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

test('normal traffic is stored without a growing queue', () => {
  const system = new Simulation(seeded(7));
  system.step(120);
  assert.ok(system.done > 100);
  assert.ok(system.queue.length < 8);
  assert.equal(system.runningServices, 2);
});

test('a burst starts more services, which stop once the queue is empty', () => {
  const system = new Simulation(seeded(7));
  system.burst(40);
  let most = 0;
  for (let i = 0; i < 40; i++) {
    system.step(0.25);
    most = Math.max(most, system.runningServices);
  }
  assert.equal(most, 4);
  system.step(120);
  assert.ok(system.queue.length < 8);
  assert.ok(system.done > 40);
});

test('no event is lost when services break', () => {
  const system = new Simulation(seeded(3));
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) system.burst(10);
    if (i % 3 === 0) system.breakService();
    system.step(1);
    assert.equal(system.done + system.events.length, system.created);
  }
  assert.ok(system.retried > 0);
});

test('a broken service comes back by itself', () => {
  const system = new Simulation(seeded(5));
  system.step(5);
  assert.equal(system.breakService(), true);
  assert.equal(system.runningServices, 1);
  system.step(7);
  assert.equal(system.runningServices, 2);
});

test('the result does not depend on the frame rate', () => {
  const smooth = new Simulation(seeded(9));
  const choppy = new Simulation(seeded(9));
  for (let i = 0; i < 1280; i++) smooth.step(1 / 64);
  for (let i = 0; i < 80; i++) choppy.step(1 / 4);
  assert.equal(smooth.created, choppy.created);
  assert.equal(smooth.done, choppy.done);
});

test('what a visitor sends keeps its label until it is stored', () => {
  const system = new Simulation(seeded(11), 0.5);
  const stored: string[] = [];
  system.onStored = (event) => event.label && stored.push(event.label);
  system.visit('question', 'Sara');
  system.step(15);
  assert.deepEqual(stored, ['Sara']);
});

test('fast scrolling cannot flood the system', () => {
  const system = new Simulation(seeded(11), 0.5);
  for (let i = 0; i < 500; i++) system.visit();
  system.step(10);
  assert.ok(system.created < 40);
});
