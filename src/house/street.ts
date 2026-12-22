import { arch, box, facing, floor, leaf, type Flat, type Onto, type Palette, ring } from './shapes';
import { curve, dice, type Pen, type Point } from './pen';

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
