import type { Camera, Point } from './pen';

export type Stop = {
  /** Which scene this is. Whole numbers are scenes, and the rest are places on the way. */
  scene: number;
  at: Point;
  tilt: number;
  turn?: number;
  /** Where the picture's middle sits, as a share of the screen: beside the note on wide screens, above it on tall ones. */
  middle: readonly [wideX: number, wideY: number, tallY: number];
  /** How wide a tall screen looks, compared to its width. */
  tall: number;
};

const RIGHT = Math.PI / 2;
/** The walk through the house, from the street up to the roof. */
export const walk: readonly Stop[] = [
  { scene: 0, at: [0, 1.65, 6.6], tilt: 0, middle: [0.71, 0.66, 0.77], tall: 1.5 },
  { scene: 0.5, at: [0, 1.65, 0.9], tilt: 0.02, middle: [0.55, 0.5, 0.42], tall: 1.7 },
  { scene: 1, at: [0, 1.85, -0.7], tilt: 0.06, middle: [0.6, 0.5, 0.4], tall: 1.7 },
  { scene: 2, at: [0, 2.35, -3.4], tilt: 0.4, middle: [0.6, 0.5, 0.42], tall: 1.7 },
  { scene: 2.5, at: [1.7, 2, -3.7], tilt: 0.14, turn: 0.95, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 3, at: [5.35, 1.8, -4], tilt: 0.13, turn: RIGHT, middle: [0.68, 0.5, 0.29], tall: 1.1 },
  { scene: 3.4, at: [2.7, 2, -4.6], tilt: 0.12, turn: 0.8, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 3.65, at: [2.6, 2.1, -7.8], tilt: 0.1, turn: 0.12, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 4, at: [4, 1.75, -13.15], tilt: 0.06, middle: [0.7, 0.5, 0.31], tall: 1.1 },
  { scene: 4.5, at: [2.4, 2.1, -9.8], tilt: 0.14, turn: -0.3, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 5, at: [0, 2.25, -12.3], tilt: 0.55, middle: [0.64, 0.56, 0.29], tall: 1.02 },
  { scene: 5.5, at: [-2.1, 2, -10.6], tilt: 0.2, turn: -0.25, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 6, at: [-4, 1.75, -12.95], tilt: 0.04, middle: [0.68, 0.53, 0.25], tall: 1.25 },
  { scene: 6.3, at: [-2, 2, -10.4], tilt: 0.1, turn: -0.2, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 6.65, at: [-1.8, 2, -5.4], tilt: 0.08, turn: -0.95, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 7, at: [-5.5, 1.75, -4], tilt: 0.05, turn: -RIGHT, middle: [0.66, 0.52, 0.34], tall: 1.35 },
  { scene: 7.35, at: [-2.4, 2.8, -4.4], tilt: 0.12, turn: -0.9, middle: [0.55, 0.5, 0.42], tall: 1.4 },
  { scene: 8, at: [0, 9.3, -10.2], tilt: 0.02, middle: [0.6, 0.55, 0.33], tall: 1.3 },
];

/** The visitor rests at every whole number. */
export const LAST = walk[walk.length - 1].scene;
/** How many screens of scrolling a visitor stays in a scene, and how many the way to the next one takes. */
export const STAY = 0.7;
export const WAY = 1.7;
/** Where a scene begins on the page, in screens. */
export const startOf = (scene: number) => (scene ? STAY * 0.3 + WAY + (scene - 1) * (STAY + WAY) : 0);
/** The height of the whole walk, in screens. */
export const LONG = startOf(LAST) + STAY + 1;

/** Turns scrolling into a place on the walk. The visitor stands still in every scene. */
export const placeOn = (screens: number) => {
  for (let scene = 0; scene < LAST; scene++) {
    const leave = startOf(scene) + (scene ? STAY : STAY * 0.3);
    if (screens <= leave) return scene;
    if (screens < startOf(scene + 1)) {
      const part = (screens - leave) / WAY;
      return scene + part * part * (3 - 2 * part);
    }
  }
  return LAST;
};

/** Follows the scroll at a walking pace, however fast the visitor scrolls. */
export const follow = (now: number, wanted: number, seconds: number) => {
  const far = wanted - now;
  // Someone who jumps to the other end of the house may run
  const fastest = Math.max(0.42, Math.abs(far) * 0.7);
  const step = far * (1 - Math.exp(-seconds * 4.5));
  return Math.abs(far) < 0.0004 ? wanted : now + Math.max(-fastest * seconds, Math.min(fastest * seconds, step));
};

const scenes = walk.map((stop) => stop.scene);
/** A smooth value between the stops. It never overshoots, and it stands still where the visitor rests. */
export const glide = (values: readonly number[], scene: number) => {
  const last = scenes.length - 1;
  if (scene <= scenes[0]) return values[0];
  if (scene >= scenes[last]) return values[last];
  const i = scenes.findIndex((next) => next > scene) - 1;
  const rise = (k: number) => (values[k + 1] - values[k]) / (scenes[k + 1] - scenes[k]);
  const lean = (k: number) => {
    if (Number.isInteger(scenes[k]) || rise(k - 1) * rise(k) <= 0) return 0;
    return 2 / (1 / rise(k - 1) + 1 / rise(k));
  };
  const wide = scenes[i + 1] - scenes[i];
  const t = (scene - scenes[i]) / wide;
  const [t2, t3] = [t * t, t * t * t];
  return (
    values[i] * (2 * t3 - 3 * t2 + 1) +
    lean(i) * wide * (t3 - 2 * t2 + t) +
    values[i + 1] * (3 * t2 - 2 * t3) +
    lean(i + 1) * wide * (t3 - t2)
  );
};

const along = (scene: number, pick: (stop: Stop) => number) => glide(walk.map(pick), scene);

/** What the visitor sees from a place on the walk. `aside` moves their head a little, from -1 to 1. */
export const cameraAt = (scene: number, wide: number, high: number, aside: readonly [number, number]): Camera => {
  const tall = high > wide;
  const turn = along(scene, (stop) => stop.turn ?? 0);
  const step = aside[0] * 0.09;
  return {
    at: [
      along(scene, (stop) => stop.at[0]) + step * Math.cos(turn),
      along(scene, (stop) => stop.at[1]) - aside[1] * 0.05,
      along(scene, (stop) => stop.at[2]) + step * Math.sin(turn),
    ],
    tilt: along(scene, (stop) => stop.tilt),
    turn: turn + aside[0] * 0.012,
    zoom: Math.min(high * (tall ? 0.78 : 1.05), wide * (tall ? along(scene, (stop) => stop.tall) : 0.8)),
    centre: [
      wide * (tall ? 0.5 : along(scene, (stop) => stop.middle[0])),
      high * along(scene, (stop) => stop.middle[tall ? 2 : 1]),
    ],
  };
};
