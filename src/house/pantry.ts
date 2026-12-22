import { cat } from './cat';
import { dice, type Pen, type Point, thin } from './pen';
import { box, crate, DEEP, facing, floor, leaf, type Palette, ring, shadow, side } from './shapes';

type Fill = 'leaf' | 'leafLight' | 'orange' | 'lamp' | 'wood' | 'pink' | 'plum' | 'red';
const kinds: readonly (readonly [name: string, fill: Fill])[] = [
  ['green olives', 'leafLight'],
  ['apricot jam', 'orange'],
  ['stuffed aubergines', 'plum'],
  ['pickled turnips', 'pink'],
  ['honey', 'lamp'],
  ['dried mint', 'leaf'],
  ['walnuts', 'wood'],
  ['tomato paste', 'red'],
];
const random = dice(77);
const BACK = DEEP - 3.85;
const LEVELS = [0.5, 1.08, 1.66, 2.24];

/** Every jar has a fixed place on the shelves, so finding one is quick. */
export const jars = LEVELS.flatMap((level, row) =>
  Array.from({ length: 6 }, (_, column) => {
    const [name, fill] = kinds[(row * 3 + column) % kinds.length];
    return { name, fill, x: 2.78 + column * 0.49, y: level, tall: 0.34 + random() * 0.1, wide: 0.15 + random() * 0.03 };
  })
);
export const jarMiddle = (index: number): Point => [jars[index].x, jars[index].y + 0.2, BACK + 0.36];

const jar = (pen: Pen, colors: Palette, index: number, out: number) => {
  const { x, y, tall, wide, fill } = jars[index];
  const at = facing(BACK + 0.36 + out * 0.55, x, y + 0.03 + Math.sin(out * Math.PI) * 0.14);
  const neck = wide * 0.72;
  pen.shape(
    at([
      [-wide, 0],
      [wide, 0],
      [wide, tall * 0.72],
      [neck, tall * 0.86],
      [-neck, tall * 0.86],
      [-wide, tall * 0.72],
    ]),
    colors[fill],
    0.8
  );
  pen.shape(at(box(-neck - 0.02, tall * 0.86, neck + 0.02, tall)), index % 3 ? colors.lime : colors.door, 0.7);
  pen.shape(at(box(-wide * 0.6, tall * 0.2, wide * 0.6, tall * 0.55)), colors.jasmine, 0.5);
  for (const v of [0.3, 0.42])
    pen.line(
      at([
        [-wide * 0.4, tall * v],
        [wide * (0.1 + ((index * 7) % 4) * 0.1), tall * v],
      ]),
      0.5
    );
  pen.line(
    at([
      [-wide * 0.82, tall * 0.16],
      [-wide * 0.82, tall * 0.62],
    ]),
    1.1,
    colors.jasmine
  );
};

const EYE: Point = [4, 1.75, DEEP];

const room = (pen: Pen, colors: Palette) => {
  const back = facing(BACK);
  const [left, right] = [2.3, 5.75];
  pen.wash(back(box(left, 0, right, 5)), colors.apricot, 0);
  for (const x of [left, right]) {
    pen.shape(side(x)(box(BACK, 0, DEEP, 5)), colors.plasterDark, 0.8);
    for (let z = BACK + 0.2; z < DEEP; z += 0.34)
      pen.line(
        side(x)([
          [z, 0.05],
          [z + 0.2, 1.1],
        ]),
        0.45
      );
  }
  pen.wash(floor(box(left, BACK, right, DEEP)), colors.floorDark, 0);
  for (let z = BACK + 0.6; z < DEEP; z += 0.6)
    pen.line(
      floor([
        [left, z],
        [right, z],
      ]),
      0.5
    );
  // Garlic and herbs hang from a beam
  pen.shape(facing(BACK + 0.5)(box(left, 3.02, right, 3.16)), colors.wood, 0.8);
  const herbs = facing(BACK + 0.52);
  for (let i = 0; i < 6; i++) {
    const u = 2.75 + i * 0.52;
    pen.line(
      herbs([
        [u, 3.02],
        [u, 2.9],
      ]),
      0.6
    );
    for (let k = 0; k < 6; k++)
      leaf(pen, herbs, u, 2.92 - k * 0.012, 0.15, -1.57 + (k - 2.5) * 0.24, i % 2 ? colors.leaf : colors.leafLight);
  }
  for (const x of [left, right])
    shadow(pen, colors, side(x)([[BACK, 0], [BACK, 5], [BACK + 1.4, 5], [BACK + 1.4, 0]]), 0.35); // prettier-ignore
  shadow(pen, colors, back([[left, 5], [right, 5], [right, 2.2], [left, 2.2]]), 0.35); // prettier-ignore
  // The sun comes in through the door
  const [warm, gone] = [thin('#fff3be', 0.55), thin('#fff3be', 0)];
  pen.wash(floor([[3.5, DEEP], [4.5, DEEP], [4.2, BACK + 0.6], [2.9, BACK + 0.6]], 0.004), [warm, warm, gone, gone], 0); // prettier-ignore
  LEVELS.forEach((level) => {
    // The shelf throws a shadow on the wall below it
    shadow(pen, colors, back([[2.45, level], [5.6, level], [5.6, level - 0.34], [2.45, level - 0.34]]), 0.42); // prettier-ignore
    pen.shape(floor(box(2.45, BACK, 5.6, BACK + 0.5), level), colors.wood, 0.7);
    pen.shape(facing(BACK + 0.5)(box(2.45, level - 0.06, 5.6, level + 0.01)), colors.wood, 0.9);
  });
};

/** Sacks of rice and lentils, and a wooden box of apricots. */
const sacks = (pen: Pen, colors: Palette) => {
  for (const [x, z, size, inside] of [
    [5.28, BACK + 1, 1, colors.lamp],
    [4.72, BACK + 1.15, 0.8, colors.orange],
  ] as const) {
    const at = facing(z, x, 0, size);
    pen.wash(floor(ring(x, z, 0.36 * size, 12, 0.6), 0.005), thin(colors.shadow, 0.3), 0);
    pen.shape(
      at([
        [-0.27, 0],
        [0.27, 0],
        [0.32, 0.22],
        [0.24, 0.5],
        [-0.24, 0.5],
        [-0.32, 0.22],
      ]),
      colors.floor,
      1
    );
    pen.shape(floor(ring(x, z - 0.02, 0.27 * size, 12, 0.6), 0.5 * size), colors.floor, 1);
    pen.wash(floor(ring(x, z - 0.02, 0.2 * size, 12, 0.6), 0.51 * size), inside, 0);
    pen.line(
      at([
        [-0.1, 0.42],
        [-0.14, 0.2],
        [-0.1, 0.06],
      ]),
      0.6
    );
  }
  crate(pen, [2.5, 0, BACK + 0.7], [3.05, 0.24, BACK + 1.15], colors.wood, colors.basalt, 0.9);
  for (let i = 0; i < 10; i++)
    pen.shape(
      facing(BACK + 0.8 + Math.floor(i / 5) * 0.2)(ring(2.58 + (i % 5) * 0.1, 0.27, 0.06, 9)),
      i % 3 ? colors.orange : colors.lamp,
      0.6
    );
};

/** Which jar was asked for, how far it has come forward, and where to put its name. */
export type Wanted = { chosen: number; out: number; label: (spot: { x: number; y: number }, name: string) => void };

/** A cool room full of jars. */
export const pantry = (pen: Pen, colors: Palette, time: number, look: number, { chosen, out, label }: Wanted) => {
  pen.once('pantry', colors, EYE, () => room(pen, colors));
  jars.forEach((_, i) => {
    if (i !== chosen) pen.once(`jar ${i}`, colors, EYE, () => jar(pen, colors, i, 0));
  });
  pen.once('sacks', colors, EYE, () => sacks(pen, colors));
  cat(pen, colors, time + 2, look, [3.45, 0, BACK + 1.1]);
  if (chosen < 0) return;
  const { x, y, tall, name } = jars[chosen];
  pen.glow([x, y + 0.2, BACK + 0.4 + out * 0.55], 0.75, thin(colors.lamp, out * 0.75));
  jar(pen, colors, chosen, out);
  const spot = pen.spot([x, y + tall + 0.1, BACK + 0.36 + out * 0.55]);
  if (spot && out > 0.7) label(spot, name);
};
