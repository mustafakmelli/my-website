import { type Pen, type Point } from './pen';
import { type Flat, facing, floor, flower, type Palette, ring } from './shapes';
import { insidePool, type Water } from './water';

export const POOL = { x: 0, z: -7.2, radius: 1.75, level: 0.52 };

const eight = (radius: number): Flat[] =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = ((i + 0.5) / 8) * Math.PI * 2;
    return [POOL.x + Math.cos(angle) * radius * 1.0824, POOL.z + Math.sin(angle) * radius * 1.0824];
  });

export const basin = (pen: Pen, colors: Palette) => {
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
