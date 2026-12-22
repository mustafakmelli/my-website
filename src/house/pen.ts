import earcut from 'earcut';

/** A pen that draws a 3D place in ink. Shapes live in metres. The graphics card turns them into wobbly strokes. */
export type Point = readonly [x: number, y: number, z: number];

export type Camera = {
  at: Point;
  /** Looking down is positive, in radians. */
  tilt: number;
  /** Looking to the right is positive, in radians. */
  turn: number;
  /** Focal length in pixels. */
  zoom: number;
  /** Where the middle of the view sits on the screen, in pixels. */
  centre: readonly [number, number];
};

/** Where a room stands in the house. Its own points are drawn as if the visitor looks straight into it. */
export type Room = { at: Point; turn: number };

/** A repeatable random source, so every visit gets the same drawing. */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const NEAR = 0.12;

/** Every corner of a shape takes this many numbers: place, direction, stroke, wobble and colour. */
export const STRIDE = 14;
export const KIND = { wash: 0, line: 1, glow: 2 } as const;

/** Triangles, ready for the graphics card. */
export class Mesh {
  data = new Float32Array(STRIDE * 2048);
  paint = new Uint32Array(this.data.buffer);
  index = new Uint32Array(8192);
  corners = 0;
  count = 0;

  clear() {
    this.corners = this.count = 0;
  }

  corner(
    at: Point,
    way: Point,
    side: number,
    wide: number,
    gap: number,
    shift: number,
    seed: number,
    sway: number,
    kind: number,
    color: number
  ) {
    let i = this.corners * STRIDE;
    if (i + STRIDE > this.data.length) {
      const bigger = new Float32Array(this.data.length * 2);
      bigger.set(this.data);
      this.data = bigger;
      this.paint = new Uint32Array(bigger.buffer);
    }
    const { data } = this;
    data[i++] = at[0];
    data[i++] = at[1];
    data[i++] = at[2];
    data[i++] = way[0];
    data[i++] = way[1];
    data[i++] = way[2];
    data[i++] = side;
    data[i++] = wide;
    data[i++] = gap;
    data[i++] = shift;
    data[i++] = seed;
    data[i++] = sway;
    data[i++] = kind;
    this.paint[i] = color;
    return this.corners++;
  }

  triangle(a: number, b: number, c: number) {
    if (this.count + 3 > this.index.length) {
      const bigger = new Uint32Array(this.index.length * 2);
      bigger.set(this.index);
      this.index = bigger;
    }
    this.index[this.count++] = a;
    this.index[this.count++] = b;
    this.index[this.count++] = c;
  }
}

/** Puts meshes on the screen. */
export type Press = {
  /** Draws a mesh that changes on every frame. */
  print: (mesh: Mesh) => void;
  /** Keeps a mesh on the graphics card, and returns a function that draws it. */
  keep: (mesh: Mesh) => { print: () => void; drop: () => void };
  /** What `cut` draws becomes a stencil. Afterwards, drawing works only inside it, or only outside it. */
  mask: (cut: () => void, inside: boolean) => void;
  unmask: () => void;
};

const NOWHERE: Point = [0, 0, 0];
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const length = (a: Point) => Math.hypot(a[0], a[1], a[2]);

export class Pen {
  camera: Camera = { at: NOWHERE, tilt: 0, turn: 0, zoom: 1, centre: [0, 0] };
  ink = '#000000';
  /** Where the visitor looks from, inside the current room. It decides how much detail a line needs. */
  eye: Point = NOWHERE;
  /** How far the wind moves what is drawn now, in metres. */
  sway = 0;
  private readonly press: Press;
  private readonly live = new Mesh();
  private readonly kept = new Map<string, { version: unknown; print: () => void; drop: () => void }>();
  private mesh = this.live;
  private room: Room | undefined;
  private stroke = 0;

  constructor(press: Press) {
    this.press = press;
  }

  /** Starts a new picture. */
  begin() {
    this.live.clear();
    this.stroke = 0;
    this.eye = this.camera.at;
  }

  /** Sends what is drawn so far to the screen. */
  flush() {
    if (this.live.count) this.press.print(this.live);
    this.live.clear();
  }

  /** Things that do not move are drawn once, and then again only when their version changes. */
  once(name: string, version: unknown, eye: Point, draw: () => void) {
    this.flush();
    let kept = this.kept.get(name);
    if (!kept || kept.version !== version) {
      kept?.drop();
      const [oldEye, oldStroke] = [this.eye, this.stroke];
      this.mesh = new Mesh();
      this.eye = eye;
      this.stroke = [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7);
      draw();
      kept = { version, ...this.press.keep(this.mesh) };
      this.kept.set(name, kept);
      this.mesh = this.live;
      [this.eye, this.stroke] = [oldEye, oldStroke];
    }
    kept.print();
  }

  /** Forgets everything drawn once, because the colours have changed. */
  forget() {
    for (const { drop } of this.kept.values()) drop();
    this.kept.clear();
  }

  /** Draws only inside an outline, or only outside it. */
  within(outlines: readonly (readonly Point[])[], draw: () => void, inside = true) {
    this.flush();
    this.press.mask(() => {
      for (const outline of outlines) this.wash(outline, '#000000', 0);
      this.flush();
    }, inside);
    draw();
    this.flush();
    this.press.unmask();
  }

  /** Draws in the measures of a room that stands somewhere else in the house. */
  inside(room: Room, draw: () => void) {
    const { eye } = this;
    const [x, y, z] = minus(eye, room.at);
    const [cos, sin] = [Math.cos(room.turn), Math.sin(room.turn)];
    this.eye = [x * cos + z * sin, y, z * cos - x * sin];
    this.room = room;
    draw();
    this.room = undefined;
    this.eye = eye;
  }

  /** From the measures of the current room to those of the house. */
  place([x, y, z]: Point): Point {
    if (!this.room) return [x, y, z];
    const { at, turn } = this.room;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    return [at[0] + x * cos - z * sin, at[1] + y, at[2] + x * sin + z * cos];
  }

  private view(point: Point): [number, number, number] {
    const { at, tilt, turn } = this.camera;
    const [x, y, z] = minus(this.place(point), at);
    const right = x * Math.cos(turn) + z * Math.sin(turn);
    const ahead = x * Math.sin(turn) - z * Math.cos(turn);
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    return [right, y * cos + ahead * sin, ahead * cos - y * sin];
  }

  /** Where a point lands on the screen, and how many pixels a metre covers there. */
  spot(point: Point): { x: number; y: number; scale: number } | undefined {
    const [x, y, depth] = this.view(point);
    if (depth < NEAR) return undefined;
    const { zoom, centre } = this.camera;
    return { x: centre[0] + (x / depth) * zoom, y: centre[1] - (y / depth) * zoom, scale: zoom / depth };
  }

  /** The point on a level plane that sits under a place on the screen. */
  ground(x: number, y: number, level: number): Point | undefined {
    const { at, tilt, turn, zoom, centre } = this.camera;
    const [right, up] = [(x - centre[0]) / zoom, (centre[1] - y) / zoom];
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    const far = (level - at[1]) / (up * cos - sin);
    if (!(far > 0)) return undefined;
    const [aside, ahead] = [right * far, (cos + up * sin) * far];
    return [
      at[0] + aside * Math.cos(turn) + ahead * Math.sin(turn),
      level,
      at[2] + aside * Math.sin(turn) - ahead * Math.cos(turn),
    ];
  }

  /** A flat sheet at a point that always faces the visitor. */
  toward([x, y, z]: Point): (u: number, v: number) => Point {
    const { tilt, turn } = this.camera;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const lean = Math.sin(tilt);
    return (u, v) => [x + u * cos + v * lean * sin, y + v * Math.cos(tilt), z + u * sin - v * lean * cos];
  }

  /** Flat colour, or one colour for each corner. It sits a little off the lines, like a hurried print. */
  wash(points: readonly Point[], color: string | readonly string[], slip = 2) {
    if (points.length < 3) return;
    const { mesh } = this;
    const first = mesh.corners;
    const whole = typeof color === 'string' ? read(color) : 0;
    const placed = points.map((point) => this.place(point));
    placed.forEach((point, i) => {
      const paint = typeof color === 'string' ? whole : read(color[i]);
      mesh.corner(point, NOWHERE, 0, slip, 0, 0, point[0] + point[2], this.sway, KIND.wash, paint);
    });
    for (const [a, b, c] of fill(placed)) mesh.triangle(first + a, first + b, first + c);
  }

  /** Soft light around a point. */
  glow(point: Point, radius: number, color: string) {
    const { mesh } = this;
    const at = this.place(point);
    const [first, paint] = [mesh.corners, read(color)];
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      mesh.corner(at, [u, v, radius], 0, 0, 0, 0, 0, 0, KIND.glow, paint);
    mesh.triangle(first, first + 1, first + 2);
    mesh.triangle(first, first + 2, first + 3);
  }

  /** One ink line. It starts and ends thin, and gets thicker in the middle. */
  line(points: readonly Point[], width = 1, color = this.ink) {
    const id = ++this.stroke;
    corners(points.map((point) => this.place(point))).forEach((part, i) => this.nib(part, width, color, id + i * 0.31));
  }

  private nib(run: readonly Point[], width: number, color: string, id: number) {
    const { mesh } = this;
    const eye = this.place(this.eye);
    const total = run.reduce((sum, point, i) => sum + (i ? length(minus(point, run[i - 1])) : 0), 0);
    if (!total) return;
    const paint = read(color);
    // Long straight lines get extra points, so there is something to wobble.
    const path: { at: Point; knot: number; gap: number }[] = [{ at: run[0], knot: 0, gap: 0 }];
    let knot = 0;
    for (let i = 1; i < run.length; i++) {
      const [a, b] = [run[i - 1], run[i]];
      const long = length(minus(b, a));
      if (!long) continue;
      const middle: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const seen = (long * 900) / Math.max(0.8, length(minus(middle, eye)));
      const parts = Math.min(14, Math.max(1, Math.round(seen / 55)));
      const fine = seen / parts > 24 ? 3 : 1;
      for (let k = 1; k <= parts * fine; k++) {
        const t = k / (parts * fine);
        const at: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        path.push({ at, knot: knot + k / fine, gap: (long / parts) * 2 });
      }
      knot += parts;
    }
    if (path.length < 2) return;
    path[0].gap = path[1].gap;
    let gone = 0;
    path.forEach(({ at, knot, gap }, i) => {
      const [before, after] = [path[Math.max(0, i - 1)].at, path[Math.min(path.length - 1, i + 1)].at];
      if (i) gone += length(minus(at, before));
      const along = gone / total;
      const pressure = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, along * 1.1)) + smooth(id + 0.5, knot * 0.8) * 0.16;
      const [way, shift] = [minus(after, before), smooth(id * 7.3, knot)];
      for (const side of [1, -1])
        mesh.corner(at, way, side, width * pressure, gap, shift, id * 2.4 + knot * 2.1, this.sway, KIND.line, paint);
      if (!i) return;
      const last = mesh.corners;
      mesh.triangle(last - 4, last - 3, last - 2);
      mesh.triangle(last - 3, last - 1, last - 2);
    });
  }

  /** Outline and colour together. */
  shape(points: readonly Point[], color: string | undefined, width = 1) {
    if (color) this.wash(points, color);
    this.line([...points, points[0]], width);
  }
}

const paints = new Map<string, number>();
/** Reads '#rrggbb', '#rrggbbaa' or 'rgb(r g b / a)' into one number, in the order the graphics card wants. */
export const read = (color: string) => {
  let found = paints.get(color);
  if (found !== undefined) return found;
  let parts: number[];
  if (color[0] === '#') {
    parts = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    parts.push(color.length > 7 ? parseInt(color.slice(7, 9), 16) : 255);
  } else {
    parts = (color.match(/[\d.]+/g) ?? []).map(Number);
    parts[3] = Math.round((parts[3] ?? 1) * 255);
  }
  found = ((parts[3] << 24) | (parts[2] << 16) | (parts[1] << 8) | parts[0]) >>> 0;
  if (paints.size > 4000) paints.clear();
  paints.set(color, found);
  return found;
};

/** The same colour, but see-through. */
export const thin = (color: string, part: number) =>
  color +
  Math.round(Math.min(1, Math.max(0, part)) * 255)
    .toString(16)
    .padStart(2, '0');

/** A colour between two others. */
export const blend = (from: string, to: string, part: number) =>
  `#${[1, 3, 5]
    .map((i) => {
      const [a, b] = [from, to].map((color) => parseInt(color.slice(i, i + 2), 16));
      return Math.round(a + (b - a) * Math.min(1, Math.max(0, part)))
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

/** Cuts a flat outline into triangles. */
const fill = (points: readonly Point[]): [number, number, number][] => {
  if (points.length === 3) return [[0, 1, 2]];
  // Look at the outline from the side where it is widest
  const facing = [0, 0, 0];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    for (let n = 0; n < 3; n++) {
      const [p, q] = [(n + 1) % 3, (n + 2) % 3];
      facing[n] += (a[p] - b[p]) * (a[q] + b[q]);
    }
  });
  const drop = facing.reduce((best, value, n) => (Math.abs(value) > Math.abs(facing[best]) ? n : best), 0);
  const flat = points.flatMap((point) => point.filter((_, n) => n !== drop));
  const cut = earcut(flat);
  return Array.from({ length: cut.length / 3 }, (_, i) => [cut[i * 3], cut[i * 3 + 1], cut[i * 3 + 2]]);
};

/** Splits a line at its sharp corners, because a hand lifts the pen there. */
const corners = (run: readonly Point[]) => {
  const parts: Point[][] = [];
  let part = run.slice(0, 1);
  for (let i = 1; i < run.length; i++) {
    part.push(run[i]);
    if (i === run.length - 1) break;
    const [before, after] = [minus(run[i], run[i - 1]), minus(run[i + 1], run[i])];
    const along = before[0] * after[0] + before[1] * after[1] + before[2] * after[2];
    if (along < 0.45 * length(before) * length(after)) {
      parts.push(part);
      part = [run[i]];
    }
  }
  if (part.length > 1) parts.push(part);
  return parts;
};

/** Noise that changes gently from one knot of a line to the next. */
const smooth = (seed: number, knot: number) => {
  const [whole, part] = [Math.floor(knot), knot % 1];
  const [a, b] = [noise(seed + whole * 1.7), noise(seed + (whole + 1) * 1.7)];
  return part ? a + (b - a) * part * part * (3 - 2 * part) : a;
};

/** From -1 to 1, and always the same for the same input. */
const noise = (value: number) => {
  const wave = Math.sin(value * 127.1) * 43758.5453;
  return (wave - Math.floor(wave)) * 2 - 1;
};

/** A smooth curve through points on a flat page. */
export const curve = (
  points: readonly (readonly [number, number])[],
  closed = false,
  detail = 6
): [number, number][] => {
  const count = points.length;
  const pick = (i: number) => points[closed ? (i + count) % count : Math.min(count - 1, Math.max(0, i))];
  const result: [number, number][] = [];
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, d] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
    for (let k = 0; k < detail; k++) {
      const t = k / detail;
      const at = (n: 0 | 1) =>
        0.5 *
        (2 * b[n] +
          (c[n] - a[n]) * t +
          (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t +
          (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      result.push([at(0), at(1)]);
    }
  }
  if (!closed) result.push([...points[count - 1]]);
  return result;
};
