import { type Pen, type Point, blend, thin } from './pen';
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
export const surface = (
  pen: Pen,
  colors: Palette,
  water: Water,
  petals: readonly Petal[],
  fish: readonly Fish[],
  time: number
) => {
  const lift = 0.3;
  const place = (u: number, v: number, extra = 0): Point => [
    POOL.x + u * POOL.radius,
    POOL.level + water.height(u, v) * lift + extra,
    POOL.z + v * POOL.radius,
  ];
  pen.within([floor(eight(POOL.radius), 0.62)], () => {
    const [near, far] = [colors.water, blend(colors.water, colors.waterInk, colors.water === '#4fb3d3' ? 0.28 : 0.08)];
    const edge = eight(POOL.radius + 0.1);
    pen.wash(
      floor(edge, POOL.level),
      edge.map(([, z]) => (z > POOL.z ? near : far)),
      0
    );
    for (const one of fish) swim(pen, colors, one, time);
    const rows = 30;
    for (let row = 0; row <= rows; row++) {
      const v = -0.97 + (row / rows) * 1.94;
      const wide = Math.min(0.97, 0.98 * Math.SQRT2 - Math.abs(v));
      const points: Point[] = [];
      for (let i = 0; i <= 30; i++) points.push(place(-wide + (i / 30) * wide * 2, v));
      pen.line(points, 0.62, colors.waterInk);
      // Light catches the side of a wave
      let glint: Point[] = [];
      for (let i = 0; i <= 30; i++) {
        const u = -wide + (i / 30) * wide * 2;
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
  });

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

/** A fish swims where it likes, and away from a hand in the water. */
export type Fish = { u: number; v: number; way: number; speed: number; seed: number };
export const school = (count: number): Fish[] =>
  Array.from({ length: count }, (_, i) => ({
    u: Math.cos(i * 2.1) * 0.6,
    v: Math.sin(i * 2.1) * 0.6,
    way: i * 2.1 + 1.6,
    speed: 0.16,
    seed: i * 3.7,
  }));

export const swimOn = (fish: Fish[], seconds: number, time: number) => {
  for (const one of fish) {
    // Keep some water between two fish
    for (const other of fish) {
      const [du, dv] = [one.u - other.u, one.v - other.v];
      const gap = Math.hypot(du, dv);
      if (other === one || gap > 0.4 || !gap) continue;
      const away = Math.atan2(dv, du) - one.way;
      one.way += Math.atan2(Math.sin(away), Math.cos(away)) * (0.4 - gap) * 5 * seconds;
    }
    one.speed += (0.15 + 0.05 * Math.sin(one.seed) - one.speed) * Math.min(1, seconds * 1.2);
    // Near the wall, turn back to the middle. Otherwise wander.
    const far = Math.hypot(one.u, one.v);
    const home = Math.atan2(-one.v, -one.u);
    const off = Math.atan2(Math.sin(home - one.way), Math.cos(home - one.way));
    const pull = far > 0.62 ? off * (far - 0.62) * 12 : far < 0.34 ? -off * 1.2 : 0;
    one.way += (Math.sin(time * 0.5 + one.seed) * 0.6 + pull) * seconds;
    one.u += Math.cos(one.way) * one.speed * seconds;
    one.v += Math.sin(one.way) * one.speed * seconds;
    const now = Math.hypot(one.u, one.v);
    if (now > 0.86) [one.u, one.v] = [(one.u / now) * 0.86, (one.v / now) * 0.86];
  }
};

/** A touch at a point of the pool sends the fish near it away. */
export const frighten = (fish: Fish[], u: number, v: number) => {
  for (const one of fish) {
    const far = Math.hypot(one.u - u, one.v - v);
    if (far > 0.7) continue;
    one.way = Math.atan2(one.v - v, one.u - u);
    one.speed = 1.5 * (1 - far / 0.9);
  }
};

const swim = (pen: Pen, colors: Palette, { u, v, way, speed, seed }: Fish, time: number) => {
  const [x, z] = [POOL.x + u * POOL.radius, POOL.z + v * POOL.radius];
  const beat = Math.sin(time * (5 + speed * 14) + seed);
  const at = (points: readonly Flat[], up = 0) =>
    points.map(([ahead, aside]): Point => {
      const bend = aside + beat * 0.05 * (0.2 - ahead) * 2;
      return [
        x + Math.cos(way) * ahead - Math.sin(way) * bend,
        POOL.level + up,
        z + Math.sin(way) * ahead + Math.cos(way) * bend,
      ];
    });
  const body: Flat[] = [[0.2, 0], [0.14, 0.05], [0.02, 0.065], [-0.14, 0.02], [-0.3, 0.085], [-0.25, 0], [-0.3, -0.085], [-0.14, -0.02], [0.02, -0.065], [0.14, -0.05]]; // prettier-ignore
  pen.wash(
    at(body).map(([a, b, c]): Point => [a + 0.06, b, c + 0.1]),
    thin(colors.shadow, 0.22),
    0
  );
  pen.shape(at(body), seed % 2 > 1 ? colors.orange : colors.red, 0.55);
  pen.wash(at(ring(0.03, 0.01, 0.045, 7)), colors.jasmine, 0);
};
