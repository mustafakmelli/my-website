import { cat } from './cat';
import type { Coffee } from './coffee';
import { curve, type Pen, type Point, type Room, thin } from './pen';
import { box, crate, facing, type Flat, floor, leaf, type Palette, ring, shadow, side, WIDE } from './shapes';

/** The kitchen lies behind the right wall of the courtyard. */
export const KITCHEN: Room = { at: [WIDE, 0, -4], turn: Math.PI / 2 };
const EYE: Point = [0, 1.8, -0.15];
const [LEFT, RIGHT, BACK, TOP] = [-2.5, 2.05, -3.95, 0.92];
const FRONT = BACK + 0.8;

/** One wall tile: a star in a square, as in the old baths and kitchens. */
const tile = (pen: Pen, colors: Palette, x: number, y: number, size: number, odd: boolean) => {
  const at = facing(BACK + 0.01, x, y, size);
  pen.wash(at(box(0, 0, 1, 1)), odd ? colors.lime : colors.water, 0);
  const star: Flat[] = Array.from({ length: 16 }, (_, i) => {
    const [angle, far] = [(i / 16) * Math.PI * 2, i % 2 ? 0.24 : 0.45];
    return [0.5 + Math.cos(angle) * far, 0.5 + Math.sin(angle) * far];
  });
  pen.wash(at(star), odd ? colors.door : colors.lime, 0);
  pen.wash(at(ring(0.5, 0.5, 0.13, 8)), odd ? colors.lamp : colors.orange, 0);
};

const cup = (pen: Pen, colors: Palette, [x, y, z]: Point, full: boolean, time: number) => {
  const at = facing(z, x, y);
  pen.wash(floor(ring(x, z, 0.075, 9, 0.6), y + 0.004), thin(colors.shadow, 0.25), 0);
  pen.shape(
    at([
      [-0.035, 0],
      [0.035, 0],
      [0.052, 0.085],
      [-0.052, 0.085],
    ]),
    colors.lime,
    0.6
  );
  pen.shape(floor(ring(x, z, 0.052, 9, 0.75), y + 0.085), full ? colors.wood : colors.jasmine, 0.5);
  pen.wash(at(box(-0.043, 0.035, 0.043, 0.052)), colors.door, 0);
  if (full)
    pen.line(
      at(
        curve([
          [0, 0.13],
          [0.02 * Math.sin(time * 2 + x * 9), 0.18],
          [-0.02 * Math.sin(time * 2 + x * 9), 0.24],
          [0.01, 0.3],
        ])
      ),
      0.5,
      thin(colors.ink, 0.6)
    );
};

/** A long-handled coffee pot on a flame. `rise` is how far it has come up from below the counter. */
const pot = (pen: Pen, colors: Palette, x: number, rise: number, busy: number, time: number) => {
  const z = BACK + 0.42;
  const lean = busy > 0 ? Math.sin(Math.min(1, busy) * Math.PI) * 0.28 : 0;
  const base = TOP + 0.1;
  for (let i = 0; i < 5; i++) {
    const tall = (0.07 + 0.03 * Math.sin(time * 11 + i * 2.4 + x)) * rise;
    const u = x - 0.09 + i * 0.045;
    pen.wash(
      facing(z)([
        [u - 0.024, TOP + 0.03],
        [u + 0.024, TOP + 0.03],
        [u, TOP + 0.03 + tall],
      ]),
      i % 2 ? colors.lamp : colors.orange,
      0
    );
  }
  pen.glow([x, base, z], 0.45, thin(colors.lamp, 0.45 * rise));
  const turn = (points: readonly Flat[]) =>
    points.map(([u, v]): Point => [
      x + u * Math.cos(lean) + v * Math.sin(lean),
      base + lean * 0.25 + (1 - rise) * 0.5 + v * Math.cos(lean) - u * Math.sin(lean),
      z + 0.02,
    ]);
  const seen = Math.min(1, rise * 1.5);
  if (seen < 0.05) return;
  pen.line(
    turn([
      [-0.1, 0.24],
      [-0.42, 0.36],
    ]),
    2.4,
    colors.basalt
  );
  pen.shape(
    turn(
      curve(
        [
          [-0.13, 0],
          [0.13, 0],
          [0.15, 0.09],
          [0.085, 0.22],
          [0.13, 0.31],
          [-0.12, 0.31],
          [-0.085, 0.22],
          [-0.15, 0.09],
        ],
        true,
        3
      )
    ),
    colors.copper,
    1
  );
  pen.line(
    turn([
      [-0.09, 0.05],
      [-0.1, 0.13],
      [-0.06, 0.2],
    ]),
    1.6,
    colors.lamp
  );
};

const walls = (pen: Pen, colors: Palette) => {
  const back = facing(BACK);
  pen.wash(back(box(LEFT, 0, RIGHT, 3.7)), colors.lime, 0);
  for (const x of [LEFT, RIGHT]) {
    pen.shape(side(x)(box(BACK, 0, 0, 3.7)), colors.floor, 0.8);
    shadow(pen, colors, side(x)([[BACK, 0], [BACK, 3.7], [BACK + 1.2, 3.7], [BACK + 1.2, 0]]), 0.28); // prettier-ignore
  }
  pen.wash(floor(box(LEFT, BACK, RIGHT, 0)), colors.floorDark, 0);
  for (let row = 0; row < 7; row++)
    for (let column = 0; column < 8; column++)
      if ((row + column) % 2)
        pen.wash(
          floor(box(LEFT + column * 0.56, BACK + row * 0.56, LEFT + (column + 1) * 0.56, BACK + (row + 1) * 0.56)),
          colors.door,
          1
        );
  // Tiles above the counter
  const size = 0.33;
  for (let row = 0; row < 4; row++)
    for (let column = 0; LEFT + (column + 1) * size < RIGHT + 0.2; column++)
      tile(pen, colors, LEFT + column * size, TOP + row * size, size, (row + column) % 2 === 0);
  for (let row = 0; row <= 4; row++)
    pen.line(
      back([
        [LEFT, TOP + row * size],
        [RIGHT, TOP + row * size],
      ]),
      row % 4 ? 0.45 : 1
    );
  for (let column = 1; column < 14; column++)
    pen.line(
      back([
        [LEFT + column * size, TOP],
        [LEFT + column * size, TOP + size * 4],
      ]),
      0.45
    );
  // Copper trays and pans on hooks
  const rail = facing(BACK + 0.12);
  pen.line(
    rail([
      [LEFT + 0.2, 2.86],
      [RIGHT - 0.1, 2.86],
    ]),
    2,
    colors.basalt
  );
  for (const [u, far, long] of [
    [-1.55, 0.24, 0.1],
    [-0.95, 0.17, 0.24],
    [-0.45, 0.21, 0.16],
    [0.1, 0.15, 0.26],
    [0.55, 0.23, 0.12],
    [1.15, 0.18, 0.22],
    [1.62, 0.14, 0.14],
  ] as const) {
    const y = 2.8 - long - far;
    pen.line(
      rail([
        [u, 2.86],
        [u, y + far],
      ]),
      1.6,
      colors.wood
    );
    pen.wash(facing(BACK + 0.02)(ring(u + 0.07, y - 0.07, far, 18)), thin(colors.shadow, 0.2), 0);
    pen.shape(rail(ring(u, y, far, 20)), colors.copper, 1);
    pen.line(rail(ring(u, y, far * 0.72, 16)), 0.6);
    pen.line(rail(ring(u, y, far * 0.8, 16).slice(6, 11)), 1.8, colors.lamp);
  }
  // The counter
  crate(pen, [LEFT, 0, BACK], [RIGHT, TOP, FRONT], colors.lime, colors.floor, 1);
  const front = facing(FRONT + 0.01);
  shadow(pen, colors, front([[LEFT, TOP - 0.08], [RIGHT, TOP - 0.08], [RIGHT, 0.3], [LEFT, 0.3]]), 0.3); // prettier-ignore
  pen.shape(front(box(LEFT, TOP - 0.08, RIGHT, TOP)), colors.basalt, 0.8);
  for (const u of [-1.9, -0.95, 0, 0.95]) {
    pen.shape(front(box(u, 0.1, u + 0.82, TOP - 0.16)), colors.door, 0.9);
    pen.line(front(box(u + 0.1, 0.2, u + 0.72, TOP - 0.26).concat([[u + 0.1, 0.2]])), 0.6);
    pen.shape(front(ring(u + 0.7, 0.52, 0.03, 7)), colors.lamp, 0.6);
  }
  pen.shape(floor(box(-0.7, BACK + 0.24, 0.76, BACK + 0.62), TOP + 0.012), colors.basalt, 0.9);
  // Mint in a jug, and lemons
  const jug = facing(BACK + 0.5, -1.95, TOP);
  pen.shape(
    jug([
      [-0.09, 0],
      [0.09, 0],
      [0.13, 0.14],
      [0.08, 0.3],
      [-0.08, 0.3],
      [-0.13, 0.14],
    ]),
    colors.water,
    0.9
  );
  pen.sway = 0.006;
  for (let i = 0; i < 26; i++)
    leaf(pen, jug, ((i * 37) % 18) / 100 - 0.09, 0.3 + ((i * 53) % 22) / 100, 0.13, 0.3 + ((i * 29) % 25) / 10, i % 3 ? colors.leaf : colors.leafLight); // prettier-ignore
  pen.sway = 0;
  // Light from the courtyard falls in through the door
  pen.wash(
    floor([
      [-0.5, 0],
      [0.5, 0],
      [0.9, -2.3],
      [-0.4, -2.3],
    ]),
    [thin('#fff3be', 0.6), thin('#fff3be', 0.6), thin('#fff3be', 0.05), thin('#fff3be', 0.05)],
    0
  );
};

/** The kitchen: cups wait on the left, pots work in the middle, and full cups stand on the right. */
export const kitchen = (pen: Pen, colors: Palette, time: number, look: number, coffee: Coffee) =>
  pen.inside(KITCHEN, () => {
    pen.once('kitchen', colors, EYE, () => walls(pen, colors));
    coffee.pots.forEach((pan, i) => pot(pen, colors, -0.5 + i * 0.36, pan.ready, pan.busy, time));
    const waiting = Math.min(coffee.waiting, 15);
    for (let i = 0; i < waiting; i++)
      cup(pen, colors, [-1.02 - (i % 5) * 0.155, TOP, BACK + 0.36 + Math.floor(i / 5) * 0.15], false, time);
    const done = Math.min(coffee.done, 12);
    for (let i = 0; i < done; i++)
      cup(pen, colors, [0.82 + (i % 3) * 0.12, TOP, BACK + 0.28 + Math.floor(i / 3) * 0.13], true, time);
    cat(pen, colors, time + 5, look, [1.42, TOP, FRONT - 0.2]);
  });
