import { Coffee } from './coffee';
import { courtyard, type RoomName } from './courtyard';
import { Effects, sunlight } from './effects';
import { Flock } from './flock';
import { Backgammon, type Move } from './game';
import { type Glass, glassRoom, sets } from './glass';
import { guest } from './guest';
import { kitchen } from './kitchen';
import { Loom, ROWS, SIZE } from './loom';
import { jarMiddle, jars, pantry } from './pantry';
import { Pen, type Point } from './pen';
import { drift, frighten, type Petal, POOL, school, surface, swimOn } from './pool';
import { openPrinter } from './printer';
import { pigeons, roof } from './roof';
import { box, day, facing, night } from './shapes';
import { moodAt, Sound } from './sound';
import { street } from './street';
import { cameraAt, follow, LAST, placeOn, startOf, STAY } from './walk';
import { insidePool, Water } from './water';
import { type Cloth, workshop } from './workshop';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before `from`, 1 after `to`, and smooth in between. */
const ease = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Draws the house and connects it to scrolling, touch, theme and visibility. */
export const openHouse = (root: HTMLElement) => {
  const canvas = root.querySelector('canvas')!;
  const printer = innerHeight < 520 ? undefined : openPrinter(canvas);
  if (!printer) {
    // Without the drawing, the notes follow each other as plain text.
    root.classList.add('plain');
    return;
  }
  canvas.addEventListener('webglcontextlost', () => root.classList.add('plain'));
  const pen = new Pen(printer);
  const water = new Water();
  const fish = school(6);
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
  let wide = 0;
  let high = 0;
  /** Pixels of the drawing in one pixel of the page. It goes down when a device cannot keep up. */
  let ratio = Math.min(devicePixelRatio || 1, 2);
  /** Where the visitor looks, from -1 to 1. The house follows a moment later. */
  const wanted: [number, number] = [0, 0];
  const look: [number, number] = [0, 0];

  const flock = new Flock(64, [1.5, 13.4, -31]);
  for (let i = 0; i < 160; i++) flock.step(0.05);
  const game = new Backgammon();
  let dice: number[] = [];
  let moves: Move[] = [];
  let moving = 0;
  let chosen = -1;
  let out = 0;

  const loom = new Loom();
  let cloth: Cloth = { rows: [], wild: false };
  let woven = 0;
  let weaving = false;

  const coffee = new Coffee();
  let serving = 0;
  let glass: Glass = { now: 0, before: 0, part: 1 };

  let tumble = 0;
  const effects = new Effects();
  let sound: Sound | undefined;
  /** Plays something now, if the visitor has turned the sound on. */
  const hear = (play: (sound: Sound, now: number) => void) => {
    if (sound && speaker?.state === 'running') play(sound, sound.context.currentTime + 0.01);
  };
  let speaker: AudioContext | undefined;

  const doorsAt = (scene: number) => ({
    kitchen: ease(2.3, 2.7, scene) * (1 - ease(3.3, 3.6, scene)),
    pantry: ease(3.5, 3.85, scene) * (1 - ease(4.2, 4.6, scene)),
    workshop: ease(5.35, 5.75, scene) * (1 - ease(6.2, 6.5, scene)),
    glass: ease(6.45, 6.8, scene) * (1 - ease(7.2, 7.6, scene)),
  });
  /** The page and the drawing can have slightly different heights on phones, so both are measured by the drawing. */
  const screens = () => -root.getBoundingClientRect().top / (canvas.clientHeight || innerHeight);
  /** Where the visitor stands. It follows the scroll at a walking pace. */
  let scene = placeOn(screens());

  const label = root.querySelector<HTMLElement>('[data-tag]')!;
  const picture = () => {
    const colors = document.documentElement.classList.contains('dark') ? night : day;
    if (pen.ink !== colors.ink) {
      pen.forget();
      prepare();
    }
    pen.ink = colors.ink;
    pen.camera = cameraAt(scene, wide, high, look);
    const [aside] = look;
    const { at } = pen.camera;
    const open = ease(0, 0.4, scene);
    const outside = at[2] > 0.15;
    if (!printer.quiet) printer.begin(pen.camera, [wide, high], ratio, time, Math.floor(time * 5) % 3);
    pen.begin();
    label.hidden = true;
    if (at[1] > 3.2) roof(pen, colors, time, aside, ease(3.4, 8.5, at[1]));
    else pen.wash(facing(-40)(box(-90, -20, 90, 60)), colors.sky, 0);
    if (open > 0.01) {
      const near = (from: number, to: number, show: () => void) => () => {
        if (scene > from && scene < to) show();
      };
      const show: Record<RoomName, () => void> = {
        guest: near(0, 7, () => {
          const move = moves[0];
          guest(pen, colors, time, aside, shown, dice, move && { move, part: ease(0, 1, moving) }, tumble);
        }),
        pantry: near(3.4, 4.7, () =>
          pantry(pen, colors, time, aside, {
            chosen,
            out: ease(0, 1, out),
            label: ({ x, y }, name) => {
              label.hidden = false;
              label.textContent = name;
              const half = label.offsetWidth / 2 + 8;
              const left = Math.min(canvas.clientWidth - half, Math.max(half, x / ratio));
              label.style.transform = `translate(${left}px, ${y / ratio}px) translate(-50%, -100%)`;
            },
          })
        ),
        workshop: near(5.2, 6.6, () => workshop(pen, colors, time, aside, loom, cloth, woven)),
        kitchen: near(2.2, 3.7, () => kitchen(pen, colors, time, aside, coffee)),
        glass: near(6.4, 7.7, () => glassRoom(pen, colors, time, aside, glass)),
      };
      courtyard(pen, colors, time, aside, { doors: doorsAt(scene), draw: show });
      const inCourtyard = Math.abs(at[0]) < 5 && at[2] > -12.8;
      if (inCourtyard && at[2] > POOL.z - 0.5) surface(pen, colors, water, petals, fish, time);
      if (inCourtyard && at[1] < 6) sunlight(pen, colors, time);
    }
    if (at[1] > 5) {
      // The birds fly behind the walls until the visitor is above them
      const sky = [-1, 1].map((way): Point => [way * 60, 6.95, -19.7]);
      pen.within([[...sky, [60, 60, -19.7], [-60, 60, -19.7]]], () => pigeons(pen, colors, flock));
    }
    if (open > 0.01) effects.draw(pen, colors);
    if (outside) street(pen, colors, open, time);
    pen.flush();
  };
  const draw = () => {
    if (!playing) scene = placeOn(screens());
    picture();
    showNotes();
  };

  /** Draws every room ahead of time, one after the other, so that no door opens with a delay. */
  let preparing = 0;
  const prepare = () => {
    clearTimeout(preparing);
    const rooms = [1, 3, 4, 6, 7, LAST];
    const next = () => {
      const room = rooms.shift();
      if (room === undefined) return;
      const here = scene;
      scene = room;
      printer.quiet = true;
      picture();
      printer.quiet = false;
      scene = here;
      preparing = window.setTimeout(next, 60);
    };
    preparing = window.setTimeout(next, 120);
  };

  const notes = [...root.querySelectorAll<HTMLElement>('[data-scene]')].map((note) => ({
    note,
    scene: Number(note.dataset.scene),
    seen: '',
  }));
  /** A note appears when the visitor arrives, and goes when they walk on. */
  const showNotes = () => {
    for (const one of notes) {
      const seen = (1 - ease(0.1, 0.34, Math.abs(scene - one.scene))).toFixed(2);
      if (seen === one.seen) continue;
      one.seen = seen;
      one.note.style.opacity = seen;
      one.note.style.visibility = seen === '0.00' ? 'hidden' : '';
    }
  };

  /** The game already knows the result of a roll. The board shows it one checker at a time. */
  let shown = new Backgammon();
  const land = () => {
    moves.shift();
    if (moves.length) shown.play(moves[0]);
  };

  /** Draws fewer pixels when the last second was too slow for this device. */
  let [slow, counted] = [0, 0];
  const measure = (seconds: number) => {
    slow += seconds;
    if (++counted < 50) return;
    if (slow / counted > 0.024 && ratio > 1) {
      ratio = Math.max(1, ratio * 0.78);
      resize();
    }
    slow = counted = 0;
  };

  let loud = false;
  const loop = (now: number) => {
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += seconds;
    measure(seconds);
    scene = follow(scene, placeOn(screens()), seconds);
    for (const i of [0, 1]) look[i] += (wanted[i] - look[i]) * (1 - Math.exp(-seconds * 3));
    if (scene > 0.3 && scene < 3) {
      // Drops from the fountain
      if (Math.random() < seconds * 9) {
        const angle = Math.random() * 6.3;
        water.touch(Math.cos(angle) * 0.36, Math.sin(angle) * 0.36, 0.09, 0.06);
      }
      water.advance(seconds);
      drift(petals, water, seconds);
      swimOn(fish, seconds, time);
    }
    if (scene > 7.2) flock.step(seconds);
    if (chosen >= 0) out = Math.min(1, out + seconds * 2.2);
    const indoors = [3, 4, 6, 7].some((room) => Math.abs(scene - room) < 0.35);
    if (scene > 0.2 && scene < 7.5 && !indoors)
      effects.drift(seconds, document.documentElement.classList.contains('dark'));
    effects.step(seconds);
    hear((sound, now) => sound.advance(now, moodAt(scene)));
    tumble = Math.max(0, tumble - seconds / 0.6);
    if (glass.part < 1) glass = { ...glass, part: Math.min(1, glass.part + seconds / 1.8) };
    if (scene > 2 && scene < 4) serve(seconds);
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
    wide = canvas.width = Math.round(canvas.clientWidth * ratio);
    high = canvas.height = Math.round(canvas.clientHeight * ratio);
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
    if (event.pointerType === 'mouse') {
      wanted[0] = Math.max(-1, Math.min(1, (event.clientX / innerWidth) * 2 - 1));
      wanted[1] = Math.max(-1, Math.min(1, (event.clientY / innerHeight) * 2 - 1));
    }
    const spot = pen.ground((event.clientX - edge.left) * ratio, (event.clientY - edge.top) * ratio, POOL.level);
    if (!spot || scene < 0.6 || scene > 2.4) return;
    const place = (point: Point) => [(point[0] - POOL.x) / POOL.radius, (point[2] - POOL.z) / POOL.radius];
    const [u, v] = place(spot);
    const [oldU, oldV] = place(from ?? spot);
    const steps = Math.min(8, Math.ceil(Math.hypot(u - oldU, v - oldV) / 0.06)) || 1;
    for (let i = 1; i <= steps; i++) water.touch(mix(oldU, u, i / steps), mix(oldV, v, i / steps), force, 0.1);
    from = spot;
    const inside = insidePool(u, v);
    if (inside && force === 1) {
      frighten(fish, u, v);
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
    goTo(1);
  });

  /** Scrolls to a scene at a walking pace. The visitor can take over at any moment. */
  let trip = 0;
  const stop = () => cancelAnimationFrame(trip);
  for (const name of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(name, stop, { passive: true });
  const goTo = (next: number) => {
    stop();
    const unit = canvas.clientHeight;
    const from = scrollY;
    const to = root.offsetTop + (next > LAST ? startOf(LAST) + STAY + 1 : startOf(next) + STAY * 0.35) * unit;
    if (!playing) return scrollTo({ top: to, behavior: 'instant' });
    const long = next > LAST ? 1200 : 3800;
    let begun = 0;
    const walkOn = (now: number) => {
      begun ||= now;
      const part = Math.min(1, (now - begun) / long);
      scrollTo({ top: from + (to - from) * (part * 0.6 + ease(0, 1, part) * 0.4), behavior: 'instant' });
      if (part < 1) trip = requestAnimationFrame(walkOn);
    };
    trip = requestAnimationFrame(walkOn);
  };
  const next = root.querySelector<HTMLButtonElement>('[data-action=next]')!;
  const names: string[] = JSON.parse(next.dataset.names!);
  next.addEventListener('click', () => goTo(Math.round(placeOn(screens())) + 1));
  const showNext = () => {
    const here = Math.round(placeOn(screens()));
    const name = names[here + 1];
    next.hidden = here === 0;
    const text = name ? `Next: ${name}` : 'Leave the house';
    if (next.textContent !== text) next.textContent = text;
  };
  addEventListener('scroll', showNext, { passive: true });
  showNext();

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
    say(
      'find',
      `Found the ${jars[index].name}: ${shelf} shelf, jar ${(index % 6) + 1}. Opened 1 jar, not ${jars.length}.`
    );
  };
  press('find', () => choose((chosen + 1 + Math.floor(Math.random() * (jars.length - 1))) % jars.length));

  press('roll', () => {
    if (moves.length) return;
    if (game.off[1] === 15 || game.off[-1] === 15) {
      game.reset();
      shown = new Backgammon();
    }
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

  press('order', () => {
    const cups = 8;
    if (coffee.waiting > 7) return say('order', 'The counter is full. Let the pots catch up.');
    coffee.order(cups);
    serving += cups;
    say('order', `${serving} guests are here. The coffee pots appear on the fire.`);
    if (playing) return;
    do coffee.step(0.05);
    while (coffee.pots.length);
    served();
  });
  const served = () => {
    say('order', `${coffee.most} pots came, filled all ${serving} cups and left. The fire is out.`);
    serving = 0;
  };
  const serve = (seconds: number) => {
    const filled = coffee.step(seconds);
    if (filled) hear((sound, now) => sound.cup(now));
    if (serving && !coffee.pots.length) served();
  };

  press('glass', () => {
    const now = (glass.now + 1) % sets.length;
    glass = { now, before: glass.now, part: playing ? 0 : 1 };
    hear((sound, at) => sound.glass(at));
    say('glass', '1 change, 5 windows updated.');
  });

  press('clap', () => {
    flock.scare();
    if (!calm) effects.feathers(flock.birds.filter((_, i) => i % 2 === 0).map((bird) => bird.at));
    hear((sound, now) => sound.clap(now));
    if (!playing) for (let i = 0; i < 20; i++) flock.step(0.05);
    say('clap', 'They scatter, and then they find each other.');
  });

  canvas.addEventListener('click', (event) => {
    if (Math.abs(scene - 4) > 0.2) return;
    const edge = canvas.getBoundingClientRect();
    const [x, y] = [(event.clientX - edge.left) * ratio, (event.clientY - edge.top) * ratio];
    const index = jars.findIndex((_, i) => {
      const spot = pen.spot(jarMiddle(i));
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
