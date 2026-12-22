/**
 * A small event-driven system: apps send events to an API, a queue holds them, services and an
 * AI agent work through the queue, and results are stored. It has no drawing code, so it can be tested.
 */

export type EventKind = 'task' | 'question';
export type Stage = 'toApi' | 'toQueue' | 'queued' | 'toWorker' | 'working' | 'toStore';
export type WorkerState = 'off' | 'starting' | 'up' | 'down';

export interface SystemEvent {
  id: number;
  kind: EventKind;
  stage: Stage;
  /** Seconds spent in the current stage. */
  time: number;
  /** Index of the worker that holds the event. */
  worker: number;
}

export interface Worker {
  kind: 'service' | 'agent';
  state: WorkerState;
  /** Seconds spent in the current state. */
  time: number;
  event: SystemEvent | null;
  /** Always running. The other services start only when the queue grows. */
  core: boolean;
}

export const DURATION = { toApi: 1.1, toQueue: 0.9, toWorker: 0.7, working: 1.2, toStore: 1 } as const;

const TICK = 1 / 60;
const EVENTS_PER_SECOND = 1.2;
const BURST_PER_SECOND = 16;
const SCALE_UP_AT = 8;
const SCALE_DOWN_AFTER = 4;
const START_TIME = 1;
const REPAIR_TIME = 5;

const newWorker = (kind: Worker['kind'], core: boolean): Worker => ({
  kind,
  core,
  state: core ? 'up' : 'off',
  time: 0,
  event: null,
});

export class Simulation {
  events: SystemEvent[] = [];
  queue: SystemEvent[] = [];
  workers: Worker[] = [
    newWorker('service', true),
    newWorker('service', true),
    newWorker('service', false),
    newWorker('service', false),
    newWorker('agent', true),
  ];
  created = 0;
  done = 0;
  retried = 0;

  private random: () => number;
  private clock = 0;
  private untilNext = 0;
  private burstLeft = 0;
  private quietFor = 0;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  get runningServices() {
    return this.workers.filter((worker) => worker.kind === 'service' && worker.state === 'up').length;
  }

  /** Sends extra events on top of the normal traffic. */
  burst(count: number) {
    this.burstLeft += count;
  }

  /** Takes down one running service. Its event goes back to the front of the queue. */
  breakService(): boolean {
    const running = this.workers.filter((worker) => worker.kind === 'service' && worker.state === 'up');
    const worker = running.find((item) => item.event?.stage === 'working') ?? running[0];
    if (!worker) return false;
    if (worker.event) {
      const event = worker.event;
      this.move(event, 'queued');
      event.worker = -1;
      this.queue.unshift(event);
      this.retried += 1;
      worker.event = null;
    }
    this.setState(worker, 'down');
    return true;
  }

  /** Moves time forward in fixed ticks, so the result does not depend on the frame rate. */
  step(seconds: number) {
    this.clock += seconds;
    while (this.clock >= TICK) {
      this.clock -= TICK;
      this.tick();
    }
  }

  private tick() {
    this.arrive();
    this.advance();
    this.scale();
    this.assign();
  }

  private arrive() {
    this.untilNext -= TICK;
    if (this.untilNext > 0) return;
    const event: SystemEvent = {
      id: this.created,
      kind: this.random() < 0.22 ? 'question' : 'task',
      stage: 'toApi',
      time: 0,
      worker: -1,
    };
    this.created += 1;
    this.events.push(event);
    if (this.burstLeft > 0) this.burstLeft -= 1;
    this.untilNext = this.burstLeft > 0 ? 1 / BURST_PER_SECOND : (0.6 + this.random() * 0.8) / EVENTS_PER_SECOND;
  }

  private advance() {
    for (const event of this.events) {
      event.time += TICK;
      if (event.stage === 'queued' || event.time < DURATION[event.stage]) continue;
      if (event.stage === 'toApi') {
        this.move(event, 'toQueue');
      } else if (event.stage === 'toQueue') {
        this.move(event, 'queued');
        this.queue.push(event);
      } else if (event.stage === 'toWorker') {
        this.move(event, 'working');
      } else if (event.stage === 'working') {
        this.workers[event.worker].event = null;
        this.move(event, 'toStore');
      } else {
        this.done += 1;
      }
    }
    this.events = this.events.filter((event) => event.stage !== 'toStore' || event.time < DURATION.toStore);
  }

  private scale() {
    this.quietFor = this.queue.length === 0 ? this.quietFor + TICK : 0;
    for (const worker of this.workers) {
      worker.time += TICK;
      if (worker.state === 'starting' && worker.time >= START_TIME) this.setState(worker, 'up');
      if (worker.state === 'down' && worker.time >= REPAIR_TIME) this.setState(worker, 'starting');
      if (worker.core) continue;
      if (worker.state === 'off' && this.queue.length >= SCALE_UP_AT) this.setState(worker, 'starting');
      if (worker.state === 'up' && !worker.event && this.quietFor >= SCALE_DOWN_AFTER) this.setState(worker, 'off');
    }
  }

  private assign() {
    this.workers.forEach((worker, index) => {
      if (worker.state !== 'up' || worker.event) return;
      const wanted: EventKind = worker.kind === 'agent' ? 'question' : 'task';
      const position = this.queue.findIndex((event) => event.kind === wanted);
      if (position < 0) return;
      const [event] = this.queue.splice(position, 1);
      this.move(event, 'toWorker');
      event.worker = index;
      worker.event = event;
    });
  }

  private move(event: SystemEvent, stage: Stage) {
    event.stage = stage;
    event.time = 0;
  }

  private setState(worker: Worker, state: WorkerState) {
    worker.state = state;
    worker.time = 0;
  }
}
