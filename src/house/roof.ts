import { cat } from './cat';
import type { Flock } from './flock';
import { curve, dice, type Pen, type Point } from './pen';
import { box, crate, DEEP, facing, floor, leaf, night, type Palette, ring, WIDE } from './shapes';

const random = dice(2024);
/** The houses beyond the roof, furthest first. */
const houses = Array.from({ length: 13 }, (_, row) => {
  const z = -104 + row * 6.6;
  const reach = 14 + Math.abs(z) * 0.62;
  const found = [];
  for (let x = -reach; x < reach;) {
    const wide = 3 + random() * 4.5;
    const seed = Math.floor(random() * 1000);
    found.push({ x, z: z + random() * 2, wide, top: 3.6 + random() * 3.4 + (12 - row) * 0.12, seed });
    x += wide + (random() > 0.75 ? 1.6 : 0.15);
  }
  return found;
}).flat();

const mix = (from: string, to: string, part: number) => {
  const read = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const [a, b] = [read(from), read(to)];
  return `rgb(${a.map((value, i) => Math.round(value + (b[i] - value) * part)).join(' ')})`;
};

/** The city from above. `dusk` goes from 0 in the courtyard to 1 on the roof. */
export const roof = (pen: Pen, colors: Palette, time: number, look: number, dusk: number) => {
  const { context } = pen;
  const { width, height } = context.canvas;
  const dark = colors === night;
  const horizon = pen.spot([0, pen.camera.at[1], -400])?.y ?? height / 2;
  const sky = context.createLinearGradient(0, horizon - height * 0.75, 0, horizon);
  sky.addColorStop(0, dark ? colors.sky : mix(colors.sky, '#6d6bb0', dusk));
  sky.addColorStop(0.55, dark ? '#2b2a5c' : mix(colors.sky, '#f08a86', dusk));
  sky.addColorStop(1, dark ? '#5a3f72' : mix(colors.sky, '#ffd08a', dusk));
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  if (dark)
    for (let i = 0; i < 70; i++) {
      const [x, y] = [((i * 7919) % 1000) / 1000, ((i * 104729) % 1000) / 1000];
      const size = (1 + (i % 3)) * (height / 1100) * (0.8 + 0.4 * Math.sin(time * 1.5 + i));
      context.fillStyle = colors.jasmine;
      context.fillRect(x * width, y * horizon * 0.8, size, size);
    }
  else {
    const sun = pen.spot([-52, 21, -300]);
    if (sun) {
      context.fillStyle = '#fff1c4';
      context.beginPath();
      context.arc(sun.x, sun.y, sun.scale * 13, 0, 7);
      context.fill();
    }
  }

  // Mount Qasioun, with the lights of the houses that climb it
  const ridge = curve([
    [-260, 18],
    [-170, 26],
    [-110, 40],
    [-50, 52],
    [10, 47],
    [70, 58],
    [130, 44],
    [190, 30],
    [260, 22],
  ]);
  const mountain = facing(-230);
  pen.wash(mountain([[-260, -20], ...ridge, [260, -20]]), dark ? '#2c2852' : mix(colors.shade, '#a2688f', dusk), 0);
  pen.line(mountain(ridge), 1.1);
  for (let i = 0; i < 26; i++) {
    const u = -190 + i * 15.5;
    pen.line(
      mountain([
        [u, 12 + (i % 3) * 5],
        [u + 7, 19 + (i % 4) * 4],
      ]),
      0.5
    );
  }
  for (let i = 0; i < 110; i++) {
    const [u, v] = [-160 + ((i * 7919) % 320), 7 + ((i * 263) % 23)];
    pen.wash(mountain(box(u, v, u + 1.3, v + 1.3)), i / 110 < dusk ? colors.lamp : colors.lime, 0);
  }

  const paints = [colors.plaster, colors.lime, colors.apricot, colors.plasterDark, colors.floorDark];
  for (const { x, z, wide, top, seed } of houses) {
    const start = pen.spot([x, top, z]);
    const end = pen.spot([x + wide, top, z]);
    if (!start || !end || end.x < 0 || start.x > width) continue;
    const near = z > -62;
    const deep = z - 5;
    pen.wash(floor(box(x, deep, x + wide, z), top), colors.floor, 0);
    pen.shape(facing(z)(box(x, -4, x + wide, top)), paints[seed % 5], near ? 0.7 : 0.45);
    if (near)
      pen.line(
        facing(deep)([
          [x, top],
          [x + wide, top],
        ]),
        0.5
      );
    for (let u = x + 0.6; u < x + wide - 0.8; u += 1.35)
      for (const v of [top - 1.5, top - 3.4]) {
        const lit = ((Math.floor(u * 13) + seed) % 10) / 10 < dusk * 0.62;
        pen.wash(facing(z)(box(u, v, u + 0.55, v + 0.85)), lit ? colors.lamp : colors.shade, 0);
      }
    const on = facing(z - 1.5);
    if (seed % 7 === 0) {
      // A small dome, like those on the old bath houses
      const dome = ring(x + wide / 2, top, wide * 0.3, 20).slice(0, 11);
      pen.shape(on(dome), colors.lime, 0.6);
    } else if (seed % 5 === 1) {
      pen.line(
        on([
          [x + 1, top],
          [x + 1, top + 0.8],
        ]),
        0.7
      );
      pen.shape(on(ring(x + 1.15, top + 1, 0.42, 10, 0.85)), colors.lime, 0.6);
    } else if (seed % 5 === 2)
      crate(pen, [x + 0.6, top, z - 2.4], [x + 1.6, top + 0.9, z - 1.5], colors.door, colors.door, 0.6);
    else if (seed % 9 === 3)
      pen.shape(
        on([
          [x + wide - 0.3, top - 2],
          [x + wide + 0.5, top - 2],
          [x + wide + 0.1, top + 3],
        ]),
        colors.leaf,
        0.6
      );
  }

  // The roof the visitor stands on, and the tops of the walls around the courtyard
  for (const way of [-1, 1])
    pen.wash(
      floor(
        [
          [way * WIDE, 2],
          [way * 40, 2],
          [way * 40, DEEP],
          [way * WIDE, DEEP],
        ],
        6.4
      ),
      colors.floor,
      0
    );
  pen.wash(floor(box(-40, DEEP - 6.5, 40, DEEP), 6.4), colors.floor, 0);
  for (let z = DEEP - 6; z < DEEP; z += 1.1)
    pen.line(
      floor(
        [
          [-14, z],
          [0, z],
          [14, z],
        ],
        6.4
      ),
      0.5
    );
  for (let x = -13; x < 14; x += 1.3)
    pen.line(
      floor(
        [
          [x, DEEP - 6.5],
          [x, DEEP],
        ],
        6.4
      ),
      0.5
    );
  crate(pen, [-40, 6.4, DEEP - 6.7], [40, 6.95, DEEP - 6.4], colors.lime, colors.lime, 0.9);

  // The pigeon house
  const [left, base, front] = [2.2, 6.4, DEEP - 4.3];
  crate(pen, [left, base, front - 1.2], [left + 2.4, base + 1.5, front], colors.door, colors.wood, 1);
  const loft = facing(front + 0.01);
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++)
      pen.shape(loft(ring(left + 0.36 + i * 0.56, base + 0.42 + row * 0.62, 0.17, 9)), colors.basalt, 0.7);
  pen.shape(loft(box(left - 0.1, base + 0.7, left + 2.5, base + 0.77)), colors.wood, 0.7);
  for (const [u, v] of [
    [left + 0.7, base + 1.5],
    [left + 1.5, base + 1.5],
    [left + 1.9, base + 0.77],
  ] as const)
    resting(pen, colors, [u, v, front + 0.03]);
  // Water tank and washing line
  crate(pen, [-4.6, 6.4, DEEP - 5.6], [-3.3, 7.5, DEEP - 4.6], colors.lime, colors.lime, 0.9);
  const line = facing(DEEP - 4.6);
  for (const u of [-2.9, 1.3])
    pen.line(
      line([
        [u, 6.4],
        [u, 8.05],
      ]),
      1.2
    );
  pen.line(
    line(
      curve([
        [-2.9, 7.95],
        [-0.8, 7.75],
        [1.3, 7.95],
      ])
    ),
    0.7
  );
  const wind = Math.sin(time * 1.6) * 0.06;
  [colors.lime, colors.orange, colors.door, colors.apricot].forEach((color, i) => {
    const u = -2.55 + i * 0.94;
    pen.shape(
      line([
        [u, 7.86],
        [u + 0.66, 7.82],
        [u + 0.68 + wind, 7.02],
        [u + 0.04 + wind * 1.4, 7],
      ]),
      color,
      0.8
    );
  });
  for (const [x, size] of [
    [-1.7, 1],
    [-1.1, 0.75],
  ]) {
    const pot = facing(DEEP - 3.6, x, 6.4, size);
    pen.shape(pot(box(-0.2, 0, 0.2, 0.42)), size === 1 ? colors.lamp : colors.door, 0.8);
    for (let i = 0; i < 16; i++)
      leaf(
        pen,
        pot,
        ((i * 37) % 30) / 100 - 0.15,
        0.45,
        0.24,
        0.5 + ((i * 53) % 21) / 10,
        i % 3 ? colors.leaf : colors.leafLight
      );
  }
  cat(pen, colors, time + 3, look, [0.35, 6.4, DEEP - 3.5]);
};

const resting = (pen: Pen, colors: Palette, [x, y, z]: Point) => {
  const at = facing(z, x, y, 0.8);
  pen.shape(
    at(
      curve(
        [
          [-0.2, 0.1],
          [-0.05, 0.05],
          [0.1, 0.1],
          [0.14, 0.24],
          [0.1, 0.3],
          [0.04, 0.22],
          [-0.1, 0.2],
        ],
        true,
        3
      )
    ),
    colors.lime,
    0.7
  );
};

/** Each pigeon is a body and two wings. They catch the light on one side. */
export const pigeons = (pen: Pen, colors: Palette, flock: Flock) => {
  for (const { at, way, beat } of flock.birds) {
    const long = Math.hypot(way[0], way[2]) || 1;
    const [fx, fz] = [way[0] / long, way[2] / long];
    const go = (ahead: number, aside: number, up: number): Point => [
      at[0] + fx * ahead - fz * aside,
      at[1] + up + (way[1] / long) * ahead * 0.6,
      at[2] + fz * ahead + fx * aside,
    ];
    const flap = Math.sin(beat) * 0.34;
    for (const wing of [-1, 1]) {
      const shape = [
        go(0.15, 0, 0),
        go(0.14, wing * 0.24, flap * 0.7),
        go(-0.06, wing * 0.52, flap),
        go(-0.1, wing * 0.22, flap * 0.5),
        go(-0.16, 0, 0),
      ];
      pen.wash(shape, wing === 1 ? colors.jasmine : colors.lime, 0);
      pen.line(shape, 0.5);
    }
    pen.wash(
      [go(0.34, 0, 0.03), go(0.05, 0.08, 0), go(-0.36, 0.1, 0), go(-0.36, -0.1, 0), go(0.05, -0.08, 0)],
      colors.jasmine,
      0
    );
    pen.line([go(0.36, 0, 0.03), go(-0.36, 0, 0)], 1);
  }
};
