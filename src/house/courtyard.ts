import { cat } from './cat';
import { curve, dice, type Pen, type Point } from './pen';
import { basin } from './pool';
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
  ring,
  side,
  stripes,
  WIDE,
} from './shapes';

export const PANTRY = { left: 3.5, right: 4.5 };
const WORKSHOP = { left: -4.5, right: -3.5 };

/** What stands behind the openings in the far wall. */
export type Rooms = {
  guest: () => void;
  pantry: () => void;
  workshop: () => void;
  /** How far each door is open, from 0 to 1. */
  doors: { pantry: number; workshop: number };
};

/** Everything behind the door except the water. */
export const courtyard = (pen: Pen, colors: Palette, time: number, look: number, rooms: Rooms) => {
  const back = facing(DEEP);
  const random = dice(11);
  if (pen.camera.at[1] < 3.2) pen.wash(facing(DEEP - 9)(box(-60, -9, 60, 60)), colors.sky, 0);

  // Rooms show only through their openings, unless the visitor has already stepped inside.
  const { context } = pen;
  const mouth = arch(0, 0, 2.15, 3.1, 4.9);
  const through = (opening: readonly Flat[], draw: () => void) => {
    context.save();
    if (pen.camera.at[2] > DEEP + 0.2) {
      context.beginPath();
      pen.path(back(opening));
      context.clip();
    }
    draw();
    context.restore();
  };

  through(mouth, () => {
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

    rooms.guest();
  });
  through(box(PANTRY.left, 0, PANTRY.right, 2.3), rooms.pantry);
  through(box(WORKSHOP.left, 0, WORKSHOP.right, 2.3), rooms.workshop);

  // The far wall, with the arch and the pantry door cut out of it
  context.save();
  context.beginPath();
  pen.path(back(box(-WIDE, 0, WIDE, HIGH)));
  pen.path(back([...mouth].reverse()));
  for (const { left, right } of [PANTRY, WORKSHOP]) pen.path(back(box(left, 0, right, 2.3)));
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
  // Each door swings into its room, on the hinge away from the guest room
  const doors = [
    { hinge: PANTRY.right, way: -1, open: rooms.doors.pantry, frame: PANTRY },
    { hinge: WORKSHOP.left, way: 1, open: rooms.doors.workshop, frame: WORKSHOP },
  ];
  for (const { hinge, way, open, frame } of doors) {
    pen.line(back([...box(frame.left, 0, frame.right, 2.3), [frame.left, 0]]), 1.1);
    const swing: Onto = (points) =>
      points.map(([u, v]): Point => [hinge + way * u * Math.cos(open * 1.9), v, DEEP - u * Math.sin(open * 1.9)]);
    pen.shape(swing(box(0, 0, 1, 2.3)), colors.wood, 0.9);
    pen.line(
      swing([
        [0.5, 0],
        [0.5, 2.3],
      ]),
      0.6
    );
    for (const v of [0.3, 1.9])
      pen.line(
        swing([
          [0, v],
          [1, v],
        ]),
        0.6
      );
    pen.shape(swing(ring(0.88, 1.1, 0.04, 7)), colors.lamp, 0.6);
  }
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
    light.addColorStop(0, `rgb(255 205 100 / ${0.52 + 0.06 * Math.sin(time * 5) + 0.04 * Math.sin(time * 13)})`);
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
  cat(pen, colors, time, look, [2.45, 0, -6.15]);
};
