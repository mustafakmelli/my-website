import type { Label, View } from './scene';
import { Simulation } from './simulation';

/** Connects the scene to the page: scrolling, buttons, counters, theme and visibility. */
export const startSystem = async (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const panels = [...root.querySelectorAll<HTMLElement>('[data-view]')];
  const labels: Label[] = [...root.querySelectorAll<HTMLElement>('[data-label]')].map((element) => ({
    view: element.dataset.label as View,
    element,
  }));
  const counters = {
    waiting: root.querySelector<HTMLElement>('[data-count=waiting]')!,
    services: root.querySelector<HTMLElement>('[data-count=services]')!,
    yours: root.querySelector<HTMLElement>('[data-count=yours]')!,
  };
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`[data-action=${name}]`)!;

  // The drawing library is large, so the text shows first and this loads after it.
  const { createScene } = await import('./scene');
  const simulation = new Simulation(Math.random, 0.7);
  let yours = 0;
  // Start with events already on their way.
  simulation.step(9);
  const views = panels.map((panel) => panel.dataset.view as View);
  const scene = createScene(canvas, simulation, views, labels, root.querySelector<HTMLElement>('[data-tag]')!);

  const fit = () => {
    const stage = canvas.getBoundingClientRect().top;
    const intro = root.querySelector('[data-intro]')!;
    // The intro scrolls away while the stage stays, so its place at the top of the page counts.
    const introBottom = intro.getBoundingClientRect().bottom - root.getBoundingClientRect().top;
    scene.resize(introBottom, root.querySelector('.controls')!.getBoundingClientRect().top - stage);
  };
  fit();

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !calm;
  let visible = true;
  let frame = 0;
  let last = 0;

  const readScroll = () => {
    const progress = -root.getBoundingClientRect().top / innerHeight;
    scene.setProgress(Math.min(Math.max(progress, 0), views.length));
  };
  const showCounters = () => {
    const values = {
      waiting: simulation.queue.length,
      services: simulation.runningServices,
      yours,
    };
    for (const [name, value] of Object.entries(values)) {
      const element = counters[name as keyof typeof counters];
      if (element.textContent !== String(value)) element.textContent = String(value);
    }
  };
  const still = () => {
    scene.draw(0);
    showCounters();
  };
  const loop = (now: number) => {
    const seconds = Math.min((now - last) / 1000, 0.25);
    last = now;
    simulation.step(seconds);
    readScroll();
    scene.draw(seconds);
    showCounters();
    frame = requestAnimationFrame(loop);
  };
  /** Runs only while it can be seen, to save battery. */
  const update = () => {
    cancelAnimationFrame(frame);
    if (playing && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    } else {
      still();
    }
  };
  const setPlaying = (value: boolean) => {
    playing = value;
    button('pause').setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
    button('pause').toggleAttribute('data-paused', !playing);
    update();
  };

  addEventListener(
    'scroll',
    () => {
      if (playing || !visible) return;
      readScroll();
      still();
    },
    { passive: true }
  );
  new ResizeObserver(() => {
    fit();
    readScroll();
    if (!playing) still();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(root);
  new MutationObserver(() => {
    scene.recolor();
    if (!playing) still();
  }).observe(document.documentElement, { attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', update);
  if (matchMedia('(hover: hover)').matches && !calm) {
    root.addEventListener('pointermove', (event) =>
      scene.setPointer((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1)
    );
  }

  let statusTimer = 0;
  const say = (text: string) => {
    status.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => (status.textContent = ''), 6000);
  };
  button('burst').addEventListener('click', () => {
    simulation.burst(30);
    say('Rush hour. Watch more shops open.');
    if (!playing) setPlaying(true);
  });
  button('break').addEventListener('click', () => {
    say(
      simulation.breakService() ? 'A shop closed. Its work is back in line.' : 'All shops are closed. They will reopen.'
    );
    if (!playing) setPlaying(true);
  });
  root.querySelector<HTMLFormElement>('form')!.addEventListener('submit', (event) => {
    event.preventDefault();
    const field = root.querySelector<HTMLInputElement>('#visitor-name')!;
    const name = field.value.trim();
    if (!name) return;
    simulation.visit('question', name);
    yours += 1;
    field.value = '';
    // On a phone this closes the keyboard, which would cover the model
    field.blur();
    say(`${name} is on the way. Follow the name.`);
    if (!playing) setPlaying(true);
  });
  simulation.onStored = (event) => {
    if (event.label) say(`Marhaba, ${event.label}. Your window is red.`);
  };

  // What the visitor does becomes traffic. Nothing is sent anywhere or saved.
  const visit = () => {
    if (!playing || !visible) return;
    simulation.visit();
    yours += 1;
  };
  let scrolled = scrollY;
  addEventListener(
    'scroll',
    () => {
      if (Math.abs(scrollY - scrolled) < 240) return;
      scrolled = scrollY;
      visit();
    },
    { passive: true }
  );
  addEventListener('pointerdown', visit);
  addEventListener('keydown', (event) => {
    if (!event.repeat) visit();
  });

  button('pause').addEventListener('click', () => setPlaying(!playing));

  readScroll();
  setPlaying(playing);
  root.dataset.ready = '';
};
