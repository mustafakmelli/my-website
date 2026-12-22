export type Bird = { at: [number, number, number]; way: [number, number, number]; beat: number };

/** Pigeons that follow three simple rules: stay near, match direction, do not touch. No bird is in charge. */
export class Flock {
  readonly birds: Bird[];
  /** The place they circle. */
  readonly home: readonly [number, number, number];
  /** How much of a scare is left, from 1 to 0. */
  fright = 0;

  constructor(count: number, home: readonly [number, number, number], random: () => number = Math.random) {
    this.home = home;
    this.birds = Array.from({ length: count }, () => {
      const angle = random() * Math.PI * 2;
      return {
        at: [home[0] + Math.cos(angle) * 6, home[1] + random() * 2 - 1, home[2] + Math.sin(angle) * 5],
        way: [-Math.sin(angle) * 5, 0, Math.cos(angle) * 5],
        beat: random() * 6,
      };
    });
  }

  /** A loud clap: every bird flies away from the middle of the flock. */
  scare() {
    this.fright = 1;
    const middle = this.middle();
    for (const { at, way } of this.birds) {
      const away = at.map((value, i) => value - middle[i]);
      const far = Math.hypot(...away) || 1;
      for (let i = 0; i < 3; i++) way[i] += (away[i] / far) * (i === 1 ? 5 : 11);
    }
  }

  middle() {
    const sum = [0, 0, 0];
    for (const { at } of this.birds) for (let i = 0; i < 3; i++) sum[i] += at[i];
    return sum.map((value) => value / this.birds.length);
  }

  /** The average distance to the middle of the flock. */
  spread() {
    const middle = this.middle();
    return (
      this.birds.reduce((sum, { at }) => sum + Math.hypot(...at.map((value, i) => value - middle[i])), 0) /
      this.birds.length
    );
  }

  step(seconds: number) {
    const time = Math.min(seconds, 0.05);
    this.fright = Math.max(0, this.fright - time / 2.2);
    const calm = 1 - this.fright;
    const middle = this.middle();
    const pushes = this.birds.map((bird) => {
      const push = [0, 0, 0];
      const near = [0, 0, 0];
      const along = [0, 0, 0];
      let count = 0;
      for (const other of this.birds) {
        if (other === bird) continue;
        const gap = other.at.map((value, i) => value - bird.at[i]);
        const far = Math.hypot(...gap) || 0.01;
        if (far > 4.6) continue;
        count++;
        for (let i = 0; i < 3; i++) {
          near[i] += gap[i];
          along[i] += other.way[i] - bird.way[i];
          if (far < 0.95) push[i] -= (gap[i] / far) * 7 * (0.95 - far);
        }
      }
      if (count) for (let i = 0; i < 3; i++) push[i] += ((near[i] / count) * 0.7 + (along[i] / count) * 1.1) * calm;
      // Do not lose sight of the others
      for (let i = 0; i < 3; i++) push[i] += (middle[i] - bird.at[i]) * 1.5 * calm;
      // Circle around home
      const [x, y, z] = bird.at.map((value, i) => value - this.home[i]);
      const out = Math.hypot(x, z) || 1;
      const pull = (out - 6) * 0.9 * calm;
      push[0] += (-x / out) * pull + (-z / out) * 1.6 * calm;
      push[2] += (-z / out) * pull + (x / out) * 1.6 * calm;
      push[1] += -y * 1.1 * calm;
      return push;
    });
    this.birds.forEach(({ at, way }, n) => {
      for (let i = 0; i < 3; i++) way[i] += pushes[n][i] * time;
      const speed = Math.hypot(...way) || 1;
      const wanted = Math.min(13, Math.max(4, speed * (speed > 6.5 ? 1 - time * 1.2 : 1)));
      for (let i = 0; i < 3; i++) {
        way[i] *= wanted / speed;
        at[i] += way[i] * time;
      }
      this.birds[n].beat += time * (9 + this.fright * 12);
    });
  }
}
