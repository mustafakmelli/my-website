export type Pot = {
  /** From 0, just put on the fire, to 1, ready to pour. */
  ready: number;
  /** How far it has filled a cup, from 0 to 1. Zero means it is free. */
  busy: number;
};

const MOST = 4;
/** One pot can keep up with this many waiting cups. */
const EACH = 3;

/** Cups wait in a queue. More pots come when it grows, and they leave when it is empty. */
export class Coffee {
  waiting = 0;
  done = 0;
  pots: Pot[] = [{ ready: 1, busy: 0 }];
  /** The most pots that worked on these orders. */
  most = 1;
  private idle = 0;

  order(cups: number) {
    if (!this.working) [this.done, this.most] = [0, 1];
    this.waiting += cups;
  }

  get working() {
    return this.waiting > 0 || this.pots.some((pot) => pot.busy > 0);
  }

  /** Moves time forward. Returns how many cups were filled. */
  step(seconds: number) {
    let filled = 0;
    const wanted = Math.min(MOST, Math.max(1, Math.ceil(this.waiting / EACH)));
    if (this.pots.length < wanted && this.pots.every((pot) => pot.ready > 0.45)) this.pots.push({ ready: 0, busy: 0 });
    this.most = Math.max(this.most, this.pots.length);
    this.idle = this.working ? 0 : this.idle + seconds;
    if (this.idle > 0.8 && this.pots.length > 1) {
      const last = this.pots[this.pots.length - 1];
      last.ready -= seconds * 2.4;
      if (last.ready <= 0) this.pots.pop();
      return 0;
    }
    for (const pot of this.pots) {
      pot.ready = Math.min(1, pot.ready + seconds * 1.6);
      if (pot.ready < 1) continue;
      if (!pot.busy && this.waiting) {
        this.waiting--;
        pot.busy = 0.001;
      } else if (pot.busy) {
        pot.busy += seconds * 1.1;
        if (pot.busy >= 1) {
          pot.busy = 0;
          this.done++;
          filled++;
        }
      }
    }
    return filled;
  }
}
