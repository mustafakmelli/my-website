import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Loom, orders, ROWS, SIZE } from './loom.ts';

test('every order is seven by seven, and the same on both sides', () => {
  for (const { rows, name } of orders) {
    assert.equal(rows.length, SIZE);
    for (const row of rows) {
      assert.equal(row.length, SIZE);
      assert.equal([...row].reverse().join(''), row, name);
    }
  }
});

test('a finished card gives exactly the cloth that was ordered', () => {
  const loom = new Loom();
  for (const order of orders) {
    assert.deepEqual(
      loom.mistakes(),
      order.missing.map((row) => row + 1)
    );
    for (const row of order.missing)
      for (let column = 0; column <= SIZE / 2; column++) if (order.rows[row][column] === '#') loom.mark(row, column);
    assert.deepEqual(loom.mistakes(), []);
    assert.equal(loom.matching(loom.weave()), ROWS);
    loom.finished++;
    loom.takeOrder();
  }
});

test('one wrong hole is found in every repeat of the pattern', () => {
  const loom = new Loom();
  for (const row of loom.order.missing)
    for (let column = 0; column <= SIZE / 2; column++) if (loom.order.rows[row][column] === '#') loom.mark(row, column);
  loom.mark(0, 0);
  assert.deepEqual(loom.mistakes(), [1]);
  assert.equal(loom.matching(loom.weave()), ROWS - 2);
});
