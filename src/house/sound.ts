/** Every sound of the house, made from noise and simple tones while the page runs. There is no music, and there are no recordings. */
export type Mood = {
  /** How open the street door is. A closed door lets only the low sounds through. */
  open: number;
  water: number;
  birds: number;
  wind: number;
};

const SCENES: readonly (readonly [scene: number, mood: Mood])[] = [
  [0, { open: 0, water: 0.7, birds: 0.8, wind: 0.35 }],
  [0.5, { open: 1, water: 0.5, birds: 0.8, wind: 0.2 }],
  [1, { open: 1, water: 0.7, birds: 1, wind: 0.1 }],
  [2, { open: 1, water: 1, birds: 0.7, wind: 0.1 }],
  [3, { open: 1, water: 0.2, birds: 0.2, wind: 0 }],
  [4, { open: 1, water: 0.14, birds: 0.1, wind: 0 }],
  [5, { open: 1, water: 0.28, birds: 0.35, wind: 0 }],
  [6, { open: 1, water: 0.12, birds: 0.15, wind: 0 }],
  [7, { open: 1, water: 0.12, birds: 0.3, wind: 0.05 }],
  [8, { open: 1, water: 0, birds: 0.35, wind: 1 }],
];

/** What can be heard at a point of the walk. */
export const moodAt = (scene: number): Mood => {
  const next = SCENES.findIndex(([at]) => at > scene);
  if (next === 0) return SCENES[0][1];
  if (next < 0) return SCENES[SCENES.length - 1][1];
  const [[start, a], [end, b]] = [SCENES[next - 1], SCENES[next]];
  const part = (scene - start) / (end - start);
  const mix = (key: keyof Mood) => a[key] + (b[key] - a[key]) * part;
  return {
    open: mix('open'),
    water: mix('water'),
    birds: mix('birds'),
    wind: mix('wind'),
  };
};

export class Sound {
  readonly context: BaseAudioContext;
  private readonly random: () => number;
  private readonly noise: AudioBuffer;
  private readonly output: GainNode;
  /** Sounds from inside pass the street door first. */
  private readonly door: BiquadFilterNode;
  private readonly room: GainNode;
  private readonly levels: Record<'water' | 'wind', GainNode>;
  private next = { bird: 1.5 };

  constructor(context: BaseAudioContext, random: () => number = Math.random) {
    this.context = context;
    this.random = random;
    this.noise = this.buffer(3, () => random() * 2 - 1);
    // Keeps sudden loud moments soft
    const limit = context.createDynamicsCompressor();
    limit.threshold.value = -16;
    limit.ratio.value = 6;
    this.output = this.gain(0.8, limit);
    limit.connect(context.destination);
    this.door = this.filter('lowpass', 380, 0.5, this.output);
    // The echo of a stone courtyard
    const echo = context.createConvolver();
    const tail = 1.5;
    echo.buffer = this.buffer(tail, (time) => (random() * 2 - 1) * Math.exp((-time / tail) * 6.5));
    echo.connect(this.gain(0.22, this.door));
    this.room = this.gain(1, this.door);
    this.room.connect(echo);
    this.levels = {
      water: this.gain(0, this.door),
      wind: this.gain(0, this.output),
    };
    // Falling water is a low splash with a bright hiss on top
    this.loop(this.filter('bandpass', 760, 0.6, this.gain(0.13, this.levels.water)));
    this.loop(this.filter('highpass', 3200, 0.4, this.gain(0.022, this.levels.water)));
    const gust = this.filter('bandpass', 320, 0.9, this.gain(0.3, this.levels.wind));
    this.loop(gust);
    const slow = context.createOscillator();
    slow.frequency.value = 0.13;
    slow.connect(this.gain(150, gust.frequency));
    slow.start();
  }

  private buffer(seconds: number, wave: (time: number) => number) {
    const rate = this.context.sampleRate;
    const buffer = this.context.createBuffer(1, Math.round(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = wave(i / rate);
    return buffer;
  }

  private gain(value: number, target: AudioNode | AudioParam) {
    const node = this.context.createGain();
    node.gain.value = value;
    if (target instanceof AudioParam) node.connect(target);
    else node.connect(target);
    return node;
  }

  private filter(type: BiquadFilterType, frequency: number, sharp: number, target: AudioNode) {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = sharp;
    node.connect(target);
    return node;
  }

  private loop(target: AudioNode) {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    source.connect(target);
    source.start(0, this.random() * 2);
  }

  /** A gain that rises quickly and then fades away. */
  private fade(at: number, loud: number, seconds: number, target: AudioNode, rise = 0.004) {
    const node = this.gain(0, target);
    node.gain.setValueAtTime(0, at);
    node.gain.linearRampToValueAtTime(loud, at + rise);
    node.gain.exponentialRampToValueAtTime(0.0001, at + rise + seconds);
    return node;
  }

  private tone(at: number, from: number, to: number, seconds: number, loud: number, target: AudioNode, rise?: number) {
    const source = this.context.createOscillator();
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(this.fade(at, loud, seconds, target, rise));
    source.start(at);
    source.stop(at + seconds + 0.1);
  }

  private hit(
    at: number,
    frequency: number,
    sharp: number,
    seconds: number,
    loud: number,
    target: AudioNode,
    rise?: number
  ) {
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    source.connect(this.filter('bandpass', frequency, sharp, this.fade(at, loud, seconds, target, rise)));
    source.start(at, this.random() * 2, seconds + 0.2);
  }

  /** Moves the background forward to a moment in time. Call it often. */
  advance(at: number, mood: Mood) {
    const { levels, next } = this;
    this.door.frequency.setTargetAtTime(380 * 45 ** mood.open, at, 0.15);
    levels.water.gain.setTargetAtTime(mood.water, at, 0.2);
    levels.wind.gain.setTargetAtTime(mood.wind * 0.5, at, 0.3);
    // After a pause, do not play everything that was missed
    if (next.bird < at - 1) next.bird = at + 0.2;
    const soon = at + 0.15;
    while (next.bird < soon) {
      const pitch = 2900 + this.random() * 1500;
      const calls = 2 + Math.floor(this.random() * 4);
      for (let i = 0; i < calls; i++)
        this.tone(
          next.bird + i * 0.13,
          pitch * (i % 2 ? 1.25 : 1),
          pitch * (i % 2 ? 0.95 : 1.35),
          0.07,
          0.022 * mood.birds,
          this.room,
          0.015
        );
      next.bird += 1.2 + this.random() * 4;
    }
  }

  splash(at: number, force: number) {
    this.hit(at, 1100, 0.7, 0.22 + force * 0.2, 0.6 * force, this.room, 0.012);
    for (let i = 0; i < 1 + force * 4; i++) {
      const pitch = 380 + this.random() * 700;
      this.tone(at + 0.03 + this.random() * 0.22, pitch, pitch * 2, 0.07, 0.17 * force, this.room);
    }
  }

  /** Glass on a wooden shelf. */
  jar(at: number) {
    this.hit(at, 300, 2, 0.08, 0.35, this.room);
    for (const [pitch, loud] of [
      [2210, 0.075],
      [3470, 0.045],
      [5230, 0.025],
    ])
      this.tone(at + 0.02, pitch, pitch * 0.998, 0.4, loud, this.room);
  }

  /** A cup is set down on the stone counter. */
  cup(at: number) {
    this.hit(at, 2600, 9, 0.05, 0.5, this.room);
    this.tone(at, 1850 + this.random() * 250, 1840, 0.16, 0.035, this.room);
  }

  /** Coloured glass turns in its frames. */
  glass(at: number) {
    [2090, 2350, 2790, 3135, 3520].forEach((pitch, i) =>
      this.tone(at + i * 0.11, pitch, pitch * 0.999, 0.9, 0.028, this.room, 0.012)
    );
  }

  dice(at: number) {
    [0, 0.09, 0.16, 0.27, 0.33, 0.44, 0.49].forEach((late, i) =>
      this.hit(at + late, 1500 + this.random() * 900, 5, 0.04, 1.5 - i * 0.16, this.room)
    );
  }

  checker(at: number) {
    this.hit(at, 950 + this.random() * 200, 4, 0.05, 1.5, this.room);
    this.hit(at, 260, 2, 0.07, 0.4, this.room);
  }

  /** The shuttle flies through, and the beater pushes the thread down. */
  weave(at: number) {
    this.hit(at, 2400, 1, 0.07, 0.1, this.room, 0.03);
    this.hit(at + 0.085, 210, 2.5, 0.08, 1.7, this.room);
    this.hit(at + 0.085, 1200, 3, 0.03, 0.35, this.room);
  }

  /** Two firm knocks of the beater for a finished cloth. */
  finished(at: number) {
    for (const late of [0, 0.2]) {
      this.hit(at + late, 210, 2.5, 0.1, 1.9, this.room);
      this.hit(at + late, 1200, 3, 0.04, 0.5, this.room);
    }
  }

  clap(at: number) {
    for (const late of [0, 0.011, 0.024]) this.hit(at + late, 1300, 1.1, 0.09, 0.8, this.room, 0.001);
    // Many wings at once
    for (let i = 0; i < 42; i++) {
      const late = 0.12 + i * 0.045 + this.random() * 0.03;
      this.hit(at + late, 500 + this.random() * 700, 1.2, 0.05, 0.32 * (1 - i / 44), this.output, 0.012);
    }
  }
}
