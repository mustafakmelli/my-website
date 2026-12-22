import { courtyard, day, drift, night, type Petal, POOL, street, surface } from './house';
import { type Camera, Pen, type Point } from './pen';
import { Water } from './water';

type Stop = { at: Point; tilt: number; open: number };

/** Where the visitor stands at each step of the walk: on the street, at the door, in the courtyard, by the pool. */
const walk: Stop[] = [
  { at: [0, 1.65, 6.6], tilt: 0, open: 0 },
  { at: [0, 1.65, 0.6], tilt: 0.02, open: 1 },
  { at: [0, 1.8, -0.9], tilt: 0.08, open: 1 },
  { at: [0, 2.35, -3.4], tilt: 0.4, open: 1 },
];

const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Draws the house and connects it to scrolling, touch, theme and visibility. */
export const openHouse = (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const screen = canvas.getContext('2d')!;
  // The house is redrawn only a few times a second, like hand-made animation. The water moves on every frame.
  const paper = document.createElement('canvas').getContext('2d')!;
  const outdoors = document.createElement('canvas').getContext('2d')!;
  const drawing = new Pen(paper);
  const front = new Pen(outdoors);
  const pool = new Pen(screen);
  const water = new Water();
  const petals: Petal[] = Array.from({ length: 9 }, (_, i) => ({
    u: Math.cos(i * 2.4) * (0.35 + (i % 4) * 0.13),
    v: Math.sin(i * 2.4) * (0.35 + (i % 4) * 0.13),
    turn: i,
    du: 0,
    dv: 0,
  }));

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !calm;
  let visible = true;
  let frame = 0;
  let last = 0;
  let time = 0;
  let sheet = -1;
  let drawnAt = '';
  let look = 0;
  let wide = 0;
  let high = 0;

  const camera = (): { camera: Camera; open: number } => {
    const progress = Math.min(Math.max(-root.getBoundingClientRect().top / innerHeight, 0), walk.length - 1);
    const from = Math.min(Math.floor(progress), walk.length - 2);
    const part = smooth(progress - from);
    const [a, b] = [walk[from], walk[from + 1]];
    const tall = high > wide;
    // On the street the door stands beside the words, or below them on a tall screen.
    const outside = Math.max(0, 1 - progress);
    const aside = smooth(outside);
    const zoom = Math.min(high * 1.05, wide * (tall ? 1.7 : 0.8));
    const inside = Math.max(0, progress - 1);
    return {
      open: mix(a.open, b.open, Math.min(1, part * 1.7)),
      camera: {
        at: [0, mix(a.at[1], b.at[1], part), mix(a.at[2], b.at[2], part)],
        tilt: mix(a.tilt, b.tilt, part),
        zoom,
        centre: [
          wide * (0.5 + (tall ? 0 : 0.21 * aside + 0.1 * Math.min(1, inside))),
          high * (tall ? mix(0.42, 0.72, aside) : mix(0.5, 0.66, aside)),
        ],
      },
    };
  };

  const draw = () => {
    const now = camera();
    const colors = document.documentElement.classList.contains('dark') ? night : day;
    drawing.camera = front.camera = pool.camera = now.camera;
    drawing.ink = front.ink = pool.ink = colors.ink;
    const wanted = playing ? Math.floor(time * 6) : 0;
    const key = `${JSON.stringify(now)}${colors.ink}${wide}${high}`;
    if (wanted !== sheet || key !== drawnAt) {
      sheet = wanted;
      drawnAt = key;
      for (const pen of [drawing, front]) {
        pen.sheet = sheet % 3;
        pen.begin();
      }
      paper.fillStyle = colors.shade;
      paper.fillRect(0, 0, wide, high);
      if (now.open > 0.01) courtyard(drawing, colors, time, look);
      outdoors.clearRect(0, 0, wide, high);
      if (now.camera.at[2] > 0.15) street(front, colors, now.open);
    }
    screen.drawImage(paper.canvas, 0, 0);
    pool.sheet = sheet % 3;
    pool.begin();
    if (now.open > 0.01) surface(pool, colors, water, petals, time);
    screen.drawImage(outdoors.canvas, 0, 0);
  };

  const loop = (now: number) => {
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += seconds;
    // Drops from the fountain
    if (Math.random() < seconds * 9) {
      const angle = Math.random() * 6.3;
      water.touch(Math.cos(angle) * 0.36, Math.sin(angle) * 0.36, 0.09, 0.06);
    }
    water.advance(seconds);
    drift(petals, water, seconds);
    draw();
    frame = requestAnimationFrame(loop);
  };
  /** Runs only while it can be seen, to save battery. */
  const update = () => {
    cancelAnimationFrame(frame);
    if (playing && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    } else draw();
  };

  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    wide = Math.round(canvas.clientWidth * ratio);
    high = Math.round(canvas.clientHeight * ratio);
    for (const page of [canvas, paper.canvas, outdoors.canvas]) [page.width, page.height] = [wide, high];
    drawnAt = '';
    draw();
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(root);
  new MutationObserver(() => !playing && draw()).observe(document.documentElement, { attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', update);
  addEventListener('scroll', () => !playing && visible && draw(), { passive: true });

  let from: Point | undefined;
  const stir = (event: PointerEvent, force: number) => {
    const edge = canvas.getBoundingClientRect();
    const ratio = wide / edge.width;
    look = Math.max(-1, Math.min(1, (event.clientX / innerWidth) * 2 - 1));
    const spot = pool.ground((event.clientX - edge.left) * ratio, (event.clientY - edge.top) * ratio, POOL.level);
    if (!spot || pool.camera.at[2] > 0.15) return;
    const place = (point: Point) => [(point[0] - POOL.x) / POOL.radius, (point[2] - POOL.z) / POOL.radius];
    const [u, v] = place(spot);
    const [oldU, oldV] = place(from ?? spot);
    const steps = Math.min(8, Math.ceil(Math.hypot(u - oldU, v - oldV) / 0.06)) || 1;
    for (let i = 1; i <= steps; i++) water.touch(mix(oldU, u, i / steps), mix(oldV, v, i / steps), force, 0.1);
    from = spot;
  };
  root.addEventListener('pointermove', (event) => stir(event, 0.16));
  root.addEventListener('pointerdown', (event) => {
    from = undefined;
    stir(event, 1);
  });

  const pause = root.querySelector<HTMLButtonElement>('[data-action=pause]')!;
  pause.addEventListener('click', () => {
    playing = !playing;
    pause.toggleAttribute('data-paused', !playing);
    pause.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation');
    update();
  });
  pause.toggleAttribute('data-paused', !playing);
  if (!playing) pause.setAttribute('aria-label', 'Play the animation');

  const enter = root.querySelector<HTMLButtonElement>('[data-action=enter]')!;
  enter.addEventListener('click', () => {
    scrollTo({ top: root.offsetTop + innerHeight * 2, behavior: calm ? 'auto' : 'smooth' });
  });

  resize();
  update();
  root.dataset.ready = '';
};
