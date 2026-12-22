import { type Pen, type Point, thin } from './pen';
import { night, type Palette, ring } from './shapes';

type Kind = 'petal' | 'drop' | 'feather' | 'thread' | 'light';
type Bit = {
  kind: Kind;
  at: [number, number, number];
  way: [number, number, number];
  turn: number;
  left: number;
  hue: number;
};

const THREADS = ['#ffd35c', '#f57c1f', '#2f7f86', '#e8578f', '#79b45c'];
/** How strongly each kind falls, and how much the air holds it back. */
const NATURE: Record<Kind, readonly [fall: number, drag: number]> = {
  petal: [0.5, 1.4],
  drop: [7, 0.1],
  feather: [0.7, 1.6],
  thread: [3.2, 1.3],
  light: [0, 0.8],
};

/** Small things in the air: jasmine, water, feathers, thread and points of light. */
export class Effects {
  readonly bits: Bit[] = [];
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  private add(kind: Kind, at: Point, way: Point, left: number) {
    if (this.bits.length > 260) this.bits.shift();
    this.bits.push({
      kind,
      at: [...at],
      way: [...way],
      turn: this.random() * 6,
      left,
      hue: Math.floor(this.random() * 5),
    });
  }

  private around(size: number) {
    return (this.random() - 0.5) * 2 * size;
  }

  /** Jasmine falls in the courtyard by day. After dark, small lights float there. */
  drift(seconds: number, dark: boolean) {
    if (this.random() < seconds * (dark ? 5 : 3.2)) {
      const at: Point = [this.around(4.6), dark ? 0.5 + this.random() * 3 : 5.6, -2.5 - this.random() * 9];
      this.add(dark ? 'light' : 'petal', at, [this.around(0.4), 0, this.around(0.3)], dark ? 5 : 9);
    }
  }

  splash([x, y, z]: Point, force: number) {
    for (let i = 0; i < 26 * force; i++)
      this.add('drop', [x, y, z], [this.around(1.3), 1.2 + this.random() * 2.2 * force, this.around(1.3)], 1.2);
  }

  feathers(places: readonly Point[]) {
    for (const [x, y, z] of places) this.add('feather', [x, y, z], [this.around(2), this.around(1), this.around(2)], 7);
  }

  threads(width: number, [x, y, z]: Point) {
    for (let i = 0; i < 90; i++)
      this.add(
        'thread',
        [x + this.around(width / 2), y, z],
        [this.around(1.6), 1 + this.random() * 2.6, this.random() * 0.9],
        2.6
      );
  }

  step(seconds: number) {
    for (const bit of this.bits) {
      const [fall, drag] = NATURE[bit.kind];
      const slow = Math.exp(-drag * seconds);
      bit.way[1] -= fall * seconds;
      for (let i = 0; i < 3; i++) {
        bit.way[i] *= slow;
        bit.at[i] += bit.way[i] * seconds;
      }
      if (bit.kind !== 'drop') bit.at[0] += Math.sin(bit.turn + bit.left * 2) * seconds * 0.22;
      bit.turn += seconds * 1.4;
      bit.left -= seconds;
      if (bit.at[1] < 0.02) bit.left = 0;
    }
    for (let i = this.bits.length - 1; i >= 0; i--) if (this.bits[i].left <= 0) this.bits.splice(i, 1);
  }

  draw(pen: Pen, colors: Palette) {
    for (const { kind, at, turn, left, hue } of this.bits) {
      const on = pen.toward(at);
      const strong = Math.min(1, left * 2);
      if (kind === 'light') {
        pen.glow(at, 0.15 * (0.8 + 0.3 * Math.sin(turn * 3)), thin('#ffe08a', strong));
        continue;
      }
      const angle = kind === 'drop' ? Math.PI / 2 : kind === 'thread' ? turn * 2 : turn;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const place = (u: number, v: number) => on(u * cos - v * sin, u * sin + v * cos);
      if (kind === 'thread') {
        const bend = 0.05 * Math.sin(turn * 3);
        pen.line([place(-0.07, 0), place(-0.03, bend), place(0.03, bend), place(0.07, 0)], 1.7, THREADS[hue]);
        continue;
      }
      // The width changes as it turns in the air
      const [long, wide] = { petal: [0.075, 0.042], drop: [0.05, 0.034], feather: [0.17, 0.045] }[kind];
      const flat = kind === 'drop' ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(turn * 1.7));
      const shape = ring(0, 0, 1, 10).map(([u, v]) => place(u * long, v * wide * flat));
      pen.wash(shape, thin(kind === 'drop' && hue ? colors.water : colors.jasmine, strong), 0);
      pen.line([...shape, shape[0]], 0.4, thin(kind === 'drop' ? colors.waterInk : colors.ink, strong));
    }
  }
}

/** Sunlight falls over the left wall and moves a little, as if leaves were in its way. */
export const sunlight = (pen: Pen, colors: Palette, time: number) => {
  if (colors === night) return;
  for (let i = 0; i < 5; i++) {
    const z = -2 - i * 2.3;
    const wide = 1 + 0.18 * Math.sin(time * 0.5 + i * 1.7);
    const strong = 0.3 + 0.07 * Math.sin(time * 0.7 + i * 2.3);
    const beam: Point[] = [
      [-5.2, 6.4, z],
      [-5.2, 6.4, z - wide],
      [2.4, 0, z - 1.2 - wide * 1.5],
      [2.4, 0, z - 1.2],
    ];
    const [from, to] = [thin('#fff3be', strong), thin('#fff3be', 0.03)];
    pen.wash(beam, [from, from, to, to], 0);
  }
};
