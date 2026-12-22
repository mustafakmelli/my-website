/** The weaving game: finish a pattern card, and the loom weaves exactly what the card says. */
export const SIZE = 7;
/** The loom weaves the pattern twice, one row at a time. */
export const ROWS = SIZE * 2;

export type Order = { name: string; rows: readonly string[]; missing: readonly number[] };

export const orders: readonly Order[] = [
  {
    name: 'a star',
    rows: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'],
    missing: [1, 2, 5],
  },
  {
    name: 'a cat',
    rows: ['#.....#', '##...##', '#######', '#.###.#', '#######', '.##.##.', '..###..'],
    missing: [1, 3, 5],
  },
  {
    name: 'a jasmine flower',
    rows: ['..#.#..', '.##.##.', '##.#.##', '..###..', '##.#.##', '.##.##.', '..#.#..'],
    missing: [0, 2, 3],
  },
  {
    name: 'a door',
    rows: ['..###..', '.#####.', '##...##', '##.#.##', '##...##', '##...##', '#######'],
    missing: [1, 2, 3],
  },
];

const read = (row: string) => [...row].map((mark) => mark === '#');
const same = (a: readonly boolean[], b: readonly boolean[]) => a.every((value, i) => value === b[i]);

export class Loom {
  /** How many orders have been finished. */
  finished = 0;
  card: boolean[][] = [];

  constructor() {
    this.takeOrder();
  }

  get order() {
    return orders[this.finished % orders.length];
  }

  get wanted() {
    return this.order.rows.map(read);
  }

  /** Puts a card with three empty rows on the loom. */
  takeOrder() {
    this.card = this.wanted.map((row, i) => (this.order.missing.includes(i) ? row.map(() => false) : row));
  }

  /** Punches a hole, or fills it again. The pattern is a mirror image, so its other half follows. */
  mark(row: number, column: number) {
    const value = !this.card[row][column];
    this.card[row][column] = this.card[row][SIZE - 1 - column] = value;
  }

  /** The rows of the card that differ from the order, counted from 1. */
  mistakes() {
    return this.wanted.flatMap((row, i) => (same(row, this.card[i]) ? [] : [i + 1]));
  }

  /** The cloth that follows the card, first row first. */
  weave(): boolean[][] {
    return Array.from({ length: ROWS }, (_, i) => [...this.card[i % SIZE]]);
  }

  /** The cloth that comes out when nobody tells the loom what to make. */
  guess(random: () => number = Math.random): boolean[][] {
    return Array.from({ length: ROWS }, () => Array.from({ length: SIZE }, () => random() < 0.45));
  }

  /** How many rows of a cloth match the order. */
  matching(cloth: readonly (readonly boolean[])[]) {
    return cloth.filter((row, i) => same(row, this.wanted[i % SIZE])).length;
  }
}
