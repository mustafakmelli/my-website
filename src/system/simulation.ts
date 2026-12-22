/**
 * A small event-driven system: apps send events to an API, a queue holds them, services and an
 * AI agent work through the queue, and results are stored. It has no drawing code, so it can be tested.
 */

export type EventKind = 'task' | 'question';
/** `page` events are background traffic. `visitor` events come from what the visitor does. */
export type EventSource = 'page' | 'visitor';
export type Stage = 'toApi' | 'toQueue' | 'queued' | 'toWorker' | 'working' | 'toStore';
export type WorkerState = 'off' | 'starting' | 'up' | 'down';

export interface SystemEvent {
  id: number;
  kind: EventKind;
  source: EventSource;
  /** Text that travels with the event, such as a name. */
  label?: string;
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
const ENTER_PER_SECOND = 16;
const MAX_VISITOR_WAITING = 24;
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
  /** How many of the stored events carried a label. */
  named = 0;

  /** Called when an event is stored. */
  onStored: (event: SystemEvent) => void = () => {};

  private random: () => number;
  private eventsPerSecond: number;
  private clock = 0;
  private untilNext = 0;
  private untilEnter = 0;
  private outside: Pick<SystemEvent, 'kind' | 'source' | 'label'>[] = [];
  private quietFor = 0;

  constructor(random: () => number = Math.random, eventsPerSecond = 1.2) {
    this.random = random;
    this.eventsPerSecond = eventsPerSecond;
  }

  get runningServices() {
    return this.workers.filter((worker) => worker.kind === 'service' && worker.state === 'up').length;
  }

  /** Sends extra events on top of the normal traffic. */
  burst(count: number) {
    for (let i = 0; i < count; i++) this.outside.push({ kind: this.randomKind(), source: 'page' });
  }

  /** Sends one event for something the visitor did. Fast scrolling can't flood the system. */
  visit(kind: EventKind = 'task', label?: string) {
    const waiting = this.outside.filter((event) => event.source === 'visitor').length;
    if (label || waiting < MAX_VISITOR_WAITING) this.outside.push({ kind, source: 'visitor', label });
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
    this.untilEnter -= TICK;
    if (this.untilNext <= 0) {
      this.outside.push({ kind: this.randomKind(), source: 'page' });
      this.untilNext = (0.6 + this.random() * 0.8) / this.eventsPerSecond;
    }
    if (this.untilEnter > 0) return;
    const next = this.outside.shift();
    if (!next) return;
    this.events.push({ ...next, id: this.created, stage: 'toApi', time: 0, worker: -1 });
    this.created += 1;
    this.untilEnter = 1 / ENTER_PER_SECOND;
  }

  private randomKind(): EventKind {
    return this.random() < 0.22 ? 'question' : 'task';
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
        if (event.label) this.named += 1;
        this.onStored(event);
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
