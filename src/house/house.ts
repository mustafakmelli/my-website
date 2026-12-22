import { curve, dice, type Pen, type Point } from './pen';
import { insidePool, type Water } from './water';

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
  | 'lamp',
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
};

const WIDE = 5.2; // half the width of the courtyard
const DEEP = -13; // its far wall
const HIGH = 6.4;
export const POOL = { x: 0, z: -7.2, radius: 1.75, level: 0.52 };

type Flat = readonly [number, number];
const facing =
  (z: number, x = 0, y = 0, size = 1) =>
  (points: readonly Flat[]) =>
    points.map(([u, v]): Point => [x + u * size, y + v * size, z]);
const side = (x: number) => (points: readonly Flat[]) => points.map(([u, v]): Point => [x, v, u]);
const floor = (points: readonly Flat[], y = 0) => points.map(([u, v]): Point => [u, y, v]);
const box = (left: number, bottom: number, right: number, top: number): Flat[] => [
  [left, bottom],
  [right, bottom],
  [right, top],
  [left, top],
];
/** A pointed arch, from the left foot over the top to the right foot. */
const arch = (middle: number, bottom: number, half: number, spring: number, top: number): Flat[] => {
  const rise = curve([
    [middle - half, spring],
    [middle - half * 0.9, spring + (top - spring) * 0.5],
    [middle - half * 0.5, spring + (top - spring) * 0.84],
    [middle, top],
  ]);
  const fall = rise.map(([u, v]): Flat => [2 * middle - u, v]).reverse();
  return [[middle - half, bottom], ...rise, ...fall.slice(1), [middle + half, bottom]];
};
const ring = (x: number, y: number, radius: number, count = 12, squash = 1): Flat[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * squash];
  });
const eight = (radius: number): Flat[] =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    return [POOL.x + Math.cos(angle) * radius * 1.0824, POOL.z + Math.sin(angle) * radius * 1.0824];
  });

type Onto = (points: readonly Flat[]) => Point[];

/** Stone in rows: dark basalt, pale limestone and a warm one between them, as builders in Damascus lay it. */
const stripes = (pen: Pen, colors: Palette, onto: Onto, from: number, to: number, top: number, seed: number) => {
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

const hatch = (pen: Pen, onto: Onto, [left, bottom, right, top]: number[], gap: number, width = 0.5) => {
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

const flower = (pen: Pen, onto: Onto, x: number, y: number, size: number, color: string, turn = 0) => {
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

const leaf = (pen: Pen, onto: Onto, x: number, y: number, long: number, angle: number, color: string) => {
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

/** The wall and the door that the street sees. */
export const street = (pen: Pen, colors: Palette, open: number) => {
  const wall = facing(0);
  const { context } = pen;
  const doorway = arch(0, 0, 0.98, 2.1, 2.95);
  context.fillStyle = colors.plaster;
  context.beginPath();
  pen.path(wall(box(-14, 0, 14, 9)));
  pen.path(wall([...doorway].reverse()));
  context.fill('evenodd');

  const random = dice(5);
  // Patches where the plaster has worn away
  for (const [x, y, size] of [
    [3.4, 3.1, 0.8],
    [2.35, 1.2, 0.5],
    [-2.5, 0.95, 0.6],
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
    if (Math.abs(u) > 1.7)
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

  // Two leaves that swing inward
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

  // Cables, as on every old street
  pen.shape(wall(box(2.5, 4.05, 2.72, 4.4)), colors.basalt, 0.8);
  for (const [height, sag] of [
    [4.15, 0.5],
    [4.24, 0.36],
    [4.32, 0.62],
  ])
    pen.line(
      wall(
        curve([
          [2.6, height],
          [4.4, height - sag],
          [6.6, height + 0.35],
          [9, height - sag * 0.4],
          [13, height + 0.6],
        ])
      ),
      0.8
    );
  // Herbs in old oil tins
  for (const [x, size, tin] of [
    [1.95, 1, colors.door],
    [2.5, 0.8, colors.lamp],
  ] as const) {
    const near = facing(0.45, x, 0, size);
    pen.shape(near(box(-0.2, 0, 0.2, 0.46)), tin, 0.9);
    pen.line(
      near([
        [-0.2, 0.36],
        [0.2, 0.36],
      ]),
      0.5
    );
    pen.shape(near(ring(0, 0.2, 0.1, 9)), colors.lime, 0.5);
    for (let i = 0; i < 26; i++) {
      const angle = 0.3 + random() * 2.5;
      const far = random() * 0.34;
      leaf(
        pen,
        near,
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
      [-14, 0],
      [14, 0],
      [14, 9],
      [-14, 9],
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

/** Everything behind the door except the water. */
export const courtyard = (pen: Pen, colors: Palette, time: number, look: number) => {
  const back = facing(DEEP);
  const random = dice(11);
  pen.wash(facing(DEEP - 4)(box(-30, -2, 30, 40)), colors.sky, 0);

  // The iwan: a room with one side open to the courtyard
  const inside = facing(DEEP - 3);
  pen.wash(inside(box(-2.6, 0, 2.6, 6)), colors.shade, 0);
  stripes(pen, colors, inside, -2.4, 2.4, 1.7, 3);
  hatch(pen, inside, [-2.4, 1.8, 2.4, 4.6], 0.16, 0.45);
  pen.shape(inside(arch(0, 1.95, 0.55, 2.6, 3.3)), colors.lamp, 0.8);
  for (const u of [-0.28, 0, 0.28])
    pen.line(
      inside([
        [u, 1.95],
        [u, 3.05],
      ]),
      0.5
    );
  pen.line(
    inside([
      [-0.55, 2.5],
      [0.55, 2.5],
    ]),
    0.5
  );
  pen.wash(
    floor(
      [
        [-2.3, DEEP],
        [2.3, DEEP],
        [2.3, DEEP - 3],
        [-2.3, DEEP - 3],
      ],
      0.3
    ),
    colors.floorDark,
    0
  );
  pen.shape(back(box(-2.15, 0, 2.15, 0.3)), colors.lime, 0.9);
  for (const way of [-1, 1]) pen.shape(side(way * 2.15)(box(DEEP - 3, 0.3, DEEP, 5)), colors.shade, 0.7);
  // A long low seat with cushions
  pen.shape(facing(DEEP - 2.2)(box(-2, 0.3, 2, 0.85)), colors.door, 0.9);
  for (let u = -1.95; u < 1.9; u += 0.8)
    pen.shape(facing(DEEP - 2.3)(box(u, 0.85, u + 0.7, 1.35)), u < 0 ? colors.apricot : colors.lime, 0.7);

  // The far wall, with the arch cut out of it
  const mouth = arch(0, 0, 2.15, 3.1, 4.9);
  const { context } = pen;
  context.save();
  context.beginPath();
  pen.path(back(box(-WIDE, 0, WIDE, HIGH)));
  pen.path(back([...mouth].reverse()));
  context.clip('evenodd');
  pen.wash(back(box(-WIDE, 0, WIDE, HIGH)), colors.plaster, 0);
  stripes(pen, colors, back, -WIDE, WIDE, 4.2, 21);
  context.restore();
  const [low, high] = [mouth.slice(1, -1), arch(0, 0, 2.55, 3.15, 5.45).slice(1, -1)];
  for (let i = 0; i < low.length - 1; i += 2) {
    const end = Math.min(i + 2, low.length - 1);
    pen.shape(
      back([...low.slice(i, end + 1), ...high.slice(i, end + 1).reverse()]),
      (i / 2) % 2 ? colors.basalt : colors.lime,
      0.7
    );
  }
  pen.line(back(mouth), 1.2);
  pen.shape(back(box(3.5, 0, 4.5, 2.3)), colors.wood, 0.9);
  pen.line(
    back([
      [4, 0],
      [4, 2.3],
    ]),
    0.7
  );
  for (const u of [-4, 4]) {
    pen.shape(back(arch(u, 2.9, 0.42, 3.5, 3.95)), colors.shade, 0.8);
    pen.shape(back(box(u - 0.45, 4.7, u + 0.45, 5.8)), colors.shade, 0.8);
    for (const v of [4.95, 5.2, 5.45])
      pen.line(
        back([
          [u - 0.45, v],
          [u + 0.45, v],
        ]),
        0.45
      );
  }
  pen.line(
    back([
      [-WIDE, HIGH],
      [WIDE, HIGH],
    ]),
    1.3
  );

  // Side walls
  for (const way of [-1, 1]) {
    const onto = side(way * WIDE);
    pen.wash(onto(box(DEEP, 0, 0, HIGH)), way < 0 ? colors.plasterDark : colors.plaster, 0);
    stripes(pen, colors, onto, DEEP, 0, 3.36, 40 + way);
    for (const z of [-10.6, -7.3, -4]) {
      pen.shape(onto(arch(z, 1, 0.62, 2.1, 2.85)), colors.shade, 0.9);
      pen.line(
        onto([
          [z, 1],
          [z, 2.8],
        ]),
        0.6
      );
      for (const v of [1.4, 1.8, 2.2])
        pen.line(
          onto([
            [z - 0.6, v],
            [z + 0.6, v],
          ]),
          0.4
        );
      pen.shape(onto(box(z - 0.5, 4.1, z + 0.5, 5.4)), colors.wood, 0.8);
      for (let v = 4.25; v < 5.4; v += 0.18)
        pen.line(
          onto([
            [z - 0.5, v],
            [z + 0.5, v],
          ]),
          0.4
        );
    }
    pen.line(
      onto([
        [DEEP, HIGH],
        [DEEP / 2, HIGH],
        [0, HIGH],
      ]),
      1.3
    );
    pen.line(
      onto([
        [DEEP, 0],
        [DEEP, HIGH],
      ]),
      1
    );
  }

  // Floor tiles
  pen.wash(
    floor([
      [-WIDE, 0],
      [WIDE, 0],
      [WIDE, DEEP],
      [-WIDE, DEEP],
    ]),
    colors.floor,
    0
  );
  for (let row = 0; row < 13; row++)
    for (let column = 0; column < 10; column++) {
      const [x, z] = [-WIDE + 0.52 + column * 1.04, -0.5 - row];
      if ((row + column) % 2)
        pen.wash(
          floor([
            [x, z - 0.36],
            [x + 0.36, z],
            [x, z + 0.36],
            [x - 0.36, z],
          ]),
          colors.floorDark,
          1
        );
    }
  for (let column = 1; column < 10; column++)
    pen.line(
      floor([
        [-WIDE + column * 1.04, 0],
        [-WIDE + column * 1.04, DEEP / 2],
        [-WIDE + column * 1.04, DEEP],
      ]),
      0.4
    );
  for (let row = 1; row < 13; row++)
    pen.line(
      floor([
        [-WIDE, -row],
        [0, -row],
        [WIDE, -row],
      ]),
      0.4
    );
  // Shade on the left, where the sun does not reach
  for (let z = DEEP; z < 0; z += 0.24)
    pen.line(
      floor([
        [-WIDE, z],
        [-WIDE + 1.5 + Math.sin(z * 2) * 0.12, z + 0.5],
      ]),
      0.5
    );

  // Jasmine on the right wall
  const right = side(WIDE - 0.06);
  for (const [foot, tall] of [
    [-9, 5.4],
    [-5.6, 4.9],
  ]) {
    const stem = curve([
      [foot, 0],
      [foot + 0.2, 1.4],
      [foot - 0.2, 2.8],
      [foot + 0.4, 4],
      [foot + 0.1, tall],
    ]);
    pen.line(right(stem), 1.4);
    for (let i = 0; i < 190; i++) {
      const spot = stem[Math.floor((0.2 + random() * 0.8) * (stem.length - 1))];
      const wide = 0.25 + spot[1] * 0.13;
      const [u, v] = [spot[0] + (random() - 0.5) * wide * 2, spot[1] + (random() - 0.5) * 0.9];
      leaf(pen, right, u, v, 0.27, random() * 6.3, i % 3 ? colors.leaf : colors.leafLight);
      if (i % 4 === 0) flower(pen, right, u, v, 0.13, colors.jasmine, random() * 6);
    }
  }

  // Bitter orange tree
  const tree = facing(-9.6, -3.35);
  pen.shape(tree(box(-0.62, 0, 0.62, 0.42)), colors.lime, 0.9);
  pen.shape(
    tree(
      curve(
        [
          [-0.13, 0.4],
          [-0.09, 1.3],
          [-0.2, 2.2],
          [0.05, 2.3],
          [0.24, 2.2],
          [0.12, 1.2],
          [0.15, 0.4],
        ],
        false,
        3
      )
    ),
    colors.wood,
    0.9
  );
  for (const [x, y, size] of [
    [-0.6, 2.7, 0.75],
    [0.65, 2.75, 0.8],
    [0, 3.35, 0.95],
    [0, 2.6, 0.7],
  ])
    pen.wash(
      tree(
        curve(
          ring(x, y, size, 9).map(([u, v]): Flat => [u + random() * 0.18, v + random() * 0.18]),
          true,
          3
        )
      ),
      colors.leaf,
      3
    );
  for (let i = 0; i < 170; i++) {
    const [angle, far] = [random() * 6.3, Math.sqrt(random()) * 1.3];
    const sway = Math.sin(time * 0.9 + angle) * 0.02;
    leaf(
      pen,
      tree,
      Math.cos(angle) * far + sway,
      2.95 + Math.sin(angle) * far * 0.85,
      0.28,
      random() * 6.3,
      i % 3 ? colors.leafLight : colors.leaf
    );
  }
  for (const [x, y] of [
    [-0.8, 2.6],
    [-0.3, 3.2],
    [0.35, 2.7],
    [0.85, 3],
    [0.1, 3.8],
    [-0.7, 3.4],
    [0.65, 3.6],
    [-0.1, 2.4],
  ]) {
    pen.shape(tree(ring(x, y, 0.13, 9)), colors.orange, 0.8);
    pen.line(
      tree([
        [x - 0.05, y + 0.06],
        [x + 0.02, y + 0.08],
      ]),
      0.5,
      colors.lime
    );
  }

  // The lamp in the arch
  const lamp = facing(DEEP + 0.2);
  pen.line(
    lamp([
      [0, 4.9],
      [0, 3.95],
    ]),
    0.7
  );
  pen.shape(
    lamp([
      [-0.24, 3.4],
      [0, 3.1],
      [0.24, 3.4],
      [0.2, 3.72],
      [0, 3.95],
      [-0.2, 3.72],
    ]),
    colors.lamp,
    1
  );
  pen.line(
    lamp([
      [-0.24, 3.4],
      [0.24, 3.4],
    ]),
    0.6
  );

  const glow = pen.spot([0, 3.5, DEEP + 0.2]);
  if (glow && colors === night) {
    const reach = glow.scale * 4.5;
    const light = context.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, reach);
    light.addColorStop(0, 'rgb(255 205 100 / 0.6)');
    light.addColorStop(1, 'rgb(255 205 100 / 0)');
    context.fillStyle = light;
    context.fillRect(glow.x - reach, glow.y - reach, reach * 2, reach * 2);
  }

  // A table with work left open on it
  const legs = facing(-8.6, 3.1);
  for (const u of [-0.45, 0.45])
    pen.line(
      legs([
        [u, 0],
        [u * 0.8, 0.72],
      ]),
      1.2
    );
  pen.shape(
    [
      [2.5, 0.74, -8.4],
      [3.7, 0.74, -8.4],
      [3.6, 0.74, -9.1],
      [2.6, 0.74, -9.1],
    ],
    colors.wood,
    1
  );
  pen.shape(
    [
      [2.75, 0.77, -8.55],
      [3.3, 0.77, -8.55],
      [3.3, 0.77, -8.85],
      [2.75, 0.77, -8.85],
    ],
    colors.lime,
    0.7
  );
  pen.shape(
    [
      [2.75, 0.78, -8.86],
      [3.3, 0.78, -8.86],
      [3.32, 1.16, -8.98],
      [2.73, 1.16, -8.98],
    ],
    colors.basalt,
    0.8
  );
  for (let i = 0; i < 4; i++)
    pen.line(
      [
        [2.8, 1.08 - i * 0.07, -8.95],
        [2.95 + ((i * 7) % 4) * 0.07, 1.08 - i * 0.07, -8.95],
      ],
      0.6,
      colors.lamp
    );
  const cup = facing(-8.55, 3.48, 0.75);
  pen.shape(cup(box(-0.05, 0, 0.05, 0.09)), colors.lime, 0.6);
  for (const u of [-0.02, 0.03])
    pen.line(
      cup(
        curve([
          [u, 0.13],
          [u + 0.03 * Math.sin(time * 1.3), 0.2],
          [u - 0.03, 0.28],
          [u + 0.02, 0.36],
        ])
      ),
      0.5
    );

  basin(pen, colors);
  cat(pen, colors, time, look);
};

const basin = (pen: Pen, colors: Palette) => {
  const outer = eight(POOL.radius + 0.22);
  outer.forEach(([x, z], i) => {
    const [nextX, nextZ] = outer[(i + 1) % 8];
    // Only the sides that face the visitor
    if ((z + nextZ) / 2 < POOL.z + 0.3) return;
    const panel = (low: number, high: number): Point[] => [
      [x, low, z],
      [nextX, low, nextZ],
      [nextX, high, nextZ],
      [x, high, z],
    ];
    pen.shape(panel(0, 0.2), colors.basalt, 0.7);
    pen.shape(panel(0.2, 0.42), colors.apricot, 0.7);
    pen.shape(panel(0.42, 0.62), colors.lime, 0.9);
  });
  pen.shape(floor(outer, 0.62), colors.lime, 1.1);
  pen.wash(floor(eight(POOL.radius), 0.62), colors.shade, 0);
};

/** A cat that sits by the pool. Its eyes and tail move. */
const cat = (pen: Pen, colors: Palette, time: number, look: number) => {
  const at = facing(-6.15, 2.45, 0, 0.72);
  const tail = Math.sin(time * 1.4) * 0.1;
  pen.line(
    at(
      curve([
        [0.24, 0.06],
        [0.5, 0.03],
        [0.68, 0.12],
        [0.7 + tail, 0.34],
        [0.6 + tail * 1.6, 0.48],
      ])
    ),
    4.2,
    colors.basalt
  );
  const body = curve(
    [
      [-0.2, 0],
      [-0.24, 0.3],
      [-0.16, 0.6],
      [0.02, 0.68],
      [0.2, 0.52],
      [0.32, 0.2],
      [0.28, 0],
      [0.05, -0.02],
    ],
    true,
    5
  );
  pen.shape(at(body), colors.lime, 1.1);
  pen.wash(
    at(
      curve(
        [
          [0.06, 0.62],
          [0.2, 0.5],
          [0.31, 0.2],
          [0.27, 0.02],
          [0.14, 0.12],
          [0.1, 0.4],
        ],
        true,
        4
      )
    ),
    colors.basalt,
    0
  );
  pen.line(
    at([
      [-0.1, 0.01],
      [-0.09, 0.26],
    ]),
    0.8
  );
  pen.line(
    at([
      [0.02, 0.01],
      [0.01, 0.2],
    ]),
    0.8
  );
  const turn = look * 0.05;
  const face = facing(-6.14, 2.45 + (turn - 0.06) * 0.72, 0.56, 0.72);
  pen.shape(
    face([
      [-0.2, 0.14],
      [-0.2, 0.42],
      [-0.06, 0.29],
    ]),
    colors.lime,
    0.9
  );
  pen.shape(
    face([
      [0.2, 0.14],
      [0.2, 0.42],
      [0.06, 0.29],
    ]),
    colors.basalt,
    0.9
  );
  pen.shape(
    face(
      curve(
        [
          [-0.22, 0.1],
          [-0.17, 0.25],
          [0, 0.3],
          [0.17, 0.25],
          [0.22, 0.1],
          [0.12, -0.04],
          [-0.12, -0.04],
        ],
        true,
        4
      )
    ),
    colors.lime,
    1
  );
  pen.wash(
    face(
      curve(
        [
          [0.03, 0.29],
          [0.17, 0.24],
          [0.21, 0.1],
          [0.08, 0.1],
        ],
        true,
        4
      )
    ),
    colors.basalt,
    0
  );
  const blink = time % 5 < 0.16;
  for (const u of [-0.09, 0.09]) {
    if (blink)
      pen.line(
        face([
          [u - 0.035, 0.13],
          [u + 0.035, 0.13],
        ]),
        0.9
      );
    else {
      pen.shape(face(ring(u, 0.13, 0.045, 8)), colors.lamp, 0.5);
      pen.wash(face(ring(u + turn * 0.4, 0.13, 0.022, 6, 1.6)), colors.ink, 0);
    }
  }
  pen.line(
    face([
      [-0.03, 0.05],
      [0, 0.03],
      [0.03, 0.05],
    ]),
    0.8
  );
  for (const way of [-1, 1])
    for (const v of [0.02, 0.06])
      pen.line(
        face([
          [way * 0.08, v + 0.01],
          [way * 0.3, v * 2 - 0.02],
        ]),
        0.4
      );
};

export type Petal = { u: number; v: number; turn: number; du: number; dv: number };

/** The water: each ink line is a row of the simulated surface. */
export const surface = (pen: Pen, colors: Palette, water: Water, petals: readonly Petal[], time: number) => {
  const { context } = pen;
  const lift = 0.3;
  const place = (u: number, v: number, extra = 0): Point => [
    POOL.x + u * POOL.radius,
    POOL.level + water.height(u, v) * lift + extra,
    POOL.z + v * POOL.radius,
  ];
  context.save();
  context.beginPath();
  pen.path(floor(eight(POOL.radius), 0.62));
  context.clip();
  pen.wash(floor(eight(POOL.radius + 0.1), POOL.level), colors.water, 0);
  const rows = 30;
  for (let row = 0; row <= rows; row++) {
    const v = -0.97 + (row / rows) * 1.94;
    const wide = Math.min(0.97, 0.98 * Math.SQRT2 - Math.abs(v));
    const points: Point[] = [];
    for (let i = 0; i <= 44; i++) points.push(place(-wide + (i / 44) * wide * 2, v));
    pen.line(points, 0.62, colors.waterInk);
    // Light catches the side of a wave
    let glint: Point[] = [];
    for (let i = 0; i <= 44; i++) {
      const u = -wide + (i / 44) * wide * 2;
      if (water.slope(u, v)[1] > 0.035) glint.push(place(u, v + 0.02));
      else {
        if (glint.length > 1) pen.line(glint, 1.5, colors.jasmine);
        glint = [];
      }
    }
    if (glint.length > 1) pen.line(glint, 1.5, colors.jasmine);
  }
  for (const petal of petals) {
    const [x, y, z] = place(petal.u, petal.v, 0.03);
    flower(pen, (points) => points.map(([u, v]): Point => [x + u, y, z + v]), 0, 0, 0.13, colors.jasmine, petal.turn);
    pen.wash(floor(ring(x, z, 0.03, 6), y), colors.lamp, 0);
  }
  context.restore();

  // The fountain in the middle
  const stand = facing(POOL.z);
  pen.shape(
    stand([
      [-0.09, 0.5],
      [-0.05, 0.95],
      [-0.34, 1.12],
      [0.34, 1.12],
      [0.05, 0.95],
      [0.09, 0.5],
    ]),
    colors.lime,
    0.9
  );
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const [cx, cz] = [Math.cos(angle), Math.sin(angle)];
    const reach = 0.62 + Math.sin(time * 3 + i * 2) * 0.03;
    const drop = (part: number): Point => [
      POOL.x + cx * reach * part,
      1.12 + part * 1.5 - part * part * 2.1,
      POOL.z + cz * reach * part,
    ];
    pen.line([0, 0.2, 0.4, 0.6, 0.8, 1].map(drop), 0.8, colors.waterInk);
    const falling = (time * 1.4 + i * 0.37) % 1;
    pen.line([drop(falling), drop(Math.min(1, falling + 0.08))], 2.2, colors.jasmine);
  }
};

export const drift = (petals: Petal[], water: Water, seconds: number) => {
  for (const petal of petals) {
    const [su, sv] = water.slope(petal.u, petal.v);
    // Waves push the flowers, and the fountain turns them slowly around the pool.
    petal.du += (-su * 2.4 - petal.v * 0.012) * seconds * 8;
    petal.dv += (-sv * 2.4 + petal.u * 0.012) * seconds * 8;
    const slow = Math.exp(-seconds * 1.1);
    petal.du *= slow;
    petal.dv *= slow;
    const [u, v] = [petal.u + petal.du * seconds, petal.v + petal.dv * seconds];
    if (insidePool(u * 1.09, v * 1.09)) [petal.u, petal.v] = [u, v];
    else [petal.du, petal.dv] = [-petal.du * 0.6 - petal.u * 0.05, -petal.dv * 0.6 - petal.v * 0.05];
    petal.turn += (petal.du - petal.dv) * seconds * 2 + seconds * 0.04;
  }
};
