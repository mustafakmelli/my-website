import { cat } from './cat';
import { BAR, type Backgammon, type Move, OFF } from './game';
import { type Pen, type Point, thin } from './pen';
import { box, DEEP, facing, type Flat, floor, type Palette, ring, shadow } from './shapes';

const TOP = 0.86;
const MIDDLE = DEEP - 1.12;
const HALF = 0.86; // half the board's width
const DEPTH = 0.56; // half its depth
const STEP = 0.127;
const SIZE = 0.055;

const board = (points: readonly Flat[], up = 0) =>
  floor(
    points.map(([u, v]): Flat => [u, MIDDLE + v]),
    TOP + up
  );

/** Where the middle of a point is: 0 to 11 run along the near edge from the right, 12 to 23 along the far one. */
const column = (point: number) => {
  const place = point < 12 ? 11 - point : point - 12;
  return (place - 5.5) * STEP + (place < 6 ? -0.045 : 0.045);
};

const place = (point: number, height: number, side: number): Flat => {
  if (point === BAR) return [0, side * (0.08 + height * 0.1)];
  if (point === OFF) return [HALF + 0.12, side * (0.42 - height * 0.05)];
  const stacked = Math.min(height, 4.4) * SIZE * 1.85;
  return [column(point), (point < 12 ? 1 : -1) * (DEPTH - 0.1 - stacked)];
};

const checker = (pen: Pen, colors: Palette, [u, v]: Flat, side: number, up = 0) => {
  const color = side === 1 ? colors.jasmine : colors.door;
  pen.shape(board(ring(u, v, SIZE, 10), up + 0.012), colors.basalt, 0.4);
  pen.shape(board(ring(u, v, SIZE, 10), up + 0.03), color, 0.6);
  pen.line(board(ring(u, v, SIZE * 0.55, 8), up + 0.03), 0.4);
};

const pips: Record<number, readonly Flat[]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ],
  5: [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [0, 0],
  ],
  6: [
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, 0],
    [1, 0],
  ],
};

/** The move being played now, and how far along it is, from 0 to 1. */
export type Playing = { move: Move; part: number } | undefined;

/** A rug, and the wooden table with its board. */
const table = (pen: Pen, colors: Palette) => {
  const rug = (points: readonly Flat[]) => floor(points, 0.31);
  const [near, far] = [DEEP - 0.12, DEEP - 2.12];
  pen.shape(rug(box(-1.9, far, 1.9, near)), colors.red, 1);
  pen.shape(rug(box(-1.74, far + 0.14, 1.74, near - 0.14)), colors.lamp, 0.6);
  pen.shape(rug(box(-1.64, far + 0.22, 1.64, near - 0.22)), colors.plum, 0.6);
  for (let i = 0; i < 7; i++) {
    const u = -1.38 + i * 0.46;
    for (const v of [far + 0.42, near - 0.42]) {
      pen.wash(rug(ring(u, v, 0.19, 4)), colors.orange, 0);
      pen.wash(rug(ring(u, v, 0.1, 4)), colors.lime, 0);
    }
  }
  for (let u = -1.9; u <= 1.9; u += 0.09)
    pen.line(
      rug([
        [u, near],
        [u + 0.01, near + 0.08],
      ]),
      0.6
    );
  shadow(pen, colors, floor([[-1, near - 0.3], [1, near - 0.3], [1.1, far + 0.1], [-0.9, far + 0.1]], 0.315), 0.4); // prettier-ignore
  const legs = facing(MIDDLE + DEPTH);
  for (const u of [-HALF, HALF - 0.08]) pen.shape(legs(box(u, 0.3, u + 0.08, TOP - 0.08)), colors.wood, 0.8);
  // Frame, then the playing surface
  const rim: Flat[] = box(-HALF - 0.05, -DEPTH - 0.05, HALF + 0.05, DEPTH + 0.05);
  pen.shape(legs(box(-HALF - 0.05, TOP - 0.1, HALF + 0.05, TOP)), colors.wood, 0.9);
  pen.shape(board(rim), colors.wood, 1.1);
  for (let i = 0; i < 26; i++) {
    const u = -HALF + 0.01 + i * 0.0675;
    for (const v of [-DEPTH - 0.025, DEPTH + 0.025])
      pen.wash(
        board([
          [u, v],
          [u + 0.022, v + 0.018],
          [u + 0.044, v],
          [u + 0.022, v - 0.018],
        ]),
        i % 2 ? colors.lamp : colors.lime,
        0
      );
  }
  for (const u of [-HALF, 0.035]) pen.shape(board(box(u, -DEPTH, u + HALF - 0.035, DEPTH)), colors.floorDark, 0.8);
  for (let point = 0; point < 24; point++) {
    const u = column(point);
    const way = point < 12 ? 1 : -1;
    const color = point % 2 ? colors.basalt : colors.orange;
    pen.shape(
      board([
        [u - 0.056, way * DEPTH],
        [u + 0.056, way * DEPTH],
        [u, way * 0.12],
      ]),
      color,
      0.45
    );
  }
  // Lamplight on the wood
  pen.wash(board(box(-HALF, -DEPTH, HALF, DEPTH), 0.002), [thin('#fff3be', 0.3), thin('#fff3be', 0.3), thin('#fff3be', 0), thin('#fff3be', 0)], 0); // prettier-ignore
};

/** The low table in the guest room, with the game that is being played. */
export const guest = (
  pen: Pen,
  colors: Palette,
  time: number,
  look: number,
  game: Backgammon,
  dice: readonly number[],
  playing: Playing,
  /** Goes from 1 to 0 while the dice roll. */
  tumble: number
) => {
  cat(pen, colors, time + 1, look, [0.95, 0.85, DEEP - 1.95]);
  pen.once('board', colors, [0, 2.2, DEEP + 0.7], () => table(pen, colors));
  // While a checker is in the air, it is not yet on the point it is going to.
  const flying = playing?.move;
  game.points.forEach((here, point) => {
    const side = Math.sign(here);
    const count = Math.abs(here) - (flying && flying.to === point && flying.side === side ? 1 : 0);
    for (let i = 0; i < count; i++) checker(pen, colors, place(point, i, side), side);
  });
  for (const side of [1, -1] as const) {
    for (let i = 0; i < game.bar[side]; i++) checker(pen, colors, place(BAR, i, side), side, 0.02);
    const out = game.off[side] - (flying && flying.to === OFF && flying.side === side ? 1 : 0);
    for (let i = 0; i < out; i++) checker(pen, colors, place(OFF, i, side), side, -0.02);
  }
  dice.forEach((result, i) => {
    const value = tumble ? ((result + Math.floor(tumble * 9) + i) % 6) + 1 : result;
    const lift = Math.abs(Math.sin(tumble * 7 + i)) * tumble * 0.3;
    const [u, v] = [0.36 + i * 0.17 + tumble * (0.3 + i * 0.1), (i ? 0.03 : -0.03) + tumble * 0.35];
    const size = 0.055;
    const corner = (x: number, z: number, y: number): Point => [u + x * size, TOP + y + lift, MIDDLE + v + z * size];
    pen.shape([corner(-1, 1, 0.01), corner(1, 1, 0.01), corner(1, 1, 0.11), corner(-1, 1, 0.11)], colors.lime, 0.7);
    pen.shape(
      [corner(-1, -1, 0.11), corner(1, -1, 0.11), corner(1, 1, 0.11), corner(-1, 1, 0.11)],
      colors.jasmine,
      0.7
    );
    for (const [x, z] of pips[value])
      pen.wash(board(ring(u + x * 0.028, v + z * 0.028, 0.011, 6), 0.111 + lift), colors.ink, 0);
  });
  if (!playing) return;
  const { from, to, side } = playing.move;
  const [a, b] = [place(from, 1, side), place(to, Math.max(0, Math.abs(game.points[to] ?? 1) - 1), side)];
  const { part } = playing;
  checker(
    pen,
    colors,
    [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part],
    side,
    Math.sin(part * Math.PI) * 0.22
  );
};
