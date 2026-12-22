/** Backgammon, and a small agent that plays both sides of it. */
export type Side = 1 | -1;
export type Move = { from: number; to: number; side: Side; die: number };

export const BAR = 24;
export const OFF = 25;

const START: readonly (readonly [point: number, count: number])[] = [
  [23, 2],
  [12, 5],
  [7, 3],
  [5, 5],
];

export class Backgammon {
  /** Checkers on each point. Side 1 counts up and moves towards 0, side -1 counts down and moves towards 23. */
  points: number[] = [];
  bar: Record<Side, number> = { 1: 0, [-1]: 0 };
  off: Record<Side, number> = { 1: 0, [-1]: 0 };
  turn: Side = 1;

  constructor() {
    this.reset();
  }

  reset() {
    this.points = Array.from({ length: 24 }, () => 0);
    for (const [point, count] of START) {
      this.points[point] += count;
      this.points[23 - point] -= count;
    }
    this.bar = { 1: 0, [-1]: 0 };
    this.off = { 1: 0, [-1]: 0 };
    this.turn = 1;
  }

  private canLeave(side: Side) {
    if (this.bar[side]) return false;
    return this.points.every((count, point) => count * side <= 0 || (side === 1 ? point < 6 : point > 17));
  }

  /** Every legal move for one die. */
  moves(die: number): Move[] {
    const side = this.turn;
    const landing = (to: number) => this.points[to] * side >= -1;
    if (this.bar[side]) {
      const to = side === 1 ? 24 - die : die - 1;
      return landing(to) ? [{ from: BAR, to, side, die }] : [];
    }
    const leaving = this.canLeave(side);
    // How many steps each checker still needs to leave the board
    const steps = (point: number) => (side === 1 ? point + 1 : 24 - point);
    const furthest = Math.max(0, ...this.points.map((count, point) => (count * side > 0 ? steps(point) : 0)));
    const found: Move[] = [];
    this.points.forEach((count, from) => {
      if (count * side <= 0) return;
      const to = from - side * die;
      if (to >= 0 && to < 24) {
        if (landing(to)) found.push({ from, to, side, die });
      } else if (leaving && (steps(from) === die || steps(from) === furthest)) found.push({ from, to: OFF, side, die });
    });
    return found;
  }

  /** What the agent looks for: catch a lone checker, build safe pairs, and avoid leaving one alone. */
  score({ from, to, side }: Move) {
    if (to === OFF) return 4;
    const there = this.points[to] * side;
    let value = there === -1 ? 5 : there >= 1 ? 3 : -1;
    if (from !== BAR && this.points[from] * side === 2) value -= 2;
    const far = side === 1 ? to : 23 - to;
    return value + (24 - far) / 100;
  }

  play({ from, to, side }: Move) {
    if (from === BAR) this.bar[side]--;
    else this.points[from] -= side;
    if (to === OFF) {
      this.off[side]++;
      return;
    }
    if (this.points[to] === -side) {
      this.points[to] = 0;
      this.bar[-side as Side]++;
    }
    this.points[to] += side;
  }

  /** Rolls, picks the best move for each die, and passes the turn on. */
  roll(random: () => number = Math.random) {
    const throwDie = () => 1 + Math.floor(random() * 6);
    const dice = [throwDie(), throwDie()];
    const played: Move[] = [];
    let seen = 0;
    const left = dice[0] === dice[1] ? [...dice, ...dice] : [...dice].sort((a, b) => b - a);
    for (const die of left) {
      const options = this.moves(die);
      seen += options.length;
      if (!options.length) continue;
      const best = options.reduce((a, b) => (this.score(b) > this.score(a) ? b : a));
      this.play(best);
      played.push(best);
    }
    const side = this.turn;
    this.turn = -side as Side;
    return { dice, played, seen, side, won: this.off[side] === 15 };
  }
}
