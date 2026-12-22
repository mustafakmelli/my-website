import { cat } from './cat';
import { blend, curve, type Pen, type Point, type Room, thin } from './pen';
import {
  arch,
  box,
  facing,
  type Flat,
  floor,
  night,
  type Onto,
  type Palette,
  ring,
  shadow,
  side,
  WIDE,
} from './shapes';

/** The room of coloured glass lies behind the left wall of the courtyard. */
export const GLASS: Room = { at: [-WIDE, 0, -4], turn: -Math.PI / 2 };
const EYE: Point = [0, 1.75, -0.3];
const [HALF, BACK, HIGH] = [2.75, -5.2, 4.3];

/** Every window uses the same three colours: the stars, the corners and the crown. */
export const sets: readonly { name: string; colors: readonly [string, string, string] }[] = [
  { name: 'orange, blue and yellow', colors: ['#f57c1f', '#2f86c4', '#ffd35c'] },
  { name: 'pink, green and yellow', colors: ['#e8578f', '#2f9e78', '#ffd35c'] },
  { name: 'blue, purple and white', colors: ['#3a9fd6', '#6a4aa8', '#eaf6ff'] },
  { name: 'red, orange and green', colors: ['#d8402f', '#ff9f38', '#57a85a'] },
];

/** The glass the visitor chose, and how far the change has come. */
export type Glass = { now: number; before: number; part: number };

type Pane = { shape: readonly Flat[]; color: 0 | 1 | 2 };
const [WIDTH, FOOT, SPRING, PEAK] = [0.56, 1.25, 2.85, 3.65];
/** One window, drawn once and used five times. */
const panes: readonly Pane[] = (() => {
  const made: Pane[] = [];
  const [columns, rows] = [2, 3];
  const [w, h] = [(WIDTH * 2) / columns, (SPRING - FOOT) / rows];
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const [x, y] = [-WIDTH + (column + 0.5) * w, FOOT + (row + 0.5) * h];
      const star: Flat[] = Array.from({ length: 16 }, (_, i) => {
        const [angle, far] = [(i / 16) * Math.PI * 2, i % 2 ? 0.27 : 0.46];
        return [x + Math.cos(angle) * far * w, y + Math.sin(angle) * far * h];
      });
      made.push({ shape: box(x - w / 2, y - h / 2, x + w / 2, y + h / 2), color: 1 });
      made.push({ shape: star, color: 0 });
      made.push({ shape: ring(x, y, w * 0.13, 8), color: 2 });
    }
  const rim = arch(0, SPRING, WIDTH, SPRING, PEAK).slice(1, -1);
  for (let i = 0; i < rim.length - 1; i += 6) {
    const end = Math.min(i + 6, rim.length - 1);
    made.push({ shape: [[0, SPRING], ...rim.slice(i, end + 1)], color: (i / 6) % 2 ? 0 : 2 });
  }
  return made;
})();

const windows: readonly Onto[] = [
  ...[-1.65, 0, 1.65].map((u) => facing(BACK + 0.02, u)),
  ...[-HALF, HALF].map(
    (x): Onto =>
      (points) =>
        points.map(([u, v]): Point => [x * 0.997, v, -2.6 + u])
  ),
];
/** Where the light of a back window lands on the floor. */
const land =
  (u: number): Onto =>
  (points) =>
    points.map(([x, y]): Point => [u + x * 1.25 + (y - FOOT) * 0.24, 0.01, BACK + 0.55 + (y - FOOT) * 1.45]);

const empty = (pen: Pen, colors: Palette) => {
  const back = facing(BACK);
  const wall = colors === night ? '#3a2f5e' : '#5a4a86';
  const deep = colors === night ? '#2b2450' : '#463a70';
  pen.wash(back(box(-HALF, 0, HALF, HIGH)), wall, 0);
  for (const x of [-HALF, HALF]) {
    pen.wash(side(x)(box(BACK, 0, 0, HIGH)), deep, 0);
    pen.line(
      side(x)([
        [BACK, 0],
        [BACK, HIGH],
      ]),
      1
    );
  }
  // A painted ceiling with beams
  pen.wash(floor(box(-HALF, BACK, HALF, 0), HIGH), colors.wood, 0);
  for (let z = BACK + 0.4; z < 0; z += 0.7) {
    pen.shape(facing(z)(box(-HALF, HIGH - 0.16, HALF, HIGH)), colors.copper, 0.8);
    for (let u = -HALF + 0.2; u < HALF; u += 0.36)
      pen.wash(facing(z + 0.01)(ring(u, HIGH - 0.08, 0.045, 4)), colors.lamp, 0);
  }
  // A band of pattern around the room, and stone below it
  for (const onto of [back, side(-HALF * 0.998), side(HALF * 0.998)]) {
    const [from, to] = onto === back ? [-HALF, HALF] : [BACK, 0];
    pen.shape(onto(box(from, 0.85, to, 1.08)), colors.door, 0.8);
    for (let u = from + 0.14; u < to; u += 0.28) {
      pen.wash(onto(ring(u, 0.965, 0.085, 4)), colors.lime, 0);
      pen.wash(onto(ring(u, 0.965, 0.04, 4)), colors.orange, 0);
    }
  }
  pen.wash(floor(box(-HALF, BACK, HALF, 0)), colors === night ? '#4f4a78' : '#d9cbd8', 0);
  for (let z = BACK + 0.65; z < 0; z += 0.65)
    pen.line(
      floor([
        [-HALF, z],
        [HALF, z],
      ]),
      0.5
    );
  for (let x = -HALF + 0.65; x < HALF; x += 0.65)
    pen.line(
      floor([
        [x, BACK],
        [x, 0],
      ]),
      0.5
    );
  shadow(pen, colors, floor([[-HALF, BACK], [HALF, BACK], [HALF, BACK + 1.4], [-HALF, BACK + 1.4]], 0.005), 0.4); // prettier-ignore
  // Stone frames around the windows
  windows.forEach((onto) => pen.shape(onto(arch(0, FOOT - 0.1, WIDTH + 0.13, SPRING, PEAK + 0.17)), colors.lime, 1));
};

const lead = (pen: Pen) => {
  for (const onto of windows) {
    for (const { shape } of panes) pen.line(onto([...shape, shape[0]]), 0.7);
    pen.line(onto(arch(0, FOOT, WIDTH, SPRING, PEAK)), 1.3);
  }
};

/** A low seat with cushions stands under the windows. */
const seat = (pen: Pen, colors: Palette) => {
  const front = facing(BACK + 0.85);
  pen.shape(floor(box(-2.5, BACK + 0.05, 2.5, BACK + 0.85), 0.46), colors.red, 0.9);
  pen.shape(front(box(-2.5, 0, 2.5, 0.46)), colors.red, 1);
  for (let u = -2.36; u < 2.4; u += 0.32) pen.wash(front(ring(u, 0.23, 0.12, 4)), colors.lamp, 0);
  pen.line(
    front([
      [-2.5, 0.4],
      [2.5, 0.4],
    ]),
    0.6
  );
  [-2.05, -1.2, -0.42, 0.42, 1.2, 2.05].forEach((u, i) => {
    const pillow = curve(box(-0.33, 0, 0.33, 0.46), true, 5);
    pen.shape(facing(BACK + 0.3, u, 0.5)(pillow), [colors.lamp, colors.door, colors.lime][i % 3], 0.9);
    pen.line(facing(BACK + 0.31, u, 0.5)(ring(0, 0.23, 0.12, 4).concat([[0.12, 0.23]])), 0.6);
  });
};

/** The colour of one pane now. The change runs from window to window. */
const tint = (glass: Glass, color: 0 | 1 | 2, place: number) => {
  const part = Math.min(1, Math.max(0, glass.part * 2.2 - place * 0.28));
  return blend(sets[glass.before].colors[color], sets[glass.now].colors[color], part * part * (3 - 2 * part));
};

export const glassRoom = (pen: Pen, colors: Palette, time: number, look: number, glass: Glass) =>
  pen.inside(GLASS, () => {
    const dark = colors === night;
    const settled = glass.part >= 1 ? glass.now : time;
    pen.once('glass room', colors, EYE, () => empty(pen, colors));
    pen.once('panes', settled, EYE, () =>
      windows.forEach((onto, i) => {
        for (const { shape, color } of panes) pen.wash(onto(shape), tint(glass, color, i), 0);
      })
    );
    pen.once('lead', colors, EYE, () => lead(pen));
    pen.once('light on the floor', settled, EYE, () =>
      [-1.65, 0, 1.65].forEach((u, i) => {
        for (const { shape, color } of panes)
          pen.wash(land(u)(shape), thin(tint(glass, color, i), dark ? 0.4 : 0.62), 0);
      })
    );
    pen.once('seat', colors, EYE, () => seat(pen, colors));
    // Beams from the windows down to the floor
    [-1.65, 0, 1.65].forEach((u, i) => {
      const breath = 0.2 + 0.05 * Math.sin(time * 0.8 + i * 1.9);
      const [a, b] = [tint(glass, 0, i), tint(glass, 2, i)];
      const [near, far] = land(u)([
        [-WIDTH, PEAK - 0.2],
        [WIDTH, PEAK - 0.2],
      ]);
      pen.wash(
        [[u - WIDTH, PEAK - 0.3, BACK + 0.05], [u + WIDTH, PEAK - 0.3, BACK + 0.05], far, near],
        [thin(b, breath), thin(b, breath), thin(a, 0), thin(a, 0)],
        0
      );
      pen.glow([u, 2.6, BACK + 0.3], 1.7, thin(b, dark ? 0.3 : 0.22));
    });
    // Dust in the light
    for (let i = 0; i < 26; i++) {
      const [x, y] = [((i * 0.731) % 1) * 4.6 - 2.1, 0.3 + ((i * 0.417 + time * 0.012) % 1) * 2.6];
      const z = BACK + 1 + ((i * 0.293) % 1) * 2.6;
      pen.glow([x + Math.sin(time * 0.4 + i) * 0.12, y, z], 0.035, thin('#fff6d8', 0.5 + 0.4 * Math.sin(time + i)));
    }
    cat(pen, colors, time + 6, look, [1.62, 0.46, BACK + 0.62]);
  });
