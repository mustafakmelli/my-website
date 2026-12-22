import { curve, dice, type Pen, type Point, thin } from './pen';

export type Palette = Record<
  | 'ink'
  | 'sky'
  | 'plaster'
  | 'plasterDark'
  | 'street'
  | 'door'
  | 'basalt'
  | 'lime'
  | 'apricot'
  | 'floor'
  | 'floorDark'
  | 'shade'
  | 'leaf'
  | 'leafLight'
  | 'orange'
  | 'water'
  | 'waterInk'
  | 'jasmine'
  | 'wood'
  | 'lamp'
  | 'pink'
  | 'plum'
  | 'red'
  | 'copper'
  | 'shadow',
  string
>;

export const day: Palette = {
  ink: '#1f2440',
  sky: '#bfe3f2',
  plaster: '#f2b48c',
  plasterDark: '#e39c74',
  street: '#c9c3cf',
  door: '#2f7f86',
  basalt: '#3a3d55',
  lime: '#fffdf8',
  apricot: '#f3b083',
  floor: '#f6ead9',
  floorDark: '#e8c7ae',
  shade: '#8d86a8',
  leaf: '#3f8a57',
  leafLight: '#79b45c',
  orange: '#f57c1f',
  water: '#4fb3d3',
  waterInk: '#15486f',
  jasmine: '#ffffff',
  wood: '#a8653f',
  lamp: '#ffd35c',
  pink: '#e8578f',
  plum: '#7a3f78',
  red: '#c9463a',
  copper: '#d9824a',
  shadow: '#2b2a5c',
};

export const night: Palette = {
  ink: '#0c1026',
  sky: '#141a3d',
  plaster: '#5a4a78',
  plasterDark: '#4c3d69',
  street: '#322f55',
  door: '#2a6c80',
  basalt: '#20233f',
  lime: '#8f8db4',
  apricot: '#7d5f86',
  floor: '#66638f',
  floorDark: '#544f7c',
  shade: '#393765',
  leaf: '#28604f',
  leafLight: '#3f7d5c',
  orange: '#f0852f',
  water: '#24648f',
  waterInk: '#c3ecff',
  jasmine: '#ffffff',
  wood: '#5e3f4e',
  lamp: '#ffd766',
  pink: '#b8487f',
  plum: '#54325f',
  red: '#94384a',
  copper: '#b06a4c',
  shadow: '#0a0c24',
};

export const WIDE = 5.2; // half the width of the courtyard
export const DEEP = -13; // its far wall
export const HIGH = 6.4;

export type Flat = readonly [number, number];
export const facing =
  (z: number, x = 0, y = 0, size = 1) =>
  (points: readonly Flat[]) =>
    points.map(([u, v]): Point => [x + u * size, y + v * size, z]);
export const side = (x: number) => (points: readonly Flat[]) => points.map(([u, v]): Point => [x, v, u]);
export const floor = (points: readonly Flat[], y = 0) => points.map(([u, v]): Point => [u, y, v]);
export const box = (left: number, bottom: number, right: number, top: number): Flat[] => [
  [left, bottom],
  [right, bottom],
  [right, top],
  [left, top],
];
/** A pointed arch, from the left foot over the top to the right foot. */
export const arch = (middle: number, bottom: number, half: number, spring: number, top: number): Flat[] => {
  const rise = curve([
    [middle - half, spring],
    [middle - half * 0.9, spring + (top - spring) * 0.5],
    [middle - half * 0.5, spring + (top - spring) * 0.84],
    [middle, top],
  ]);
  const fall = rise.map(([u, v]): Flat => [2 * middle - u, v]).reverse();
  return [[middle - half, bottom], ...rise, ...fall.slice(1), [middle + half, bottom]];
};
export const ring = (x: number, y: number, radius: number, count = 12, squash = 1): Flat[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * squash];
  });
export type Onto = (points: readonly Flat[]) => Point[];

/** Stone in rows: dark basalt, pale limestone and a warm one between them, as builders in Damascus lay it. */
export const stripes = (pen: Pen, colors: Palette, onto: Onto, from: number, to: number, top: number, seed: number) => {
  const random = dice(seed);
  const tall = 0.42;
  for (let row = 0; row * tall < top - 0.01; row++) {
    const [low, high] = [row * tall, Math.min(top, (row + 1) * tall)];
    const color = [colors.basalt, colors.lime, colors.apricot, colors.lime][row % 4];
    pen.wash(onto(box(from, low, to, high)), color, 1);
    pen.line(
      onto([
        [from, high],
        [(from + to) / 2, high],
        [to, high],
      ]),
      0.6
    );
    for (let at = from + random() * 1.1; at < to; at += 0.75 + random() * 0.7)
      if (row % 4)
        pen.line(
          onto([
            [at, low + 0.03],
            [at + 0.01, high - 0.03],
          ]),
          0.5
        );
  }
};

export const hatch = (pen: Pen, onto: Onto, [left, bottom, right, top]: number[], gap: number, width = 0.5) => {
  const lean = (top - bottom) * 0.45;
  for (let at = left; at < right; at += gap)
    pen.line(
      onto([
        [at, bottom],
        [Math.min(right, at + lean), top],
      ]),
      width
    );
};

export const flower = (pen: Pen, onto: Onto, x: number, y: number, size: number, color: string, turn = 0) => {
  for (let i = 0; i < 5; i++) {
    const angle = turn + (i / 5) * Math.PI * 2;
    const [cx, cy] = [Math.cos(angle), Math.sin(angle)];
    const petal = curve(
      [
        [x, y],
        [x + (cx * 0.6 - cy * 0.3) * size, y + (cy * 0.6 + cx * 0.3) * size],
        [x + cx * size, y + cy * size],
        [x + (cx * 0.6 + cy * 0.3) * size, y + (cy * 0.6 - cx * 0.3) * size],
      ],
      true,
      3
    );
    pen.wash(onto(petal), color, 0);
    pen.line(onto(petal), 0.35);
  }
};

export const leaf = (pen: Pen, onto: Onto, x: number, y: number, long: number, angle: number, color: string) => {
  const [c, s] = [Math.cos(angle) * long, Math.sin(angle) * long];
  const blade: Flat[] = [
    [x, y],
    [x + c * 0.5 - s * 0.26, y + s * 0.5 + c * 0.26],
    [x + c, y + s],
    [x + c * 0.5 + s * 0.26, y + s * 0.5 - c * 0.26],
  ];
  pen.wash(onto(blade), color, 1);
  pen.line(
    onto([
      [x, y],
      [x + c, y + s],
    ]),
    0.45
  );
  pen.line(onto([blade[0], blade[1], blade[2]]), 0.45);
};

/** A soft shadow: strong along the first edge and gone at the opposite one. */
export const shadow = (pen: Pen, colors: Palette, [a, b, c, d]: readonly Point[], strong = 0.35) => {
  const [dark, clear] = [thin(colors.shadow, strong), thin(colors.shadow, 0)];
  pen.wash([a, b, c, d], [dark, dark, clear, clear], 0);
};

/** Leaves in a pot. */
export const plant = (pen: Pen, colors: Palette, [x, y, z]: Point, size: number, pot: string, bloom?: string) => {
  const at = facing(z, x, y, size);
  const random = dice(Math.round(x * 91 + z * 17 + size * 53));
  pen.shape(
    at([
      [-0.17, 0],
      [0.17, 0],
      [0.23, 0.36],
      [-0.23, 0.36],
    ]),
    pot,
    0.8
  );
  pen.shape(at(box(-0.26, 0.34, 0.26, 0.42)), pot, 0.7);
  pen.sway = 0.012;
  for (let i = 0; i < 34; i++) {
    const [angle, far] = [0.15 + random() * 2.85, random() * 0.42];
    const [u, v] = [Math.cos(angle) * far, 0.44 + Math.sin(angle) * far];
    leaf(pen, at, u, v, 0.2, angle + random() - 0.5, i % 3 ? colors.leaf : colors.leafLight);
    if (bloom && i % 5 === 0) flower(pen, at, u, v + 0.1, 0.085, bloom, random() * 6);
  }
  pen.sway = 0;
};

/** A box standing on the floor, seen from the street side and a little from above. */
export const crate = (
  pen: Pen,
  [left, bottom, back]: Point,
  [right, top, front]: Point,
  color: string,
  lid = color,
  width = 0.8
) => {
  const at = pen.eye;
  if (at[0] < left) pen.shape(side(left)(box(back, bottom, front, top)), color, width);
  if (at[0] > right) pen.shape(side(right)(box(back, bottom, front, top)), color, width);
  if (at[1] > top) pen.shape(floor(box(left, back, right, front), top), lid, width);
  pen.shape(facing(front)(box(left, bottom, right, top)), color, width);
};
