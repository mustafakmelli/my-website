/** A pen that draws a 3D place in ink. Shapes live in metres; the pen turns them into wobbly strokes. */
export type Point = readonly [x: number, y: number, z: number];

export type Camera = {
  at: Point;
  /** Looking down is positive, in radians. */
  tilt: number;
  /** Focal length in pixels. */
  zoom: number;
  /** Where the horizon's middle sits on the screen, in pixels. */
  centre: readonly [number, number];
};

/** A repeatable random source, so every visit gets the same drawing. */
export const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const NEAR = 0.12;

export class Pen {
  readonly context: CanvasRenderingContext2D;
  camera: Camera = { at: [0, 0, 0], tilt: 0, zoom: 1, centre: [0, 0] };
  /** Changes a few times a second. Each value redraws the lines slightly differently, as an animator would. */
  sheet = 0;
  ink = '#000';
  private stroke = 0;

  constructor(context: CanvasRenderingContext2D) {
    this.context = context;
  }

  begin() {
    this.stroke = 0;
    this.context.lineJoin = 'round';
    this.context.lineCap = 'round';
  }

  private view([x, y, z]: Point): [number, number, number] {
    const { at, tilt } = this.camera;
    const [right, up, ahead] = [x - at[0], y - at[1], at[2] - z];
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    return [right, up * cos + ahead * sin, ahead * cos - up * sin];
  }

  private flat([x, y, depth]: readonly [number, number, number]): [number, number] {
    const { zoom, centre } = this.camera;
    return [centre[0] + (x / depth) * zoom, centre[1] - (y / depth) * zoom];
  }

  /** Where a point lands on the screen, and how many pixels a metre covers there. */
  spot(point: Point): { x: number; y: number; scale: number } | undefined {
    const seen = this.view(point);
    if (seen[2] < NEAR) return undefined;
    const [x, y] = this.flat(seen);
    return { x, y, scale: this.camera.zoom / seen[2] };
  }

  /** The point on a level plane that sits under a place on the screen. */
  ground(x: number, y: number, level: number): Point | undefined {
    const { at, tilt, zoom, centre } = this.camera;
    const [right, up] = [(x - centre[0]) / zoom, (centre[1] - y) / zoom];
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    const fall = up * cos - sin;
    const far = (level - at[1]) / fall;
    if (!(far > 0)) return undefined;
    return [at[0] + right * far, level, at[2] - (cos + up * sin) * far];
  }

  /** Cuts away whatever is behind the camera and returns the outline on the screen. */
  outline(points: readonly Point[]): [number, number][] {
    const seen = points.map((point) => this.view(point));
    const kept: [number, number][] = [];
    seen.forEach((here, i) => {
      const next = seen[(i + 1) % seen.length];
      if (here[2] >= NEAR) kept.push(this.flat(here));
      if (here[2] >= NEAR !== next[2] >= NEAR) kept.push(this.flat(between(here, next)));
    });
    return kept;
  }

  path(points: readonly Point[]) {
    const { context } = this;
    this.outline(points).forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
    context.closePath();
  }

  /** Flat colour. It sits a little off the lines, like a hurried print. */
  wash(points: readonly Point[], color: string, slip = 2) {
    const { context } = this;
    context.fillStyle = color;
    context.beginPath();
    context.translate(slip, slip * 0.6);
    this.path(points);
    context.translate(-slip, -slip * 0.6);
    context.fill();
  }

  /** One ink line. It starts and ends thin, and gets thicker in the middle. */
  line(points: readonly Point[], width = 1, color = this.ink) {
    const id = ++this.stroke;
    let run: [number, number, number][] = [];
    const flush = () => {
      corners(run).forEach((part, i) => this.nib(part, width, color, id + i * 0.31));
      run = [];
    };
    points.forEach((point, i) => {
      const here = this.view(point);
      const last = i ? this.view(points[i - 1]) : undefined;
      if (last && here[2] >= NEAR !== last[2] >= NEAR) {
        const cut = between(last, here);
        run.push([...this.flat(cut), cut[2]]);
        if (here[2] < NEAR) flush();
      }
      if (here[2] >= NEAR) run.push([...this.flat(here), here[2]]);
    });
    flush();
  }

  private nib(run: [number, number, number][], width: number, color: string, id: number) {
    const { context, camera } = this;
    const { width: right, height: bottom } = context.canvas;
    if (run.every((p) => p[0] < -50) || run.every((p) => p[0] > right + 50)) return;
    if (run.every((p) => p[1] < -50) || run.every((p) => p[1] > bottom + 50)) return;
    // Long straight lines get extra points, so there is something to wobble.
    const points: [number, number, number][] = [run[0]];
    for (let i = 1; i < run.length; i++) {
      const [a, b] = [run[i - 1], run[i]];
      const parts = Math.min(12, Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 55)));
      for (let k = 1; k <= parts; k++)
        points.push([0, 1, 2].map((n) => a[n] + ((b[n] - a[n]) * k) / parts) as [number, number, number]);
    }
    const ratio = devicePixelRatio || 1;
    const left: [number, number][] = [];
    const back: [number, number][] = [];
    points.forEach((point, i) => {
      const [before, after] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const [dx, dy] = [after[0] - before[0], after[1] - before[1]];
      const long = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / long, dx / long];
      const steady = noise(id * 7.3 + i * 1.7) * 1.5;
      const alive = noise(id * 3.1 + i * 5.9 + this.sheet * 17.7) * 0.55;
      const shift = (steady + alive) * ratio * Math.min(1, long / (30 * ratio));
      const along = i / (points.length - 1);
      const press =
        0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, along * 1.1))) + noise(id + i * 2.3) * 0.16;
      const near = Math.min(2.6, Math.max(0.5, Math.sqrt(camera.zoom / point[2] / (130 * ratio))));
      const half = Math.max(0.35 * ratio, width * near * press * ratio * 0.95);
      left.push([point[0] + nx * (shift + half), point[1] + ny * (shift + half)]);
      back.unshift([point[0] + nx * (shift - half), point[1] + ny * (shift - half)]);
    });
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(...left[0]);
    for (const side of [left, back]) {
      for (let i = 1; i < side.length - 1; i++)
        context.quadraticCurveTo(...side[i], (side[i][0] + side[i + 1][0]) / 2, (side[i][1] + side[i + 1][1]) / 2);
      context.lineTo(...side[side.length - 1]);
      if (side === left) context.lineTo(...back[0]);
    }
    context.fill();
  }

  /** Outline and colour together. */
  shape(points: readonly Point[], color: string | undefined, width = 1) {
    if (color) this.wash(points, color);
    this.line([...points, points[0]], width);
  }
}

/** Splits a line at its sharp corners, because a hand lifts the pen there. */
const corners = (run: [number, number, number][]) => {
  const parts: [number, number, number][][] = [];
  let part = run.slice(0, 1);
  for (let i = 1; i < run.length; i++) {
    part.push(run[i]);
    const [a, b, c] = [run[i - 1], run[i], run[i + 1]];
    if (!c) break;
    const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (Math.cos(turn) < 0.45) {
      parts.push(part);
      part = [b];
    }
  }
  if (part.length > 1) parts.push(part);
  return parts;
};

const between = (a: readonly number[], b: readonly number[]): [number, number, number] => {
  const part = (NEAR - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, NEAR];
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
