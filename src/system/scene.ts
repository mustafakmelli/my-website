import {
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
const SERVICE_Z = [-1.2, -3, -4.8, 0.6, 3.1];
const WORKER_X = 6;
const API_X = -5.4;
const APPS_X = -9.2;
const STORE = new Vector3(10.3, 0, -1);
const BELT_START = -3.4;
const BELT_END = 2.7;
const BELT_TOP = 0.86;
const PER_LAYER = 12;

const FOCUS: Record<View, { at: [number, number, number]; size: number }> = {
  overview: { at: [0.6, 0, -0.6], size: 24 },
  apps: { at: [APPS_X + 0.4, 1.2, 0], size: 6.4 },
  api: { at: [API_X, 1.1, 0], size: 6 },
  queue: { at: [-0.3, 0.9, 0], size: 8.4 },
  services: { at: [WORKER_X, 0.6, -2], size: 10 },
  agent: { at: [WORKER_X, 1.3, SERVICE_Z[4]], size: 5.6 },
  store: { at: [STORE.x, 1, STORE.z], size: 6.6 },
};

const cssColor = (name: string) => new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
const ease = (t: number) => t * t * (3 - 2 * t);
const approach = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

export const createScene = (
  canvas: HTMLCanvasElement,
  simulation: Simulation,
  views: View[],
  labels: Label[]
): SystemScene => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 1, 200);
  const world = new Group();
  scene.add(world);

  const sky = new HemisphereLight('#ffffff', '#8f9cff', 1.9);
  const sun = new DirectionalLight('#ffffff', 2.4);
  sun.position.set(-9, 17, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 11, bottom: -11, near: 2, far: 45 });
  scene.add(sky, sun);

  const paint = (color: string, roughness = 0.62) => new MeshStandardMaterial({ color, roughness });
  const white = paint('#f7f7ff');
  const shade = paint('#c9cef7');
  const dark = paint('#11163f', 0.4);
  const floor = paint('#ffffff', 0.95);
  const lane = paint('#ffffff', 0.95);
  const yellow = paint('#ffd338');
  const coral = paint('#ff6b57');

  const add = (
    parent: Group,
    geometry: BufferGeometry,
    material: Material,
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
  const block = (w: number, h: number, d: number, radius = 0.1) => new RoundedBoxGeometry(w, h, d, 4, radius);
  const place = (x: number, z: number) => {
    const group = new Group();
    group.position.set(x, 0, z);
    world.add(group);
    return group;
  };

  // Ground and the lanes that events travel along
  add(world, block(24.4, 0.6, 12, 0.28), floor, 0.6, -0.3, -0.8);
  const addLane = (x1: number, z1: number, x2: number, z2: number) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    const mesh = add(world, new BoxGeometry(length, 0.02, 0.2), lane, (x1 + x2) / 2, 0.01, (z1 + z2) / 2, false);
    mesh.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    return mesh;
  };
  addLane(APPS_X, 0, BELT_START, 0);
  const workerLanes = SERVICE_Z.map((z) => [
    addLane(BELT_END, 0, WORKER_X - 0.6, z),
    addLane(WORKER_X + 0.6, z, STORE.x, STORE.z),
  ]);

  // Apps: a browser window with a phone in front of it
  const apps = place(APPS_X, 0);
  apps.rotation.y = 0.42;
  add(apps, block(3, 2.2, 0.2, 0.09), white, 0, 1.35, -0.5);
  add(apps, block(1.2, 0.2, 0.7, 0.06), shade, 0, 0.1, -0.5);
  add(apps, block(2.72, 1.66, 0.05, 0.02), dark, 0, 1.2, -0.39, false);
  const bars = [0.9, 1.5, 0.6, 1.25].map((width, index) =>
    add(
      apps,
      block(width, 0.16, 0.06, 0.03),
      index === 1 ? yellow : shade,
      -1.1 + width / 2,
      1.78 - index * 0.36,
      -0.35,
      false
    )
  );
  add(apps, block(0.86, 1.7, 0.16, 0.08), white, 1.25, 0.87, 0.5);
  add(apps, block(0.72, 1.4, 0.05, 0.02), dark, 1.25, 0.9, 0.58, false);
  const send = add(apps, block(0.46, 0.2, 0.07, 0.03), coral, 1.25, 0.42, 0.6, false);

  // API: a gate that every event passes through
  const api = place(API_X, 0);
  add(api, block(0.8, 2.3, 0.5), white, 0, 1.15, -0.95);
  add(api, block(0.8, 2.3, 0.5), white, 0, 1.15, 0.95);
  add(api, block(1.05, 0.6, 2.7, 0.14), white, 0, 2.4, 0);
  const lamps = [-0.7, 0, 0.7].map((z) => {
    const lamp = add(api, new SphereGeometry(0.13, 20, 14), paint('#11163f', 0.4), 0.52, 2.4, z, false);
    return lamp;
  });

  // Queue: a conveyor belt
  const queue = place((BELT_START + BELT_END) / 2, 0);
  const beltLength = BELT_END - BELT_START;
  const stripes = document.createElement('canvas');
  stripes.width = 64;
  stripes.height = 8;
  const pen = stripes.getContext('2d')!;
  pen.fillStyle = '#11163f';
  pen.fillRect(0, 0, 64, 8);
  pen.fillStyle = '#2b3270';
  pen.fillRect(0, 0, 10, 8);
  const beltTexture = new CanvasTexture(stripes);
  beltTexture.colorSpace = SRGBColorSpace;
  beltTexture.wrapS = RepeatWrapping;
  beltTexture.repeat.set(14, 1);
  const beltTop = new MeshStandardMaterial({ map: beltTexture, roughness: 0.8 });
  add(
    queue,
    new BoxGeometry(beltLength, 0.12, 0.84),
    [dark, dark, beltTop, dark, dark, dark] as unknown as Material,
    0,
    0.58,
    0
  );
  for (const z of [-0.52, 0.52]) add(queue, block(beltLength + 0.3, 0.34, 0.16, 0.07), white, 0, 0.56, z);
  for (const x of [-beltLength / 2 + 0.3, 0, beltLength / 2 - 0.3]) {
    for (const z of [-0.45, 0.45]) add(queue, block(0.2, 0.5, 0.2, 0.05), shade, x, 0.25, z);
  }

  // Services: machines whose press moves while they work
  const serviceParts = SERVICE_Z.slice(0, 4).map((z) => {
    const group = place(WORKER_X, z);
    const body = paint('#f7f7ff');
    const light = paint('#11163f', 0.4);
    add(group, block(1.7, 1.25, 1.25, 0.14), body, 0, 0.63, 0);
    add(group, block(0.5, 0.62, 0.72, 0.06), dark, -0.68, 0.56, 0, false);
    const press = add(group, block(0.95, 0.42, 0.8, 0.12), shade, 0.1, 1.42, 0);
    const lights = [0, 1, 2].map((i) =>
      add(group, block(0.2, 0.2, 0.06, 0.03), light, -0.1 + i * 0.32, 0.85, 0.62, false)
    );
    return { group, body, light, press, lights, shown: 0, press01: 0 };
  });

  // AI agent: a core that floats inside two rings
  const agent = place(WORKER_X, SERVICE_Z[4]);
  add(agent, new CylinderGeometry(0.85, 0.95, 0.36, 48), white, 0, 0.18, 0);
  add(agent, new CylinderGeometry(0.5, 0.6, 0.2, 48), shade, 0, 0.44, 0);
  const core = new Group();
  core.position.y = 1.5;
  agent.add(core);
  const coreMaterial = paint('#ff6b57', 0.35);
  add(core, new SphereGeometry(0.5, 40, 28), coreMaterial, 0, 0, 0);
  const eyes = new Group();
  core.add(eyes);
  for (const x of [-0.16, 0.16]) add(eyes, new CapsuleGeometry(0.055, 0.12, 6, 12), dark, x, 0.05, 0.47, false);
  const ringA = add(core, new TorusGeometry(0.84, 0.05, 14, 72), white, 0, 0, 0);
  const ringB = add(core, new TorusGeometry(1, 0.035, 14, 72), shade, 0, 0, 0);

  // Store: a database made of three discs
  const store = place(STORE.x, STORE.z);
  const discs = [0, 1, 2].map((i) =>
    add(store, new CylinderGeometry(1.15, 1.15, 0.52, 56), white, 0, 0.27 + i * 0.64, 0)
  );
  for (const i of [0, 1]) add(store, new CylinderGeometry(1.02, 1.02, 0.14, 56), dark, 0, 0.59 + i * 0.64, 0, false);

  // Events are drawn together, as one instanced mesh
  const cubes = new InstancedMesh(block(0.36, 0.36, 0.36, 0.07), paint('#ffffff', 0.5), MAX_EVENTS);
  cubes.castShadow = true;
  cubes.frustumCulled = false;
  world.add(cubes);
  const kindColor = { task: new Color('#ffd338'), question: new Color('#ff6b57') };
  cubes.setColorAt(0, kindColor.task);

  const shown = new Map<number, Vector3>();
  const goal = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const matrix = new Matrix4();
  const noTurn = new Quaternion();
  const cubeScale = new Vector3();
  const lampOff = new Color('#11163f');
  const lampOn = new Color('#ffd338');
  const bodyUp = new Color('#f7f7ff');
  const bodyDown = new Color('#8088bd');
  const alarm = new Color('#ff6b57');

  const goalOf = (event: SystemEvent, slot: number) => {
    if (event.stage === 'queued') {
      const layer = Math.floor(slot / PER_LAYER);
      return goal.set(BELT_END - 0.35 - (slot % PER_LAYER) * 0.47, BELT_TOP + layer * 0.38, 0);
    }
    if (event.stage === 'working') return goal.set(WORKER_X, 0.7, SERVICE_Z[event.worker]);
    const t = Math.min(1, event.time / DURATION[event.stage]);
    let lift = 0;
    if (event.stage === 'toApi') {
      from.set(APPS_X + 1.3, 0.5, 0.4);
      to.set(API_X, 0.5, 0);
    } else if (event.stage === 'toQueue') {
      from.set(API_X, 0.5, 0);
      to.set(BELT_START + 0.3, BELT_TOP, 0);
      lift = 0.5;
    } else if (event.stage === 'toWorker') {
      from.set(BELT_END - 0.35, BELT_TOP, 0);
      to.set(WORKER_X - 0.6, 0.6, SERVICE_Z[event.worker]);
      lift = 0.8;
    } else {
      from.set(WORKER_X + 0.7, 0.6, SERVICE_Z[event.worker]);
      to.set(STORE.x, 1.9, STORE.z);
      lift = 1.5;
    }
    goal.lerpVectors(from, to, t);
    goal.y += Math.sin(t * Math.PI) * lift;
    return goal;
  };

  const drawEvents = (seconds: number) => {
    const slots = new Map(simulation.queue.map((event, index) => [event.id, index]));
    const alive = new Set<number>();
    const follow = seconds === 0 ? 1 : approach(14, seconds);
    let count = 0;
    for (const event of simulation.events) {
      if (count === MAX_EVENTS) break;
      alive.add(event.id);
      const target = goalOf(event, slots.get(event.id) ?? 0);
      const at = shown.get(event.id) ?? target.clone();
      shown.set(event.id, at.lerp(target, follow));
      let size = 1;
      if (event.stage === 'toApi') size = Math.min(1, event.time * 5);
      if (event.stage === 'working') size = Math.max(0, 1 - event.time * 7);
      if (event.stage === 'toStore') size = Math.min(1, event.time * 6, (DURATION.toStore - event.time) * 6);
      cubes.setMatrixAt(count, matrix.compose(at, noTurn, cubeScale.setScalar(Math.max(size, 0.001))));
      cubes.setColorAt(count, kindColor[event.kind]);
      count += 1;
    }
    for (const id of shown.keys()) if (!alive.has(id)) shown.delete(id);
    cubes.count = count;
    cubes.instanceMatrix.needsUpdate = true;
    if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
  };

  let time = 0;
  let sendGlow = 0;
  let storeBounce = 0;
  let lastCreated = 0;
  let lastDone = 0;

  const drawMachines = (seconds: number) => {
    time += seconds;
    const soft = seconds === 0 ? 1 : approach(9, seconds);

    if (simulation.created !== lastCreated) sendGlow = 1;
    if (simulation.done !== lastDone) storeBounce = 1;
    lastCreated = simulation.created;
    lastDone = simulation.done;
    sendGlow *= 1 - approach(5, seconds);
    storeBounce *= 1 - approach(5, seconds);

    send.scale.setScalar(1 + sendGlow * 0.35);
    bars.forEach((bar, index) => (bar.scale.x = 0.85 + 0.15 * Math.sin(time * 1.6 + index * 1.7)));
    discs.forEach((disc, index) => (disc.position.y = 0.27 + index * 0.64 + storeBounce * index * 0.09));

    const passing = simulation.events.filter((event) => event.stage === 'toQueue' && event.time < 0.35).length;
    lamps.forEach((lamp, index) => {
      const material = lamp.material as MeshStandardMaterial;
      material.color.lerp(passing > index || (passing > 0 && index === 1) ? lampOn : lampOff, soft);
    });

    beltTexture.offset.x -= seconds * 0.55;

    serviceParts.forEach((part, index) => {
      const worker = simulation.workers[index];
      const working = worker.event?.stage === 'working';
      const visible = worker.state === 'off' ? 0 : worker.state === 'down' ? 0.9 : 1;
      part.shown += (visible - part.shown) * soft;
      part.group.visible = part.shown > 0.01;
      for (const mesh of workerLanes[index]) mesh.visible = part.shown > 0.4;
      part.group.scale.set(0.7 + 0.3 * part.shown, Math.max(part.shown, 0.001), 0.7 + 0.3 * part.shown);
      const down = worker.state === 'down';
      part.group.rotation.z += ((down ? -0.13 : 0) - part.group.rotation.z) * soft;
      part.body.color.lerp(down ? bodyDown : bodyUp, soft);
      part.light.color.lerp(down ? alarm : working ? lampOn : lampOff, soft);
      const pressed = working ? 0.5 + 0.5 * Math.sin(worker.event!.time * 16) : 0;
      part.press01 += (pressed - part.press01) * (seconds === 0 ? 1 : approach(24, seconds));
      part.press.position.y = 1.42 - part.press01 * 0.24;
    });

    const thinking = simulation.workers[4].event?.stage === 'working';
    const spin = seconds * (thinking ? 7 : 0.9);
    ringA.rotation.x += spin;
    ringA.rotation.y += spin * 0.4;
    ringB.rotation.y += spin * 0.8;
    ringB.rotation.x += spin * 0.3;
    core.position.y = 1.5 + Math.sin(time * 1.8) * 0.08;
    core.scale.setScalar(core.scale.x + ((thinking ? 1.1 : 1) - core.scale.x) * soft);
    // A blink every four seconds
    eyes.scale.y = (time + 2) % 4 < 0.12 ? 0.15 : 1;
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
      ? distanceFor(size, Math.min(width * 0.9, freeHeight / 0.32))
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

    // On very small screens the labels would cover the model
    const roomy = wide || freeHeight > 260;
    for (const label of labels) {
      const [x, y, z] = FOCUS[label.view].at;
      // The agent stands in front of the services, so its label goes below it
      if (label.view === 'agent') projected.set(x, 0, z + 2.1);
      else if (label.view === 'services') projected.set(x, 2.5, SERVICE_Z[2]);
      else projected.set(x, y + (label.view === 'queue' ? 0.9 : 1.8), z);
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
    floor.color.copy(cssColor('--floor'));
    lane.color.copy(cssColor('--lane'));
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
