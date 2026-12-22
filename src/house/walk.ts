import type { Point } from './pen';

export type Stop = {
  /** How far down the page this is, in screens. */
  page: number;
  at: Point;
  tilt: number;
  /** Where the picture's middle sits, as a share of the screen: beside the note on wide screens, above it on tall ones. */
  middle: readonly [wideX: number, wideY: number, tallY: number];
  /** How wide a tall screen looks, compared to its width. */
  tall: number;
  /** The visitor pauses here to read. */
  rest?: boolean;
};

/** The walk through the house, from the street up to the roof. */
export const walk: readonly Stop[] = [
  { page: 0, at: [0, 1.65, 6.6], tilt: 0, middle: [0.71, 0.66, 0.72], tall: 1.7, rest: true },
  { page: 1, at: [0, 1.65, 0.6], tilt: 0.02, middle: [0.5, 0.5, 0.42], tall: 1.7 },
  { page: 2, at: [0, 1.8, -0.9], tilt: 0.08, middle: [0.6, 0.5, 0.4], tall: 1.7, rest: true },
  { page: 3, at: [0, 2.35, -3.4], tilt: 0.4, middle: [0.6, 0.5, 0.42], tall: 1.7, rest: true },
  { page: 3.7, at: [2.3, 2.3, -7.6], tilt: 0.1, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { page: 4.4, at: [4, 1.75, -13.15], tilt: 0.06, middle: [0.7, 0.5, 0.31], tall: 1.1, rest: true },
  { page: 5, at: [2.4, 2.1, -9.6], tilt: 0.16, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { page: 5.7, at: [0, 2.25, -12.3], tilt: 0.62, middle: [0.64, 0.52, 0.27], tall: 1.02, rest: true },
  { page: 6.35, at: [-2.3, 2, -10.5], tilt: 0.2, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { page: 7, at: [-4, 1.75, -12.95], tilt: 0.04, middle: [0.68, 0.53, 0.25], tall: 1.25, rest: true },
  { page: 7.6, at: [-1.6, 3.2, -10.2], tilt: 0.15, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { page: 8.6, at: [0, 9.3, -10.2], tilt: 0.02, middle: [0.6, 0.55, 0.33], tall: 1.3, rest: true },
];

/** A smooth value between the stops. It never overshoots, and it stands still where the visitor rests. */
export const glide = (pages: readonly number[], values: readonly number[], still: readonly boolean[], page: number) => {
  const last = pages.length - 1;
  if (page <= pages[0]) return values[0];
  if (page >= pages[last]) return values[last];
  const i = pages.findIndex((next) => next > page) - 1;
  const rise = (k: number) => (values[k + 1] - values[k]) / (pages[k + 1] - pages[k]);
  const lean = (k: number) => {
    if (k === 0 || k === last || still[k] || rise(k - 1) * rise(k) <= 0) return 0;
    return 2 / (1 / rise(k - 1) + 1 / rise(k));
  };
  const wide = pages[i + 1] - pages[i];
  const t = (page - pages[i]) / wide;
  const [t2, t3] = [t * t, t * t * t];
  return (
    values[i] * (2 * t3 - 3 * t2 + 1) +
    lean(i) * wide * (t3 - 2 * t2 + t) +
    values[i + 1] * (3 * t2 - 2 * t3) +
    lean(i + 1) * wide * (t3 - t2)
  );
};
