import { cat } from './cat';
import { GLASS } from './glass';
import { KITCHEN } from './kitchen';
import { curve, dice, type Pen, type Point, type Room, thin } from './pen';
import { basin, POOL } from './pool';
import {
  arch,
  box,
  DEEP,
  facing,
  type Flat,
  floor,
  flower,
  hatch,
  HIGH,
  leaf,
  night,
  type Onto,
  type Palette,
  plant,
  ring,
  shadow,
  side,
  stripes,
  WIDE,
} from './shapes';

const PANTRY = { left: 3.5, right: 4.5 };
const WORKSHOP = { left: -4.5, right: -3.5 };
const FAR: Room = { at: [0, 0, DEEP], turn: 0 };
const EYE: Point = [0, 1.9, -3];
const DOOR = 2.3;
const back = facing(DEEP);
const mouth = arch(0, 0, 2.15, 3.1, 4.9);

export type RoomName = 'guest' | 'pantry' | 'workshop' | 'kitchen' | 'glass';
export type Rooms = {
  /** What stands behind each opening. */
  draw: Record<RoomName, () => void>;
  /** How far each door is open, from 0 to 1. */
  doors: Record<Exclude<RoomName, 'guest'>, number>;
};

const opening = (room: Room, left: number, right: number): Point[] => {
  const [cos, sin] = [Math.cos(room.turn), Math.sin(room.turn)];
  return box(left, 0, right, DOOR).map(([u, v]): Point => [room.at[0] + u * cos, v, room.at[2] + u * sin]);
};
const openings: Record<RoomName, Point[]> = {
  guest: back(mouth),
  pantry: opening(FAR, PANTRY.left, PANTRY.right),
  workshop: opening(FAR, WORKSHOP.left, WORKSHOP.right),
  kitchen: opening(KITCHEN, -0.5, 0.5),
  glass: opening(GLASS, -0.5, 0.5),
};

/** Everything behind the street door except the water. */
export const courtyard = (pen: Pen, colors: Palette, time: number, look: number, rooms: Rooms) => {
  const { at } = pen.camera;
  const entered: Record<RoomName, boolean> = {
    guest: at[2] < DEEP + 0.2,
    pantry: at[2] < DEEP + 0.2,
    workshop: at[2] < DEEP + 0.2,
    kitchen: at[0] > WIDE - 0.2,
    glass: at[0] < 0.2 - WIDE,
  };
  // Rooms show only through their openings, unless the visitor has already stepped inside.
  for (const name of Object.keys(openings) as RoomName[]) {
    if (name !== 'guest' && !rooms.doors[name]) continue;
    const draw = () => {
      if (name === 'guest') pen.once('iwan', colors, [0, 2.2, DEEP + 1], () => iwan(pen, colors));
      rooms.draw[name]();
    };
    if (entered[name]) draw();
    else pen.within([openings[name]], draw);
  }
  // Inside a side room, the courtyard is behind the visitor
  if (Math.abs(at[0]) > WIDE + 0.1) return;
  pen.within(Object.values(openings), () => pen.once('walls', colors, EYE, () => walls(pen, colors)), false);
  pen.once('floor', colors, EYE, () => ground(pen, colors));
  door(pen, colors, FAR, PANTRY.right, -1, rooms.doors.pantry);
  door(pen, colors, FAR, WORKSHOP.left, 1, rooms.doors.workshop);
  door(pen, colors, KITCHEN, 0.5, -1, rooms.doors.kitchen);
  door(pen, colors, GLASS, -0.5, 1, rooms.doors.glass);
  pen.once('courtyard', colors, EYE, () => things(pen, colors));
  // The lamps in the arch and on the walls
  const flame = 0.05 * Math.sin(time * 5) + 0.04 * Math.sin(time * 13);
  const dark = colors === night;
  pen.glow([0, 3.5, DEEP + 0.2], dark ? 4.6 : 1.4, thin(colors.lamp, (dark ? 0.62 : 0.4) + flame));
  for (const [x, z] of LAMPS) pen.glow([x, 3.02, z], dark ? 2.2 : 0.7, thin(colors.lamp, (dark ? 0.55 : 0.4) + flame));
  steam(pen, time);
  if (at[2] > -6.15) cat(pen, colors, time, look, [2.45, 0, -6.15]);
};

/** Lamps on wires over the courtyard. */
const LAMPS = [
  [-2.6, -5.2],
  [2.9, -6.6],
  [-1.5, -11],
  [3.4, -11.2],
] as const;

const steam = (pen: Pen, time: number) => {
  const cup = facing(-8.55, 3.48, 0.75);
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
};

/** Each door swings into its room. */
const door = (pen: Pen, colors: Palette, room: Room, hinge: number, way: 1 | -1, open: number) =>
  pen.inside(room, () => {
    const at = facing(0);
    const [left, right] = way > 0 ? [hinge, hinge + 1] : [hinge - 1, hinge];
    for (const [u, w] of [
      [left - 0.12, 0.12],
      [right, 0.12],
    ])
      pen.shape(at(box(u, 0, u + w, DOOR + 0.12)), colors.lime, 0.8);
    pen.shape(at(box(left, DOOR, right, DOOR + 0.12)), colors.lime, 0.8);
    const swing: Onto = (points) =>
      points.map(([u, v]): Point => [hinge + way * u * Math.cos(open * 1.9), v, -u * Math.sin(open * 1.9)]);
    pen.shape(swing(box(0, 0, 1, DOOR)), colors.wood, 0.9);
    for (const [low, high] of [
      [0.18, 1],
      [1.18, 2.1],
    ]) {
      pen.shape(swing(box(0.14, low, 0.86, high)), colors.copper, 0.7);
      pen.shape(swing(ring(0.5, (low + high) / 2, 0.26, 4)), colors.door, 0.7);
    }
    pen.shape(swing(ring(0.92, 1.1, 0.035, 7)), colors.lamp, 0.6);
  });

const iwan = (pen: Pen, colors: Palette) => {
  // The iwan: a room with one side open to the courtyard
  const inside = facing(DEEP - 3);
  pen.wash(inside(box(-2.6, 0, 2.6, 9)), colors.shade, 0);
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
  for (const way of [-1, 1]) pen.shape(side(way * 2.15)(box(DEEP - 3, 0.3, DEEP, 9)), colors.shade, 0.7);
  // A long low seat with cushions
  pen.shape(facing(DEEP - 2.2)(box(-2, 0.3, 2, 0.85)), colors.door, 0.9);
  for (let u = -1.95; u < 1.9; u += 0.8)
    pen.shape(facing(DEEP - 2.3)(box(u, 0.85, u + 0.7, 1.35)), u < 0 ? colors.apricot : colors.lime, 0.7);
};

const walls = (pen: Pen, colors: Palette) => {
  pen.wash(back(box(-WIDE, 0, WIDE, HIGH)), colors.plaster, 0);
  stripes(pen, colors, back, -WIDE, WIDE, 4.2, 21);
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
    // The sun reaches the right wall and the top of the left one
    pen.wash(
      onto(way > 0 ? [[DEEP, 0], [0, 0], [0, 1.2], [DEEP, 3.9]] : [[DEEP, 0], [0, 0], [0, HIGH], [DEEP, 5.2]]), // prettier-ignore
      thin(colors.shadow, way > 0 ? 0.13 : 0.24),
      0
    );
    shadow(pen, colors, onto([[DEEP, 0], [DEEP, HIGH], [DEEP + 2, HIGH], [DEEP + 2, 0]]), 0.22); // prettier-ignore
    for (const z of [-10.6, -7.3]) {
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
};

const ground = (pen: Pen, colors: Palette) => {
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
  // Soft shade where the walls meet the floor, under the pool and under the tree
  shadow(pen, colors, floor([[-WIDE, DEEP], [WIDE, DEEP], [WIDE, DEEP + 1.6], [-WIDE, DEEP + 1.6]], 0.004), 0.3); // prettier-ignore
  shadow(pen, colors, floor([[WIDE, 0], [WIDE, DEEP], [WIDE - 1, DEEP], [WIDE - 1, 0]], 0.004), 0.2); // prettier-ignore
  shadow(pen, colors, floor([[-WIDE, 0], [-WIDE, DEEP], [-WIDE + 2.6, DEEP], [-WIDE + 2.6, 0]], 0.004), 0.4); // prettier-ignore
  pen.wash(floor(ring(POOL.x + 0.35, POOL.z + 0.12, 2.35, 22), 0.006), thin(colors.shadow, 0.2), 0);
  const random = dice(63);
  for (let i = 0; i < 46; i++) {
    const [angle, far] = [random() * 6.3, Math.sqrt(random()) * 1.7];
    const [x, z] = [-2.5 + Math.cos(angle) * far, -9 + Math.sin(angle) * far * 0.9];
    pen.wash(floor(ring(x, z, 0.12 + random() * 0.24, 7, 0.8), 0.007), thin(colors.shadow, 0.11), 0);
  }
};

const things = (pen: Pen, colors: Palette) => {
  const random = dice(11);
  // Jasmine on the right wall
  const right = side(WIDE - 0.06);
  for (const [foot, tall] of [
    [-9, 5.4],
    [-6.15, 4.9],
  ]) {
    const stem = curve([
      [foot, 0],
      [foot + 0.2, 1.4],
      [foot - 0.2, 2.8],
      [foot + 0.4, 4],
      [foot + 0.1, tall],
    ]);
    pen.line(right(stem), 1.4);
    pen.sway = 0.02;
    for (let i = 0; i < 190; i++) {
      const spot = stem[Math.floor((0.2 + random() * 0.8) * (stem.length - 1))];
      const wide = 0.25 + spot[1] * 0.13;
      const [u, v] = [spot[0] + (random() - 0.5) * wide * 2, spot[1] + (random() - 0.5) * 0.9];
      leaf(pen, right, u, v, 0.27, random() * 6.3, i % 3 ? colors.leaf : colors.leafLight);
      if (i % 4 === 0) flower(pen, right, u, v, 0.13, colors.jasmine, random() * 6);
    }
  }

  pen.sway = 0;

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
  pen.sway = 0.03;
  for (let i = 0; i < 230; i++) {
    const [angle, far] = [random() * 6.3, Math.sqrt(random()) * 1.52];
    leaf(
      pen,
      tree,
      Math.cos(angle) * far,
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

  pen.sway = 0;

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

  // Smaller lamps hang on wires from wall to wall
  for (const [x, z] of LAMPS) {
    const on = facing(z);
    pen.line(
      on(
        curve([
          [-WIDE, 4.7],
          [x, 3.5],
          [WIDE, 4.6],
        ])
      ),
      0.5
    );
    pen.line(
      on([
        [x, 3.5],
        [x, 3.2],
      ]),
      0.7
    );
    pen.shape(
      on([
        [x - 0.13, 3.06],
        [x, 2.84],
        [x + 0.13, 3.06],
        [x, 3.24],
      ]),
      colors.lamp,
      0.9
    );
  }
  shadow(pen, colors, floor([[2.4, -8.3], [3.9, -8.3], [4.1, -9.2], [2.6, -9.2]], 0.006), 0.3); // prettier-ignore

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

  // Pots with flowers stand along the walls
  for (const [x, z, size, jar, bloom] of [
    [4.75, -12.2, 1.25, colors.door, colors.red],
    [-4.75, -11.9, 1.3, colors.copper, colors.pink],
    [-2.7, -12.5, 1.1, colors.lime, colors.red],
    [2.7, -12.5, 1.1, colors.lime, colors.pink],
    [-4.8, -8.4, 1.2, colors.lamp, colors.red],
    [4.75, -7.2, 1.15, colors.copper, colors.lime],
    [-4.75, -5.9, 1.35, colors.door, colors.pink],
    [4.7, -2.6, 1.2, colors.lamp, colors.red],
    [-4.7, -2.5, 1.25, colors.copper, undefined],
  ] as const)
    // Those near a side door turn to whoever walks through it
    pen.inside({ at: [x, 0, z], turn: z > -9 ? Math.sign(x) * 0.75 : 0 }, () =>
      plant(pen, colors, [0, 0, 0], size, jar, bloom)
    );
  basin(pen, colors);
};
