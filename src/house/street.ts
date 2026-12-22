import { curve, dice, type Pen, type Point, thin } from './pen';
import {
  arch,
  box,
  type Flat,
  facing,
  floor,
  flower,
  leaf,
  type Onto,
  type Palette,
  plant,
  ring,
  shadow,
} from './shapes';

/** The wall and the door that the street sees. */
export const street = (pen: Pen, colors: Palette, open: number, time: number) => {
  pen.within([wall(doorway)], () => pen.once('street wall', colors, EYE, () => plain(pen, colors)), false);
  leaves(pen, colors, open);
  pen.once('street', colors, EYE, () => things(pen, colors));
  // The lamp beside the door
  pen.glow([-1.75, 2.62, 0.3], 1.5, thin(colors.lamp, 0.4 + 0.04 * Math.sin(time * 6)));
};

const EYE: Point = [0, 1.65, 6.6];
const wall = facing(0);
const doorway = arch(0, 0, 0.98, 2.1, 2.95);

const plain = (pen: Pen, colors: Palette) => {
  pen.wash(wall(box(-16, 0, 16, 9)), colors.plaster, 0);
  // Evening sun from the right, and shade under the roof
  pen.wash(wall([[-16, 0], [-3.4, 0], [-0.6, 9], [-16, 9]]), thin(colors.plasterDark, 0.55), 0); // prettier-ignore
  shadow(pen, colors, wall([[-16, 0], [16, 0], [16, 1.5], [-16, 1.5]]), 0.16); // prettier-ignore

  const random = dice(5);
  // Patches where the plaster has worn away
  for (const [x, y, size] of [
    [3.4, 3.1, 0.8],
    [2.35, 1.2, 0.5],
    [4.9, 4.4, 0.6],
    [5.8, 1.9, 0.9],
  ]) {
    const patch = curve(
      ring(x, y, size, 9, 0.55).map(([u, v]): Flat => [u + random() * 0.3, v + random() * 0.24]),
      true,
      3
    );
    pen.wash(wall(patch), colors.plasterDark, 0);
    pen.line(wall(patch.slice(0, 19)), 0.6);
    for (let i = 0; i < 3; i++) {
      const [u, v] = [x - size * 0.5 + random() * size * 0.7, y - 0.15 + random() * 0.3];
      pen.line(
        wall([
          [u, v],
          [u + 0.32, v + 0.01],
          [u + 0.32, v - 0.16],
        ]),
        0.5
      );
    }
  }
  for (let i = 0; i < 46; i++) {
    const [u, v] = [-9 + random() * 18, 0.4 + random() * 6];
    if (u > 1.7 || (u < -1.6 && (v < 0.9 || v > 5.6)))
      pen.line(
        wall([
          [u, v],
          [u + 0.08 + random() * 0.14, v + random() * 0.05],
        ]),
        0.5
      );
  }
  // Basalt at the foot of the wall
  for (let u = -9.6; u < 9.6; u += 0.8) {
    if (Math.abs(u + 0.4) < 1.35) continue;
    pen.shape(wall(box(u, 0, u + 0.77, 0.46)), colors.basalt, 0.7);
  }

  // The stone frame around the door
  const outer = arch(0, 0, 1.36, 2.16, 3.42);
  for (let i = 0; i < 5; i++)
    for (const way of [-1, 1]) {
      const block = box(way * 0.98, i * 0.43, way * 1.36, (i + 1) * 0.43 - 0.01);
      pen.shape(wall(block), i % 2 ? colors.lime : colors.basalt, 0.7);
    }
  const [inner, rim] = [doorway.slice(1, -1), outer.slice(1, -1)];
  for (let i = 0; i < inner.length - 1; i += 3) {
    const end = Math.min(i + 3, inner.length - 1);
    const block = [...inner.slice(i, end + 1), ...rim.slice(i, end + 1).reverse()];
    pen.shape(wall(block), (i / 3) % 2 ? colors.basalt : colors.lime, 0.8);
  }
  pen.line(wall(doorway), 1.3);
};

/** What stands and hangs in front of the wall. */
const things = (pen: Pen, colors: Palette) => {
  const random = dice(8);
  // The lamp on its iron arm
  const iron = facing(0.3);
  pen.line(
    [
      [-1.75, 3.05, 0],
      [-1.75, 3.05, 0.3],
    ],
    1.4
  );
  pen.line(
    iron([
      [-1.75, 3.05],
      [-1.75, 2.84],
    ]),
    1
  );
  pen.shape(
    iron([
      [-1.87, 2.72],
      [-1.84, 2.45],
      [-1.66, 2.45],
      [-1.63, 2.72],
      [-1.75, 2.86],
    ]),
    colors.lamp,
    1
  );
  pen.line(
    iron([
      [-1.75, 2.45],
      [-1.75, 2.72],
    ]),
    0.6
  );
  // Bougainvillea climbs over the door
  const near = facing(0.12);
  const stem = curve([
    [1.72, 0],
    [1.62, 1.2],
    [1.78, 2.4],
    [1.35, 3.35],
    [0.3, 3.85],
    [-0.9, 3.8],
  ]);
  pen.line(near(stem), 2.2, colors.wood);
  const crown = stem.slice(8);
  const under = crown.map(([u, v]): Flat => [u + 0.1, v - 0.5]).reverse();
  pen.wash(near([...crown, ...under]), thin(colors.shadow, 0.16), 6);
  pen.sway = 0.02;
  for (let i = 0; i < 330; i++) {
    const part = 0.3 + random() * 0.7;
    const [u, v] = stem[Math.floor(part * (stem.length - 1))];
    const wide = 0.2 + part * 0.36;
    const [x, y] = [u + (random() - 0.5) * wide * 2, v + (random() - 0.45) * wide * 1.6];
    if (i % 5 < 2) leaf(pen, near, x, y, 0.2, random() * 6.3, i % 2 ? colors.leaf : colors.leafLight);
    else flower(pen, near, x, y, 0.1 + random() * 0.05, i % 4 ? colors.pink : colors.plum, random() * 6);
  }
  pen.sway = 0;
  bicycle(pen, colors);
  // Herbs in old oil tins
  for (const [x, size, tin] of [
    [-1.75, 1, colors.door],
    [-2.3, 0.8, colors.lamp],
  ] as const) {
    const tins = facing(0.45, x, 0, size);
    pen.shape(tins(box(-0.2, 0, 0.2, 0.46)), tin, 0.9);
    pen.line(
      tins([
        [-0.2, 0.36],
        [0.2, 0.36],
      ]),
      0.5
    );
    pen.shape(tins(ring(0, 0.2, 0.1, 9)), colors.lime, 0.5);
    for (let i = 0; i < 26; i++) {
      const angle = 0.3 + random() * 2.5;
      const far = random() * 0.34;
      leaf(
        pen,
        tins,
        Math.cos(angle) * far,
        0.5 + Math.sin(angle) * far,
        0.17,
        angle,
        i % 3 ? colors.leaf : colors.leafLight
      );
    }
  }
  // The street
  pen.wash(
    floor([
      [-16, 0],
      [16, 0],
      [16, 9],
      [-16, 9],
    ]),
    colors.street,
    0
  );
  pen.wash(
    floor(
      [
        [-1.36, 0],
        [1.36, 0],
        [1.36, 0.55],
        [-1.36, 0.55],
      ],
      0.02
    ),
    colors.lime,
    0
  );
  pen.line(
    floor(
      [
        [-1.36, 0],
        [-1.36, 0.55],
        [1.36, 0.55],
        [1.36, 0],
      ],
      0.02
    ),
    1
  );
  pen.line(
    floor([
      [-14, 0],
      [-1.4, 0],
    ]),
    1.2
  );
  pen.line(
    floor([
      [1.4, 0],
      [14, 0],
    ]),
    1.2
  );
  for (let row = 0; row < 7; row++)
    for (let u = -9 + (row % 2) * 0.5; u < 9; u += 1.05)
      if (random() > 0.35)
        pen.line(
          floor([
            [u, 0.8 + row * 0.62],
            [u + 0.7, 0.8 + row * 0.62],
            [u + 0.8, 1.05 + row * 0.62],
          ]),
          0.5
        );
};

/** Two door leaves that swing inward. */
const leaves = (pen: Pen, colors: Palette, open: number) => {
  const swing = open * 1.75;
  for (const way of [-1, 1]) {
    const hinge = way * 0.98;
    const onto: Onto = (points) =>
      points.map(([u, v]): Point => {
        const reach = 0.98 - Math.abs(u);
        return [hinge - way * reach * Math.cos(swing), v, -reach * Math.sin(swing)];
      });
    const half = doorway.slice(0, Math.ceil(doorway.length / 2)).map(([u, v]): Flat => [way * Math.abs(u), v]);
    const leafShape: Flat[] = [...half, [0, 0]];
    pen.shape(onto(leafShape), colors.door, 1.2);
    for (const u of [0.2, 0.4, 0.6, 0.8])
      pen.line(
        onto([
          [way * u, 0.05],
          [way * u, 2.75 - u * u * 0.85],
        ]),
        0.55
      );
    for (const v of [0.32, 1.02, 1.92]) {
      pen.shape(onto(box(way * 0.05, v, way * 0.94, v + 0.13)), colors.basalt, 0.6);
      for (const u of [0.14, 0.32, 0.5, 0.68, 0.86])
        pen.shape(onto(ring(way * u, v + 0.065, 0.03, 6)), colors.lamp, 0.4);
    }
    // The knocker
    pen.line(onto([...ring(way * 0.16, 1.42, 0.085, 10), [way * 0.16 + 0.085, 1.42]]), 1.3, colors.lamp);
    pen.shape(onto(ring(way * 0.16, 1.52, 0.035, 7)), colors.lamp, 0.6);
  }
};

/** Somebody has leaned a bicycle against the wall. */
const bicycle = (pen: Pen, colors: Palette) => {
  const at = facing(0.34, -3.45, 0);
  const wheels: Flat[] = [
    [-0.56, 0.36],
    [0.56, 0.36],
  ];
  pen.wash(floor([[-4.25, 0.1], [-2.55, 0.1], [-2.25, 0.8], [-4.05, 0.8]], 0.004), thin(colors.shadow, 0.18), 0); // prettier-ignore
  for (const [u, v] of wheels) {
    pen.line(at([...ring(u, v, 0.35, 26), [u + 0.35, v]]), 2.2);
    pen.line(at([...ring(u, v, 0.31, 22), [u + 0.31, v]]), 0.5);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI;
      const [c, s] = [Math.cos(angle) * 0.31, Math.sin(angle) * 0.31];
      pen.line(at([[u - c, v - s], [u + c, v + s]]), 0.35); // prettier-ignore
    }
  }
  const frame: Flat[][] = [
    [[-0.56, 0.36], [-0.05, 0.36], [0.36, 0.86], [-0.24, 0.86], [-0.05, 0.36]],
    [[-0.56, 0.36], [-0.24, 0.86], [-0.28, 1]],
    [[0.56, 0.36], [0.33, 0.98], [0.44, 1.08], [0.54, 1.04]],
  ]; // prettier-ignore
  for (const bar of frame) pen.line(at(bar), 3, colors.door);
  pen.shape(at([[-0.42, 1], [-0.14, 1.03], [-0.15, 1.07], [-0.42, 1.08]]), colors.wood, 0.9); // prettier-ignore
  // A basket with bread in front
  for (let i = 0; i < 3; i++)
    pen.shape(at(ring(0.55 + i * 0.09, 1.04 + (i % 2) * 0.04, 0.1, 10, 0.7)), colors.copper, 0.7);
  pen.shape(at([[0.44, 0.76], [0.74, 0.76], [0.8, 1.02], [0.39, 1.02]]), colors.lamp, 0.9); // prettier-ignore
  for (const u of [0.5, 0.58, 0.66]) pen.line(at([[u, 0.77], [u + 0.01, 1.01]]), 0.5); // prettier-ignore
  plant(pen, colors, [2.6, 0, 0.4], 1.5, colors.copper, colors.lime);
};
