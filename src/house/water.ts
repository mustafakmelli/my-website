/** The surface of the pool: a small grid of heights that follows the wave equation. */
export class Water {
  readonly size: number;
  private now: Float32Array;
  private before: Float32Array;
  private readonly inside: Uint8Array;
  private owed = 0;

  constructor(size = 72) {
    this.size = size;
    this.now = new Float32Array(size * size);
    this.before = new Float32Array(size * size);
    this.inside = new Uint8Array(size * size);
    for (let i = 0; i < this.inside.length; i++) {
      const [u, v] = [(i % size) * this.step - 1, Math.floor(i / size) * this.step - 1];
      this.inside[i] = insidePool(u, v) ? 1 : 0;
    }
  }

  private get step() {
    return 2 / (this.size - 1);
  }

  private index(u: number, v: number) {
    const place = (value: number) => Math.min(this.size - 2, Math.max(1, Math.round((value + 1) / this.step)));
    return place(v) * this.size + place(u);
  }

  /** Pushes the surface down at a point. The pool spans -1 to 1 in both directions. */
  touch(u: number, v: number, force = 1, radius = 0.09) {
    if (!insidePool(u, v)) return;
    const reach = Math.ceil(radius / this.step);
    const middle = this.index(u, v);
    for (let row = -reach; row <= reach; row++)
      for (let column = -reach; column <= reach; column++) {
        const i = middle + row * this.size + column;
        const distance = Math.hypot(row, column) / reach;
        if (this.inside[i] && distance < 1) this.now[i] -= force * 0.5 * (1 + Math.cos(Math.PI * distance));
      }
  }

  height(u: number, v: number) {
    return this.now[this.index(u, v)];
  }

  slope(u: number, v: number): [number, number] {
    const i = this.index(u, v);
    return [this.now[i + 1] - this.now[i - 1], this.now[i + this.size] - this.now[i - this.size]];
  }

  /** Moves time forward in equal small steps, so waves travel at one speed on every screen. */
  advance(seconds: number) {
    this.owed = Math.min(this.owed + seconds, 0.1);
    for (; this.owed >= 1 / 90; this.owed -= 1 / 90) this.tick();
  }

  private tick() {
    const { now, before, inside, size } = this;
    for (let i = size; i < now.length - size; i++) {
      if (!inside[i]) continue;
      // A wall sends the wave back, so a neighbour outside the pool counts as level with this point.
      const at = (j: number) => (inside[j] ? now[j] : now[i]);
      const pull = at(i - 1) + at(i + 1) + at(i - size) + at(i + size) - 4 * now[i];
      before[i] = now[i] + (now[i] - before[i]) * 0.988 + pull * 0.2;
      before[i] *= 0.999;
    }
    [this.now, this.before] = [before, now];
  }
}

/** The pool has eight equal sides. */
export const insidePool = (u: number, v: number) => {
  const [x, y] = [Math.abs(u), Math.abs(v)];
  return x < 0.98 && y < 0.98 && x + y < 0.98 * Math.SQRT2;
};
