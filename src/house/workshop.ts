import { cat } from './cat';
import { type Loom, orders, ROWS, SIZE } from './loom';
import { curve, dice, type Pen, type Point, thin } from './pen';
import { box, crate, DEEP, facing, type Flat, floor, type Palette, ring, shadow, side } from './shapes';

const BACK = DEEP - 4.4;
const [LEFT, RIGHT] = [-6.6, -1.2];
const FRONT = DEEP - 2.75;
const MIDDLE = -3.95;
const CELL = 0.07;
const REPEATS = 4;
// One plain thread separates the repeats, on every side
const WIDTH = CELL * ((SIZE + 1) * REPEATS + 1);
const TALL = CELL * (ROWS + 1);
const reach = (rows: number) => (rows + (rows > SIZE ? 1 : 0)) * CELL;
const BEAM = 0.86;

/** The cloth on the loom. `wild` cloth was made without a card, and its threads hang loose. */
export type Cloth = { rows: readonly (readonly boolean[])[]; wild: boolean };

const swatch = (pen: Pen, colors: Palette, at: (points: readonly Flat[]) => Point[], rows: readonly string[]) => {
  pen.shape(at(box(-0.06, -0.06, SIZE + 0.06, SIZE + 0.06)), colors.door, 0.8);
  rows.forEach((row, i) =>
    [...row].forEach((mark, j) => {
      if (mark === '#') pen.wash(at(box(j, SIZE - 1 - i, j + 1.03, SIZE - i + 0.03)), colors.lamp, 0);
    })
  );
};

const EYE: Point = [-4, 1.75, DEEP];

const room = (pen: Pen, colors: Palette) => {
  const back = facing(BACK);
  pen.wash(back(box(LEFT, 0, RIGHT, 5.2)), colors.lime, 0);
  for (const x of [LEFT, RIGHT]) pen.shape(side(x)(box(BACK, 0, DEEP, 5.2)), colors.floor, 0.8);
  pen.wash(back(box(LEFT, 0, RIGHT, 0.9)), colors.apricot, 0);
  pen.line(
    back([
      [LEFT, 0.9],
      [RIGHT, 0.9],
    ]),
    0.8
  );
  pen.wash(floor(box(LEFT, BACK, RIGHT, DEEP)), colors.floorDark, 0);
  for (let x = LEFT + 0.5; x < RIGHT; x += 0.5)
    pen.line(
      floor([
        [x, BACK],
        [x, DEEP],
      ]),
      0.5
    );

  // A shelf of thread
  pen.shape(back(box(LEFT + 0.1, 2.72, RIGHT - 0.1, 2.8)), colors.wood, 0.8);
  const threads = [colors.orange, colors.door, colors.lamp, colors.pink, colors.leafLight, colors.basalt];
  for (let i = 0; i < 17; i++) {
    const u = LEFT + 0.32 + i * 0.29;
    const spool = facing(BACK + 0.12, u, 2.8);
    pen.shape(spool(box(-0.09, 0.03, 0.09, 0.3)), threads[(i * 5) % 6], 0.7);
    for (const v of [0.1, 0.17, 0.24])
      pen.line(
        spool([
          [-0.09, v],
          [0.09, v + 0.02],
        ]),
        0.4
      );
    for (const v of [0, 0.3]) pen.shape(spool(box(-0.12, v, 0.12, v + 0.04)), colors.wood, 0.6);
  }
  for (const x of [LEFT, RIGHT])
    shadow(pen, colors, side(x)([[BACK, 0], [BACK, 5.2], [BACK + 1.6, 5.2], [BACK + 1.6, 0]]), 0.3); // prettier-ignore
  shadow(pen, colors, floor([[LEFT, BACK], [RIGHT, BACK], [RIGHT, BACK + 1.4], [LEFT, BACK + 1.4]], 0.004), 0.35); // prettier-ignore
  // Daylight on the floor
  const [warm, gone] = [thin('#fff3be', 0.5), thin('#fff3be', 0)];
  pen.wash(floor([[-6, BACK + 0.6], [-5, BACK + 0.6], [-3.4, DEEP - 0.6], [-4.8, DEEP - 0.6]], 0.006), [warm, warm, gone, gone], 0); // prettier-ignore
  // Finished rolls stand in the corner
  [colors.red, colors.lamp, colors.plum, colors.leafLight].forEach((color, i) => {
    const roll = facing(BACK + 0.35 + (i % 2) * 0.16, -6.4 + i * 0.21, 0);
    pen.shape(roll(box(-0.09, 0.02, 0.09, 1.5 - i * 0.13)), color, 0.9);
    for (let v = 0.15; v < 1.3 - i * 0.13; v += 0.2) pen.wash(roll(ring(0, v, 0.055, 4)), colors.lime, 0);
  });
  // The loom throws a shadow
  pen.wash(floor(box(MIDDLE - 1.5, FRONT - 0.5, MIDDLE + 1.6, FRONT + 0.2), 0.005), thin(colors.shadow, 0.2), 0);
};

/** The weaving room. `done` counts the rows woven so far, and its fraction is how far the shuttle has flown. */
export const workshop = (
  pen: Pen,
  colors: Palette,
  time: number,
  look: number,
  loom: Loom,
  cloth: Cloth,
  done: number
) => {
  pen.once('workshop', colors, EYE, () => room(pen, colors));
  // The loom: posts, beams, and the threads between them
  const [left, right] = [MIDDLE - WIDTH / 2, MIDDLE + WIDTH / 2];
  const at = facing(FRONT);
  const rows = Math.min(ROWS, Math.floor(done));
  const working = done > 0 && done < ROWS;
  const top = BEAM + 0.08 + TALL;
  const fell = BEAM + 0.08 + reach(rows);
  const roller = facing(FRONT - 0.25);
  pen.shape(roller(box(left - 0.25, 2.52, right + 0.25, 2.68)), colors.wood, 1);
  for (let i = 0; i <= 42; i++) {
    const u = left + (i / 42) * WIDTH;
    pen.line(
      at([
        [u, fell],
        [u, 2.1],
        [u, 2.55],
      ]),
      0.5,
      i % 3 ? colors.ink : colors.orange
    );
  }
  // Two frames lift the threads in turn
  for (const way of [0, 1]) {
    const lift = working ? Math.abs((Math.floor(done) + way) % 2) * 0.09 : way * 0.03;
    const frame = facing(FRONT + 0.03 + way * 0.04);
    pen.shape(
      frame(box(left - 0.08, 2.06 + way * 0.17 + lift, right + 0.08, 2.12 + way * 0.17 + lift)),
      colors.wood,
      0.7
    );
  }

  // The cloth grows upward, and the pattern repeats across it
  if (rows) pen.wash(at(box(left, BEAM + 0.05, right, fell)), colors.door, 0);
  for (let row = 0; row < rows; row++) {
    const low = fell - reach(row + 1);
    for (let repeat = 0; repeat < REPEATS; repeat++)
      for (let column = 0; column < SIZE;) {
        // Neighbouring holes become one long stitch
        let end = column;
        const stitches = cloth.rows[row];
        while (end < SIZE && stitches[end]) end++;
        if (end > column) {
          const u = left + (repeat * (SIZE + 1) + column + 1) * CELL;
          const slip = cloth.wild ? Math.sin(row * 5.3 + repeat * 2.1) * CELL : 0;
          pen.wash(at(box(u + slip, low, u + slip + (end - column) * CELL, low + CELL * 1.04)), colors.lamp, 0);
        }
        column = end + 1;
      }
    pen.line(
      at([
        [left, low],
        [right, low],
      ]),
      0.35
    );
  }
  if (rows)
    pen.line(
      at([
        [left, fell],
        [left, BEAM],
        [right, BEAM],
        [right, fell],
      ]),
      1
    );
  if (cloth.wild && rows) {
    const random = dice(31);
    for (let i = 0; i < rows * 2; i++) {
      const [u, v] = [left + random() * WIDTH, BEAM + 0.1 + random() * (fell - BEAM - 0.1)];
      const bend = () => (random() - 0.5) * 0.5;
      const loop: Flat[] = [
        [u, v],
        [u + bend(), v + bend() * 0.6],
        [u + bend(), v - 0.16],
        [u + bend(), v + bend() * 0.5],
      ];
      pen.line(at(curve(loop)), 1.1, i % 2 ? colors.lamp : colors.orange);
    }
  }
  if (working) {
    const part = done % 1;
    const u = Math.floor(done) % 2 ? right - part * WIDTH : left + part * WIDTH;
    const shuttle = facing(FRONT + 0.05, u, fell + 0.05);
    pen.line(
      at([
        [Math.floor(done) % 2 ? right : left, fell + 0.02],
        [u, fell + 0.05],
      ]),
      1.2,
      colors.lamp
    );
    pen.shape(
      shuttle([
        [-0.2, 0],
        [-0.1, -0.05],
        [0.1, -0.05],
        [0.2, 0],
        [0.1, 0.05],
        [-0.1, 0.05],
      ]),
      colors.orange,
      0.9
    );
  }
  for (const u of [left - 0.22, right + 0.08]) {
    pen.shape(facing(FRONT + 0.1)(box(u, 0, u + 0.14, 2.86)), colors.wood, 1);
    pen.line(
      facing(FRONT + 0.1)([
        [u + 0.05, 0.1],
        [u + 0.06, 1.4],
        [u + 0.05, 2.7],
      ]),
      0.5
    );
  }
  pen.shape(facing(FRONT + 0.12)(box(left - 0.3, BEAM - 0.14, right + 0.3, BEAM + 0.03)), colors.wood, 1);
  pen.shape(facing(FRONT + 0.12)(box(left - 0.3, 2.78, right + 0.3, 2.94)), colors.wood, 1);

  // Finished orders hang from the top beam
  for (let i = 0; i < Math.min(loom.finished, orders.length); i++)
    swatch(pen, colors, facing(FRONT + 0.15, left + 0.06 + i * 0.4, 2.42, 0.048), orders[i].rows);

  // The pattern card hangs from the top beam, with a hole for every stitch
  const card = facing(FRONT + 0.16, right - 0.5, top + 0.36, 0.062);
  pen.shape(card(box(-0.8, -0.8, SIZE + 0.8, SIZE + 0.8)), colors.jasmine, 0.9);
  loom.card.forEach((row, i) =>
    row.forEach((hole, j) => {
      const spot = ring(j + 0.5, SIZE - 0.5 - i, 0.34, 6);
      if (hole) pen.wash(card(spot), colors.ink, 0);
    })
  );

  crate(pen, [MIDDLE - 0.55, 0.34, FRONT + 0.5], [MIDDLE + 0.55, 0.42, FRONT + 0.85], colors.wood, colors.wood, 0.9);
  // The cat has found the yarn
  const seat = BEAM + 0.03;
  cat(pen, colors, time + 4, look, [right - 0.3, seat, FRONT + 0.2]);
  const ball = facing(FRONT + 0.24, right - 0.72 + Math.sin(time * 1.4) * 0.02, seat + 0.1);
  pen.shape(ball(ring(0, 0, 0.1, 12)), colors.pink, 0.9);
  for (const v of [-0.03, 0.02, 0.06])
    pen.line(
      ball([
        [-0.08, v - 0.03],
        [0, v + 0.02],
        [0.08, v],
      ]),
      0.5
    );
  pen.line(
    ball(
      curve([
        [-0.04, -0.08],
        [-0.16, -0.1],
        [-0.19, -0.3],
        [-0.12, -0.5],
      ])
    ),
    1.1,
    colors.pink
  );
};
