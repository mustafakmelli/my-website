import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ablaq, archWall, COLOR, courses, cssColor, gable, paint, starShape, starTiles } from './materials';
import { DURATION, type Simulation, type SystemEvent } from './simulation';

export type View = 'overview' | 'apps' | 'api' | 'queue' | 'services' | 'agent' | 'store';

export interface Label {
  view: View;
  element: HTMLElement;
}

export interface SystemScene {
  /** Draws one frame. `seconds` is the time since the last one, or 0 for a still picture. */
  draw(seconds: number): void;
  /** `top` and `bottom` are the edges, in pixels, of the space that the overview may use. */
  resize(top: number, bottom: number): void;
  recolor(): void;
  /** 0 is the overview, 1 the first view in `views`, and so on. Halves sit between two views. */
  setProgress(progress: number): void;
  /** Pointer position from -1 to 1 on both axes. */
  setPointer(x: number, y: number): void;
}

const MAX_EVENTS = 240;
const APPS_X = -9.2;
const API_X = -5.4;
const BELT_START = -3.4;
const BELT_END = 2.7;
const BELT_TOP = 0.86;
const PER_LAYER = 12;
/** Where each worker takes events in: four shops in a row, then the lantern. */
const DOORS = [
  new Vector3(5, 0.45, -1.7),
  new Vector3(6.95, 0.45, -1.7),
  new Vector3(8.9, 0.45, -1.7),
  new Vector3(10.85, 0.45, -1.7),
  new Vector3(7.6, 1.5, 2.6),
];
const SHOP_Z = -2.6;
const SHOP_COLORS = ['#f0a79b', '#f3cf73', '#8cc7cf', '#b9d49a'];
const LANTERN = DOORS[4];
const TOWERS = new Vector3(14.6, 0, -0.2);

const FOCUS: Record<View, { at: [number, number, number]; size: number }> = {
  overview: { at: [2.4, 0.4, -0.3], size: 28 },
  apps: { at: [APPS_X + 0.4, 1.2, 0], size: 6.4 },
  api: { at: [API_X, 1.4, 0], size: 6.6 },
  queue: { at: [-0.3, 0.9, 0], size: 8.4 },
  services: { at: [7.9, 1, SHOP_Z], size: 9.6 },
  agent: { at: [LANTERN.x, 1.5, LANTERN.z], size: 5.8 },
  store: { at: [TOWERS.x, 2.5, TOWERS.z], size: 8.6 },
};

const ease = (t: number) => t * t * (3 - 2 * t);
const approach = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

export const createScene = (
  canvas: HTMLCanvasElement,
  simulation: Simulation,
  views: View[],
  labels: Label[],
  tag: HTMLElement
): SystemScene => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 220);
  const world = new Group();
  scene.add(world);

  const sky = new HemisphereLight('#fff8ea', '#7fb5ad', 1.7);
  const sun = new DirectionalLight('#fff0d2', 2.6);
  sun.position.set(-9, 17, 11);
  sun.target.position.set(2, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 2, far: 50 });
  scene.add(sky, sun, sun.target);

  const stone = paint(COLOR.stone);
  const shade = paint(COLOR.shade);
  const basalt = paint(COLOR.basalt, 0.5);
  const dark = paint(COLOR.dark, 0.45);
  const brass = paint(COLOR.brass, 0.35, 0.25);
  const coral = paint(COLOR.coral);
  const shutter = paint(COLOR.shutter);
  const steel = paint(COLOR.steel, 0.35, 0.15);
  const rows = ablaq();

  const add = (
    parent: Group,
    geometry: BufferGeometry,
    material: Material | Material[],
    x: number,
    y: number,
    z: number,
    shadows = true
  ) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const block = (w: number, h: number, d: number, radius = 0.06) => new RoundedBoxGeometry(w, h, d, 3, radius);
  const place = (x: number, z: number) => {
    const group = new Group();
    group.position.set(x, 0, z);
    world.add(group);
    return group;
  };

  // The square: star tiles on a base of striped stone
  const tiles = starTiles();
  tiles.repeat.set(24, 9);
  const floor = new MeshStandardMaterial({ map: tiles, roughness: 0.95 });
  const street = paint('#ffffff', 0.95);
  const squareWidth = 28.8;
  add(world, courses(box(squareWidth, 0.7, 10.8), 0.35), [rows, rows, floor, rows, rows, rows], 2.6, -0.35, -0.3);
  floor.map!.needsUpdate = true;
  const top = world.children[0] as Mesh;
  // The top face keeps its own flat pattern, laid out by width and depth
  const uv = top.geometry.attributes.uv;
  const spot = top.geometry.attributes.position;
  for (let i = 8; i < 12; i++) uv.setXY(i, spot.getX(i) / squareWidth + 0.5, spot.getZ(i) / 10.8 + 0.5);

  const pave = (x1: number, z1: number, x2: number, z2: number, wide = 0.5) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const mesh = add(world, box(length, 0.03, wide), street, (x1 + x2) / 2, 0.012, (z1 + z2) / 2, false);
    mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  };
  pave(APPS_X, 0, TOWERS.x, 0, 0.9);
  pave(BELT_END + 1, 0, LANTERN.x, LANTERN.z);
  pave(LANTERN.x, LANTERN.z, TOWERS.x - 1.6, 0);

  // Apps: a computer with a phone in front of it, both drawn with arches instead of boxes
  const apps = place(APPS_X, 0);
  apps.rotation.y = 0.42;
  add(apps, block(3, 2.2, 0.2), basalt, 0, 1.35, -0.5);
  add(apps, block(1.2, 0.2, 0.7), shade, 0, 0.1, -0.5);
  add(apps, block(2.72, 1.88, 0.05, 0.02), stone, 0, 1.35, -0.39, false);
  const bars = [0.8, 1.2, 0.55].map((height, index) =>
    add(
      apps,
      archWall(0.62, height + 0.3, 0.05, 0.4, height * 0.45),
      [shutter, brass, coral][index],
      -0.8 + index * 0.8,
      0.5,
      -0.34,
      false
    )
  );
  add(apps, block(0.86, 1.7, 0.16, 0.08), basalt, 1.25, 0.87, 0.5);
  add(apps, block(0.72, 1.5, 0.05, 0.02), stone, 1.25, 0.87, 0.58, false);
  const send = add(apps, block(0.46, 0.2, 0.07, 0.03), coral, 1.25, 0.42, 0.62, false);

  // API: an old city gate
  const api = place(API_X, 0);
  api.rotation.y = Math.PI / 2;
  add(api, courses(archWall(3.4, 2.9, 0.8, 1.25, 1)), rows, 0, 0, 0);
  add(api, box(3.6, 0.14, 1), stone, 0, 2.96, 0);
  for (let i = 0; i < 6; i++) add(api, box(0.36, 0.32, 0.8), i % 2 ? stone : basalt, -1.5 + i * 0.6, 3.18, 0);
  for (const x of [-1.85, 1.85]) {
    add(api, courses(new CylinderGeometry(0.42, 0.48, 3.2, 24)), rows, x, 1.6, 0);
    add(api, new SphereGeometry(0.42, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shutter, x, 3.2, 0);
  }
  const lamps = [-0.95, 0, 0.95].map((x) =>
    add(api, new SphereGeometry(0.12, 16, 12), paint(COLOR.dark, 0.4), x, x === 0 ? 2.45 : 1.9, 0.46, false)
  );

  // Queue: a belt under the iron arches of a covered souq
  const queue = place((BELT_START + BELT_END) / 2, 0);
  const beltLength = BELT_END - BELT_START;
  add(queue, box(beltLength, 0.12, 0.84), dark, 0, 0.58, 0);
  const slats = Array.from({ length: 14 }, () => add(queue, box(0.07, 0.02, 0.8), shutter, 0, 0.65, 0, false));
  for (const z of [-0.5, 0.5]) add(queue, courses(box(beltLength + 0.2, 0.62, 0.16), 0.3), rows, 0, 0.35, z);
  for (let i = 0; i < 5; i++) {
    const x = -beltLength / 2 + 0.2 + (i * (beltLength - 0.4)) / 4;
    const rib = add(queue, new TorusGeometry(0.86, 0.045, 8, 36, Math.PI), shutter, x, 1.35, 0);
    rib.rotation.y = Math.PI / 2;
    for (const z of [-0.86, 0.86]) add(queue, new CylinderGeometry(0.045, 0.06, 1.35, 10), shutter, x, 0.67, z);
  }
  for (const [y, z] of [
    [2.21, 0],
    [1.96, 0.61],
    [1.96, -0.61],
  ] as const) {
    add(queue, box(beltLength - 0.3, 0.05, 0.05), shutter, 0, y, z);
  }

  // Services: Kuala Lumpur shophouses. The shutter shows if a shop is open.
  const shops = SHOP_COLORS.map((color, index) => {
    const group = place(DOORS[index].x, SHOP_Z);
    const glow = paint(COLOR.dark, 0.5);
    glow.emissive = new Color(COLOR.brass);
    glow.emissiveIntensity = 0;
    add(group, box(1.8, 2.3, 1.5), paint(color, 0.85), 0, 1.15, 0);
    add(group, box(1.9, 0.12, 1.75), stone, 0, 1.18, 0.1);
    add(group, box(1.42, 0.98, 0.04), glow, 0, 0.55, 0.76, false);
    add(group, gable(1.96, 0.62, 1.9), paint('#c65f42', 0.9), 0, 2.3, 0);
    for (const x of [-0.45, 0.45]) {
      add(group, archWall(0.62, 0.86, 0.06, 0.4, 0.42), stone, x, 1.34, 0.78, false);
      add(group, box(0.4, 0.62, 0.03), dark, x, 1.62, 0.76, false);
      for (const side of [-1, 1]) add(group, box(0.13, 0.62, 0.05), shutter, x + side * 0.37, 1.66, 0.8, false);
    }
    // Rolls down from the top, so its origin sits there
    const door = place(0, 0);
    group.add(door);
    door.position.set(0, 1.06, 0.81);
    add(door, box(1.46, 1, 0.06), steel, 0, -0.5, 0, false);
    for (let i = 0; i < 6; i++) add(door, box(1.46, 0.03, 0.08), shade, 0, -0.1 - i * 0.16, 0, false);
    const sign = add(group, box(1.2, 0.2, 0.08), basalt, 0, 1.18, 1.0, false);
    const lamp = paint(COLOR.brass, 0.5);
    add(group, new SphereGeometry(0.08, 14, 10), lamp, 0.74, 1.18, 1.02, false);
    return { group, glow, door, sign, lamp, closed: index < 2 ? 0 : 1 };
  });

  // AI agent: a brass lantern with a light that looks back
  const agent = place(LANTERN.x, LANTERN.z);
  add(
    agent,
    new ExtrudeGeometry(starShape(0.85), { depth: 0.3, bevelEnabled: false }).rotateX(-Math.PI / 2),
    stone,
    0,
    0,
    0
  );
  add(agent, new CylinderGeometry(0.3, 0.42, 0.34, 8), brass, 0, 0.46, 0);
  const lantern = new Group();
  lantern.position.y = 1.5;
  agent.add(lantern);
  const core = new Group();
  lantern.add(core);
  const coreMaterial = paint(COLOR.coral, 0.4);
  coreMaterial.emissive = new Color(COLOR.coral);
  add(core, new SphereGeometry(0.52, 40, 28), coreMaterial, 0, 0, 0);
  const eyes = new Group();
  core.add(eyes);
  for (const x of [-0.17, 0.17]) add(eyes, new CapsuleGeometry(0.055, 0.12, 6, 12), basalt, x, 0.05, 0.49, false);
  const cage = new Group();
  lantern.add(cage);
  for (let i = 0; i < 4; i++) {
    const rib = add(cage, new TorusGeometry(0.88, 0.035, 8, 48), brass, 0, 0, 0);
    rib.rotation.y = (i * Math.PI) / 4;
  }
  const belt = add(cage, new TorusGeometry(0.89, 0.05, 8, 48), brass, 0, 0, 0);
  belt.rotation.x = Math.PI / 2;
  add(lantern, new ConeGeometry(0.42, 0.42, 8), brass, 0, 1.02, 0);
  add(lantern, new SphereGeometry(0.09, 14, 10), brass, 0, 1.3, 0);

  // Store: twin towers on the plan of an eight-pointed star. Each stored event lights a window.
  const towers = place(TOWERS.x, TOWERS.z);
  const tiers = [
    { radius: 0.92, from: 0, height: 2.1, rows: 5 },
    { radius: 0.76, from: 2.1, height: 1, rows: 2 },
    { radius: 0.58, from: 3.1, height: 0.7, rows: 1 },
    { radius: 0.36, from: 3.8, height: 0.45, rows: 0 },
  ];
  const windowSpots: Matrix4[] = [];
  for (const x of [-1.05, 1.05]) {
    for (const tier of tiers) {
      const body = new ExtrudeGeometry(starShape(tier.radius), { depth: tier.height, bevelEnabled: false });
      add(towers, body.rotateX(-Math.PI / 2), steel, x, tier.from, 0);
      const ledge = new ExtrudeGeometry(starShape(tier.radius + 0.05), { depth: 0.07, bevelEnabled: false });
      add(towers, ledge.rotateX(-Math.PI / 2), shutter, x, tier.from + tier.height - 0.05, 0);
      for (let row = 0; row < tier.rows; row++) {
        for (let side = 0; side < 16; side++) {
          // The middle of each of the star's sixteen faces
          const angle = ((side + 0.5) * Math.PI) / 8;
          const tilt = side % 2 ? -1 : 1;
          const face = angle + (tilt * Math.PI) / 16;
          const distance = tier.radius * 0.875;
          const spotMatrix = new Matrix4().makeRotationY(face + Math.PI / 2);
          spotMatrix.setPosition(
            x + Math.cos(angle) * distance,
            tier.from + 0.28 + row * 0.38,
            -Math.sin(angle) * distance
          );
          windowSpots.push(spotMatrix);
        }
      }
    }
    add(towers, new ConeGeometry(0.16, 0.95, 12), steel, x, 4.7, 0);
    add(towers, new SphereGeometry(0.09, 14, 10), brass, x, 5.15, 0);
  }
  add(towers, box(1.2, 0.14, 0.26), steel, 0, 2, 0);
  for (const x of [-0.22, 0.22]) {
    const leg = add(towers, new CylinderGeometry(0.035, 0.035, 0.95, 8), steel, x, 1.55, 0);
    leg.rotation.z = x * 2;
  }
  // Light the towers in a scattered order that is the same on every visit
  windowSpots.sort(
    (a, b) =>
      Math.sin(a.elements[12] * 91 + a.elements[13] * 57 + a.elements[14] * 23) -
      Math.sin(b.elements[12] * 91 + b.elements[13] * 57 + b.elements[14] * 23)
  );
  const windows = new InstancedMesh(box(0.13, 0.2, 0.05), new MeshBasicMaterial(), windowSpots.length);
  windowSpots.forEach((spotMatrix, index) => windows.setMatrixAt(index, spotMatrix));
  windows.frustumCulled = false;
  towers.add(windows);
  const windowOn = new Color('#ffd15c');
  const windowOff = new Color('#5f8288');
  const windowNamed = new Color('#ff4f38');
  // Windows on the lowest tier that face the street, so visitors can see their own
  const frontWindows = windowSpots.flatMap((spotMatrix, index) =>
    spotMatrix.elements[14] > 0.6 && spotMatrix.elements[13] > 0.6 && spotMatrix.elements[13] < 2.1 ? [index] : []
  );
  let windowsShown = -1;
  const lightWindows = () => {
    if (simulation.done === windowsShown) return;
    windowsShown = simulation.done;
    // A full tower goes dark and starts again
    const total = windowSpots.length;
    const lit = windowsShown % (total + 1);
    for (let i = 0; i < total; i++) windows.setColorAt(i, i < lit ? windowOn : windowOff);
    for (let i = 0; i < simulation.named; i++) windows.setColorAt(frontWindows[i % frontWindows.length], windowNamed);
    windows.instanceColor!.needsUpdate = true;
  };

  // Events are drawn together, as one instanced mesh
  const cubes = new InstancedMesh(block(0.36, 0.36, 0.36, 0.05), paint('#ffffff', 0.5), MAX_EVENTS);
  cubes.castShadow = true;
  cubes.frustumCulled = false;
  world.add(cubes);
  const eventColor = { task: new Color(COLOR.brass), question: new Color(COLOR.coral), visitor: new Color('#ffffff') };
  cubes.setColorAt(0, eventColor.task);

  const shown = new Map<number, Vector3>();
  const goal = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const matrix = new Matrix4();
  const noTurn = new Quaternion();
  const cubeScale = new Vector3();
  const lampOff = new Color(COLOR.dark);
  const lampOn = new Color(COLOR.brass);
  const alarm = new Color(COLOR.coral);

  const goalOf = (event: SystemEvent, slot: number) => {
    if (event.stage === 'queued') {
      const layer = Math.floor(slot / PER_LAYER);
      return goal.set(BELT_END - 0.35 - (slot % PER_LAYER) * 0.47, BELT_TOP + layer * 0.38, 0);
    }
    if (event.stage === 'working') return goal.copy(DOORS[event.worker]);
    const t = Math.min(1, event.time / DURATION[event.stage]);
    let lift = 0;
    if (event.stage === 'toApi') {
      from.set(APPS_X + 1.3, 0.5, 0.4);
      to.set(API_X, 0.4, 0);
    } else if (event.stage === 'toQueue') {
      from.set(API_X, 0.4, 0);
      to.set(BELT_START + 0.3, BELT_TOP, 0);
      lift = 0.3;
    } else if (event.stage === 'toWorker') {
      from.set(BELT_END - 0.35, BELT_TOP, 0);
      to.copy(DOORS[event.worker]);
      lift = 0.7;
    } else {
      from.copy(DOORS[event.worker]);
      to.set(TOWERS.x - 0.6, 1.8, TOWERS.z + 0.5);
      lift = 1.4;
    }
    goal.lerpVectors(from, to, t);
    goal.y += Math.sin(t * Math.PI) * lift;
    return goal;
  };

  const tagAt = new Vector3();
  let tagged = false;
  const drawEvents = (seconds: number) => {
    const slots = new Map(simulation.queue.map((event, index) => [event.id, index]));
    const alive = new Set<number>();
    const follow = seconds === 0 ? 1 : approach(14, seconds);
    let count = 0;
    tagged = false;
    for (const event of simulation.events) {
      if (count === MAX_EVENTS) break;
      alive.add(event.id);
      const target = goalOf(event, slots.get(event.id) ?? 0);
      const at = shown.get(event.id) ?? target.clone();
      shown.set(event.id, at.lerp(target, follow));
      let size = event.label ? 1.35 : 1;
      if (event.stage === 'toApi') size *= Math.min(1, event.time * 5);
      if (event.stage === 'working') size *= Math.max(0, 1 - event.time * 7);
      if (event.stage === 'toStore') size *= Math.min(1, event.time * 6, (DURATION.toStore - event.time) * 6);
      cubes.setMatrixAt(count, matrix.compose(at, noTurn, cubeScale.setScalar(Math.max(size, 0.001))));
      cubes.setColorAt(count, event.source === 'visitor' ? eventColor.visitor : eventColor[event.kind]);
      count += 1;
      if (event.label) {
        tagged = true;
        tagAt.copy(at);
        tag.textContent = event.label;
      }
    }
    for (const id of shown.keys()) if (!alive.has(id)) shown.delete(id);
    cubes.count = count;
    cubes.instanceMatrix.needsUpdate = true;
    if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
  };

  let time = 0;
  let sendGlow = 0;
  let lastCreated = 0;

  const drawMachines = (seconds: number) => {
    time += seconds;
    const soft = seconds === 0 ? 1 : approach(9, seconds);

    if (simulation.created !== lastCreated) sendGlow = 1;
    lastCreated = simulation.created;
    sendGlow *= 1 - approach(5, seconds);
    send.scale.setScalar(1 + sendGlow * 0.35);
    bars.forEach((bar, index) => (bar.scale.y = 0.85 + 0.15 * Math.sin(time * 1.6 + index * 1.7)));

    const passing = simulation.events.some((event) => event.stage === 'toQueue' && event.time < 0.35);
    for (const lamp of lamps) (lamp.material as MeshStandardMaterial).color.lerp(passing ? lampOn : lampOff, soft);

    slats.forEach((slat, index) => {
      const along = (index / slats.length + (time * 0.55) / beltLength) % 1;
      slat.position.x = (along - 0.5) * (beltLength - 0.1);
    });

    shops.forEach((shop, index) => {
      const worker = simulation.workers[index];
      const working = worker.event?.stage === 'working';
      const open = worker.state === 'up';
      shop.closed += ((open ? 0 : worker.state === 'starting' ? 0.6 : 1) - shop.closed) * soft;
      shop.door.scale.y = Math.max(shop.closed, 0.08);
      const light = !open ? 0 : working ? 0.75 + 0.25 * Math.sin(worker.event!.time * 18) : 0.18;
      shop.glow.emissiveIntensity += (light - shop.glow.emissiveIntensity) * soft;
      shop.lamp.color.lerp(worker.state === 'down' ? alarm : open ? lampOn : lampOff, soft);
      // A knock on the shop front when its service goes down
      const knock = worker.state === 'down' && worker.time < 0.5 ? Math.sin(worker.time * 60) * (0.5 - worker.time) : 0;
      shop.group.rotation.z = seconds === 0 ? 0 : knock * 0.12;
    });

    const thinking = simulation.workers[4].event?.stage === 'working';
    cage.rotation.y += seconds * (thinking ? 5 : 0.5);
    lantern.position.y = 1.5 + Math.sin(time * 1.8) * 0.06;
    lantern.rotation.z = Math.sin(time * 1.3) * 0.05;
    core.scale.setScalar(core.scale.x + ((thinking ? 1.14 : 1) - core.scale.x) * soft);
    coreMaterial.emissiveIntensity += ((thinking ? 0.7 : 0.2) - coreMaterial.emissiveIntensity) * soft;
    // A blink every four seconds
    eyes.scale.y = (time + 2) % 4 < 0.12 ? 0.15 : 1;
    lightWindows();
  };

  // Camera
  let wide = true;
  let width = 1;
  let height = 1;
  let freeTop = 0;
  let freeBottom = 1;
  let progress = 0;
  let eased = 0;
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  const focus = new Vector3();
  const nextFocus = new Vector3();
  const direction = new Vector3();
  const projected = new Vector3();
  const order: View[] = ['overview', ...views];

  const moveCamera = (seconds: number) => {
    const soft = seconds === 0 ? 1 : approach(7, seconds);
    eased += (progress - eased) * soft;
    pointer.easedX += (pointer.x - pointer.easedX) * soft * 0.5;
    pointer.easedY += (pointer.y - pointer.easedY) * soft * 0.5;

    const index = Math.min(Math.floor(eased), order.length - 1);
    const t = ease(eased - index);
    const a = FOCUS[order[index]];
    const b = FOCUS[order[Math.min(index + 1, order.length - 1)]];
    focus.set(...a.at).lerp(nextFocus.set(...b.at), t);

    // 1 in the overview, 0 once a single part is in view
    const overview = index === 0 ? 1 - t : 0;
    const turn = (wide ? 0.38 - overview * 0.16 : -0.5 - overview * 0.42) + pointer.easedX * 0.09;
    const tilt = (wide ? 0.5 + overview * 0.06 : 0.55 + overview * 0.15) - pointer.easedY * 0.05;
    direction.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt));

    // Fit the overview between the intro and the buttons, and a single part beside its card
    const size = a.size + (b.size - a.size) * t;
    const tall = Math.tan((camera.fov * Math.PI) / 360) * 2;
    const distanceFor = (units: number, pixels: number) => (units * height) / (tall * pixels);
    const freeHeight = Math.max(freeBottom - freeTop, 120);
    const far = wide
      ? distanceFor(size, Math.min(width * 0.9, freeHeight / 0.34))
      : distanceFor(size * 0.72, Math.min(width * 0.94, freeHeight / 0.88));
    const near = wide
      ? distanceFor(size, Math.min(width * 0.55, height * 1.45))
      : distanceFor(size, Math.min(width * 0.94, height * 0.68));
    const distance = near + (far - near) * overview;
    camera.position.copy(focus).addScaledVector(direction, distance);
    camera.lookAt(focus);
    const moveX = wide ? 0.21 * (1 - overview) : 0;
    const overviewY = (freeTop + freeBottom) / 2 / height - 0.5 + (wide ? 0.01 : 0.03);
    const moveY = overviewY * overview - (wide ? 0 : 0.2 * (1 - overview));
    camera.setViewOffset(width, height, -moveX * width, -moveY * height, width, height);
    camera.updateMatrixWorld();
    // The agent looks at whoever is watching
    eyes.lookAt(camera.position);

    tag.style.visibility = tagged ? 'visible' : 'hidden';
    if (tagged) {
      projected.copy(tagAt);
      projected.y += 0.5;
      projected.project(camera);
      tag.style.transform = `translate(-50%, -100%) translate(${((projected.x + 1) / 2) * width}px, ${((1 - projected.y) / 2) * height}px)`;
    }

    // On very small screens the labels would cover the model
    const roomy = wide || freeHeight > 260;
    for (const label of labels) {
      const [x, y, z] = FOCUS[label.view].at;
      // The agent stands in front of the services, so its label goes below it
      if (label.view === 'agent') projected.set(x, 0, z + 1.9);
      else if (label.view === 'services') projected.set(x, 3.5, z);
      else projected.set(x, y + ({ queue: 1.6, api: 2.4, store: 3.3 }[label.view as string] ?? 1.8), z);
      projected.project(camera);
      const half = label.element.offsetWidth / 2 + 8;
      const left = Math.min(Math.max(((projected.x + 1) / 2) * width, half), width - half);
      const top = ((1 - projected.y) / 2) * height;
      label.element.style.transform = `translate(-50%, -100%) translate(${left}px, ${top}px)`;
      label.element.style.opacity = String(Math.max(0, overview * 2 - 1));
      label.element.style.visibility = overview > 0.55 && roomy ? 'visible' : 'hidden';
    }
  };

  const recolor = () => {
    const night = document.documentElement.classList.contains('dark');
    floor.color.copy(cssColor('--floor'));
    street.color.copy(cssColor('--lane'));
    sky.intensity = night ? 1 : 1.7;
    sun.intensity = night ? 0.9 : 2.6;
    sun.color.set(night ? '#a9c8ff' : '#fff0d2');
  };

  const resize = (top: number, bottom: number) => {
    freeTop = top;
    freeBottom = bottom;
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    wide = width >= 900 || width > height * 1.2;
    renderer.setPixelRatio(Math.min(devicePixelRatio, wide ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };

  recolor();

  return {
    draw(seconds) {
      drawEvents(seconds);
      drawMachines(seconds);
      moveCamera(seconds);
      renderer.render(scene, camera);
    },
    resize,
    recolor,
    setProgress: (value) => (progress = value),
    setPointer: (x, y) => Object.assign(pointer, { x, y }),
  };
};
