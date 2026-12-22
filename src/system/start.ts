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
    done: root.querySelector<HTMLElement>('[data-count=done]')!,
  };
  const status = root.querySelector<HTMLElement>('[data-status]')!;
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`[data-action=${name}]`)!;

  // The drawing library is large, so the text shows first and this loads after it.
  const { createScene } = await import('./scene');
  const simulation = new Simulation();
  // Start with events already on their way.
  simulation.step(9);
  const views = panels.map((panel) => panel.dataset.view as View);
  const scene = createScene(canvas, simulation, views, labels);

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
      done: simulation.done,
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
    say('30 events are on their way. Watch new services start.');
    if (!playing) setPlaying(true);
  });
  button('break').addEventListener('click', () => {
    say(
      simulation.breakService()
        ? 'A service went down. Its work went back to the queue.'
        : 'Every service is already down. They restart by themselves.'
    );
    if (!playing) setPlaying(true);
  });
  button('pause').addEventListener('click', () => setPlaying(!playing));

  readScroll();
  setPlaying(playing);
  root.dataset.ready = '';
};
