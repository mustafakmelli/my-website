import { cat } from './cat';
import { dice, type Pen, type Point } from './pen';
import { box, DEEP, facing, floor, leaf, type Palette, side } from './shapes';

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
const extra = { pink: '#e8578f', plum: '#6d3b74', red: '#cf3f32' };

const random = dice(77);
const BACK = DEEP - 3.3;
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
  const color = fill in extra ? extra[fill as keyof typeof extra] : colors[fill as keyof Palette];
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
    color,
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

/** A cool room full of jars. `chosen` is the jar that was asked for, and `out` is how far it has come forward. */
export const pantry = (pen: Pen, colors: Palette, time: number, look: number, chosen: number, out: number) => {
  const back = facing(BACK);
  const [left, right] = [2.3, 5.75];
  pen.wash(back(box(left, 0, right, 3.4)), colors.apricot, 0);
  for (const x of [left, right]) {
    pen.shape(side(x)(box(BACK, 0, DEEP, 3.4)), colors.plasterDark, 0.8);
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
  LEVELS.forEach((level, row) => {
    // The shelf throws a shadow on the wall below it
    pen.wash(back(box(2.45, level - 0.16, 5.6, level)), colors.plasterDark, 0);
    pen.shape(floor(box(2.45, BACK, 5.6, BACK + 0.5), level), colors.wood, 0.7);
    pen.shape(facing(BACK + 0.5)(box(2.45, level - 0.06, 5.6, level + 0.01)), colors.wood, 0.9);
    for (let i = row * 6; i < row * 6 + 6; i++) if (i !== chosen) jar(pen, colors, i, 0);
  });
  cat(pen, colors, time + 2, look, [3.3, 0, BACK + 1.1]);
  if (chosen < 0) return;
  jar(pen, colors, chosen, out);
  const spot = pen.spot([jars[chosen].x, jars[chosen].y + jars[chosen].tall + 0.13, BACK + 0.36 + out * 0.55]);
  if (!spot || out < 0.7) return;
  // Its name, on a paper tag
  const { context } = pen;
  const size = Math.max(spot.scale * 0.095, 15 * (devicePixelRatio || 1));
  context.font = `700 ${size}px 'Shantell Sans Variable', sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const half = context.measureText(jars[chosen].name).width / 2 + size * 0.6;
  // Keep the whole tag on the screen
  const x = Math.min(context.canvas.width - half - 8, Math.max(half + 8, spot.x));
  context.fillStyle = colors.ink;
  context.fillRect(x - half - 2, spot.y - size * 1.52, half * 2 + 4, size * 1.9 + 4);
  context.fillStyle = '#ffffff';
  context.fillRect(x - half, spot.y - size * 1.5, half * 2, size * 1.9);
  context.fillStyle = '#1f2440';
  context.fillText(jars[chosen].name, x, spot.y - size * 0.5);
};
