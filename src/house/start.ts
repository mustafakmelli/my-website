import { courtyard } from './courtyard';
import { Effects, sunlight } from './effects';
import { Flock } from './flock';
import { Backgammon, type Move } from './game';
import { guest } from './guest';
import { Loom, ROWS, SIZE } from './loom';
import { jarMiddle, jars, pantry } from './pantry';
import { type Camera, Pen, type Point } from './pen';
import { drift, type Petal, POOL, surface } from './pool';
import { pigeons, roof } from './roof';
import { day, night } from './shapes';
import { moodAt, Sound } from './sound';
import { street } from './street';
import { glide, walk } from './walk';
import { insidePool, Water } from './water';
import { type Cloth, workshop } from './workshop';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `from`, 1 after `to`, and smooth in between. */
const ease = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const pages = walk.map((stop) => stop.page);
const rests = walk.map((stop) => Boolean(stop.rest));

/** Draws the house and connects it to scrolling, touch, theme and visibility. */
export const openHouse = (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const screen = canvas.getContext('2d')!;
  // The house is redrawn only a few times a second, like hand-made animation. The water moves on every frame.
  const paper = document.createElement('canvas').getContext('2d')!;
  const outdoors = document.createElement('canvas').getContext('2d')!;
  const drawing = new Pen(paper);
  const front = new Pen(outdoors);
  const live = new Pen(screen);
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

  const flock = new Flock(64, [1.5, 13.4, -31]);
  for (let i = 0; i < 160; i++) flock.step(0.05);
  const game = new Backgammon();
  let dice: number[] = [];
  let moves: Move[] = [];
  let moving = 0;
  let rolls = 0;
  let chosen = -1;
  let out = 0;

  const loom = new Loom();
  let cloth: Cloth = { rows: [], wild: false };
  let woven = 0;
  let weaving = false;
  let marks = 0;

  let tumble = 0;
  const effects = new Effects();
  let sound: Sound | undefined;
  /** Plays something now, if the visitor has turned the sound on. */
  const hear = (play: (sound: Sound, now: number) => void) => {
    if (sound && speaker?.state === 'running') play(sound, sound.context.currentTime + 0.01);
  };
  let speaker: AudioContext | undefined;

  const doorsAt = (page: number) => ({
    street: ease(0, 0.6, page),
    pantry: ease(3.35, 4, page) * (1 - ease(4.9, 5.4, page)),
    workshop: ease(6, 6.65, page) * (1 - ease(7.5, 8, page)),
  });
  const pageNow = () => Math.min(Math.max(-root.getBoundingClientRect().top / innerHeight, 0), pages[pages.length - 1]);
  const camera = (page: number): Camera => {
    const along = (pick: (stop: (typeof walk)[number]) => number) => glide(pages, walk.map(pick), rests, page);
    const tall = high > wide;
    return {
      at: [along((stop) => stop.at[0]), along((stop) => stop.at[1]), along((stop) => stop.at[2])],
      tilt: along((stop) => stop.tilt),
      zoom: Math.min(high * 1.05, wide * (tall ? along((stop) => stop.tall) : 0.8)),
      centre: [
        wide * (tall ? 0.5 : along((stop) => stop.middle[0])),
        high * along((stop) => stop.middle[tall ? 2 : 1]),
      ],
    };
  };

  const draw = () => {
    const page = pageNow();
    const colors = document.documentElement.classList.contains('dark') ? night : day;
    const now = camera(page);
    drawing.camera = front.camera = live.camera = now;
    drawing.ink = front.ink = live.ink = colors.ink;
    const doors = doorsAt(page);
    const open = doors.street;
    const [, eye, z] = now.at;
    const outside = z > 0.15;
    const wanted = playing ? Math.floor(time * 6) : 0;
    const key = [
      page,
      colors.ink,
      wide,
      high,
      chosen,
      out > 0.99,
      moves.length,
      game.turn,
      rolls,
      marks,
      loom.finished,
      woven,
      Math.floor(tumble * 14),
    ].join();
    if (wanted !== sheet || key !== drawnAt) {
      sheet = wanted;
      drawnAt = key;
      for (const pen of [drawing, front]) {
        pen.sheet = sheet % 3;
        pen.begin();
      }
      paper.fillStyle = colors.shade;
      paper.fillRect(0, 0, wide, high);
      if (eye > 3.2) roof(drawing, colors, time, look, ease(3.4, 8.5, eye));
      if (open > 0.01)
        courtyard(drawing, colors, time, look, {
          doors,
          guest: () => {
            const move = moves[0];
            guest(drawing, colors, time, look, shown, dice, move && { move, part: ease(0, 1, moving) }, tumble);
          },
          workshop: () => {
            if (page > 5.95 && page < 8.1) workshop(drawing, colors, time, look, loom, cloth, woven);
          },
          pantry: () => {
            if (page > 3.3 && page < 5.5) pantry(drawing, colors, time, look, chosen, ease(0, 1, out));
          },
        });
      if (page < 6.6 && open > 0.01 && (page < 4 || page > 4.8)) sunlight(drawing, colors, time);
      outdoors.clearRect(0, 0, wide, high);
      if (outside) street(front, colors, open);
    }
    screen.drawImage(paper.canvas, 0, 0);
    live.sheet = sheet % 3;
    live.begin();
    if (open > 0.01 && z > POOL.z - 0.5) surface(live, colors, water, petals, time);
    if (eye > 5) {
      // The birds fly behind the walls until the visitor is above them
      screen.save();
      screen.beginPath();
      const wall = live.spot([0, 6.95, -19.7]);
      screen.rect(0, 0, wide, wall ? wall.y : high);
      screen.clip();
      pigeons(live, colors, flock);
      screen.restore();
    }
    if (open > 0.01) effects.draw(live, colors);
    if (outside) screen.drawImage(outdoors.canvas, 0, 0);
  };

  /** The game already knows the result of a roll. The board shows it one checker at a time. */
  let shown = new Backgammon();
  const land = () => {
    moves.shift();
    if (moves.length) shown.play(moves[0]);
  };

  let ajar = doorsAt(pageNow());
  let loud = false;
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
    if (pageNow() > 7.5) flock.step(seconds);
    if (chosen >= 0) out = Math.min(1, out + seconds * 2.2);
    const page = pageNow();
    if (page > 0.3 && page < 6.8 && Math.abs(page - 4.4) > 0.6)
      effects.drift(seconds, document.documentElement.classList.contains('dark'));
    effects.step(seconds);
    const doors = doorsAt(page);
    if ((['street', 'pantry', 'workshop'] as const).some((name) => doors[name] > 0.06 && ajar[name] <= 0.06))
      hear((sound, now) => sound.creak(now));
    ajar = doors;
    hear((sound, now) => sound.advance(now, moodAt(page)));
    tumble = Math.max(0, tumble - seconds / 0.6);
    if (weaving) {
      const row = Math.floor(woven);
      woven = Math.min(ROWS, woven + seconds * 6);
      if (Math.floor(woven) > row) hear((sound, now) => sound.weave(now));
      if (woven === ROWS) finish();
    }
    if (moves.length && !tumble) {
      moving += seconds * 1.9;
      if (moving >= 1) {
        moving = 0;
        land();
        hear((sound, now) => sound.checker(now));
      }
    }
    draw();
    frame = requestAnimationFrame(loop);
  };
  /** Runs only while it can be seen, to save battery. The sound stops with the picture. */
  const update = () => {
    cancelAnimationFrame(frame);
    const awake = playing && visible && !document.hidden && loud;
    if (awake) speaker?.resume();
    else speaker?.suspend();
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
  let rippled = 0;
  const stir = (event: PointerEvent, force: number) => {
    const edge = canvas.getBoundingClientRect();
    const ratio = wide / edge.width;
    look = Math.max(-1, Math.min(1, (event.clientX / innerWidth) * 2 - 1));
    const spot = live.ground((event.clientX - edge.left) * ratio, (event.clientY - edge.top) * ratio, POOL.level);
    if (!spot || live.camera.at[2] > 0.15 || live.camera.at[2] < POOL.z) return;
    const place = (point: Point) => [(point[0] - POOL.x) / POOL.radius, (point[2] - POOL.z) / POOL.radius];
    const [u, v] = place(spot);
    const [oldU, oldV] = place(from ?? spot);
    const steps = Math.min(8, Math.ceil(Math.hypot(u - oldU, v - oldV) / 0.06)) || 1;
    for (let i = 1; i <= steps; i++) water.touch(mix(oldU, u, i / steps), mix(oldV, v, i / steps), force, 0.1);
    from = spot;
    const inside = insidePool(u, v);
    if (inside && force === 1) {
      if (!calm) effects.splash([spot[0], POOL.level + 0.05, spot[2]], 1);
      hear((sound, now) => sound.splash(now, 1));
    } else if (inside && time - rippled > 0.22) {
      rippled = time;
      hear((sound, now) => sound.splash(now, 0.25));
    }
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

  const soundButton = root.querySelector<HTMLButtonElement>('[data-action=sound]')!;
  const setSound = (on: boolean) => {
    loud = on;
    if (on && !speaker) {
      // Browsers allow sound only after a click, so nothing is prepared before one.
      speaker = new AudioContext();
      sound = new Sound(speaker);
    }
    soundButton.toggleAttribute('data-on', on);
    soundButton.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on');
    if (on && !playing) pause.click();
    else update();
  };
  soundButton.addEventListener('click', () => {
    quiet = loud;
    setSound(!loud);
  });
  /** The visitor turned the sound off, so opening the door does not turn it on again. */
  let quiet = false;

  const enter = root.querySelector<HTMLButtonElement>('[data-action=enter]')!;
  enter.addEventListener('click', () => {
    if (!quiet && !calm) setSound(true);
    scrollTo({ top: root.offsetTop + innerHeight * 2, behavior: calm ? 'auto' : 'smooth' });
  });

  const say = (name: string, text: string) => (root.querySelector(`[data-said=${name}]`)!.textContent = text);
  const press = (name: string, action: () => void) =>
    root.querySelector(`[data-action=${name}]`)!.addEventListener('click', () => {
      action();
      if (!playing) draw();
    });

  const choose = (index: number) => {
    chosen = index;
    hear((sound, now) => sound.jar(now));
    out = playing ? 0 : 1;
    const shelf = ['bottom', 'second', 'third', 'top'][Math.floor(index / 6)];
    say('find', `Found the ${jars[index].name}: ${shelf} shelf, jar ${(index % 6) + 1}.`);
  };
  press('find', () => choose((chosen + 1 + Math.floor(Math.random() * (jars.length - 1))) % jars.length));

  press('roll', () => {
    if (moves.length) return;
    if (game.off[1] === 15 || game.off[-1] === 15) {
      game.reset();
      shown = new Backgammon();
    }
    rolls++;
    const { dice: rolled, played, seen, side, won } = game.roll();
    dice = rolled;
    const who = side === 1 ? 'White' : 'Green';
    hear((sound, now) => sound.dice(now));
    if (playing) {
      tumble = 1;
      moves = [...played];
      moving = 0;
      if (moves.length) shown.play(moves[0]);
    } else for (const move of played) shown.play(move);
    const result = won ? 'and won the game' : played.length ? `and played ${played.length}` : 'but none was possible';
    const looked = seen === 1 ? '1 move' : `${seen} moves`;
    say(
      'roll',
      `${who} rolled ${rolled.join(' and ')}. The agent ${seen ? `checked ${looked} ` : 'looked for a move, '}${result}.`
    );
  });

  const holes = [...root.querySelectorAll<HTMLButtonElement>('[data-hole]')];
  const swatches = [...root.querySelectorAll<SVGRectElement>('[data-wanted] rect')];
  const weaveButton = root.querySelector<HTMLButtonElement>('[data-action=weave]')!;
  /** The order is finished, and the next one has not been taken yet. */
  let waiting = false;
  const showCard = (wrong: readonly number[]) => {
    const wanted = loom.wanted;
    holes.forEach((hole, i) => {
      const [row, column] = [Math.floor(i / SIZE), i % SIZE];
      hole.setAttribute('aria-pressed', String(loom.card[row][column]));
      hole.toggleAttribute('data-wrong', wrong.includes(row + 1));
    });
    swatches.forEach((stitch, i) => (stitch.style.opacity = wanted[Math.floor(i / SIZE)][i % SIZE] ? '1' : '0'));
    root.querySelector('[data-order]')!.textContent = `The order: ${loom.order.name}`;
    marks++;
  };
  const list = (rows: readonly number[]) => new Intl.ListFormat('en').format(rows.map(String));
  const missingRows = () => `Rows ${list(loom.mistakes())} of the card are empty. Copy them from the order.`;
  /** The cloth is ready, so compare it with the order. */
  const finish = () => {
    weaving = false;
    const wrong = loom.mistakes();
    if (cloth.wild)
      say('weave', `The loom had to guess. ${loom.matching(cloth.rows)} of ${ROWS} rows match the order.`);
    else if (wrong.length) {
      say(
        'weave',
        `Row${wrong.length > 1 ? 's' : ''} ${list(wrong)} did not match the order. Fix the card and try again.`
      );
      showCard(wrong);
    } else {
      say('weave', `All ${ROWS} rows match the order. It now hangs on the loom.`);
      if (!calm) effects.threads(2.2, [-3.95, 2, -15.6]);
      hear((sound, now) => sound.finished(now));
      loom.finished++;
      weaveButton.textContent = 'Next';
      waiting = true;
    }
  };
  const weave = (wild: boolean) => {
    if (weaving) return;
    if (waiting && !wild) {
      weaveButton.textContent = 'Weave';
      waiting = false;
      loom.takeOrder();
      [woven, cloth] = [0, { rows: [], wild: false }];
      showCard([]);
      say('weave', missingRows());
      return;
    }
    cloth = { rows: wild ? loom.guess() : loom.weave(), wild };
    showCard([]);
    woven = playing ? 0.01 : ROWS;
    weaving = true;
    say('weave', wild ? 'Weaving without a card.' : 'Weaving what the card says.');
    if (!playing) finish();
  };
  press('weave', () => weave(false));
  press('guess', () => weave(true));
  holes.forEach((hole, i) =>
    hole.addEventListener('click', () => {
      if (weaving || waiting) return;
      loom.mark(Math.floor(i / SIZE), i % SIZE);
      showCard([]);
      if (!playing) draw();
    })
  );
  showCard([]);
  say('weave', missingRows());

  press('clap', () => {
    flock.scare();
    if (!calm) effects.feathers(flock.birds.filter((_, i) => i % 2 === 0).map((bird) => bird.at));
    hear((sound, now) => sound.clap(now));
    if (!playing) for (let i = 0; i < 20; i++) flock.step(0.05);
    say('clap', 'They scatter, and then they find each other.');
  });

  canvas.addEventListener('click', (event) => {
    if (Math.abs(pageNow() - 4.4) > 0.35) return;
    const edge = canvas.getBoundingClientRect();
    const ratio = wide / edge.width;
    const [x, y] = [(event.clientX - edge.left) * ratio, (event.clientY - edge.top) * ratio];
    const index = jars.findIndex((_, i) => {
      const spot = live.spot(jarMiddle(i));
      return spot && Math.abs(spot.x - x) < spot.scale * 0.22 && Math.abs(spot.y - y) < spot.scale * 0.27;
    });
    if (index < 0) return;
    choose(index);
    if (!playing) draw();
  });

  resize();
  update();
  root.dataset.ready = '';
};
