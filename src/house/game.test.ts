import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Backgammon } from './game.ts';

const numbers = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const count = (game: Backgammon, side: 1 | -1) =>
  game.points.reduce((sum, here) => sum + Math.max(0, here * side), 0) + game.bar[side] + game.off[side];

test('no checker is lost, and every game ends with a winner', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const game = new Backgammon();
    const random = numbers(seed * 7919);
    let turns = 0;
    while (!game.roll(random).won) {
      assert.equal(count(game, 1), 15);
      assert.equal(count(game, -1), 15);
      assert.ok(++turns < 2000);
    }
  }
});

test('a caught checker must come back before anything else moves', () => {
  const game = new Backgammon();
  game.points[23] -= 1;
  game.bar[1] = 1;
  assert.ok(game.moves(3).every((move) => move.from === 24));
});

test('nothing lands on a point the other side holds', () => {
  const game = new Backgammon();
  for (let die = 1; die <= 6; die++) for (const move of game.moves(die)) assert.ok(game.points[move.to] >= -1);
});
