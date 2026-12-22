import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blend, KIND, type Mesh, Pen, type Point, type Press, read, STRIDE, thin } from './pen.ts';

const open = () => {
  const seen = { live: 0, kept: 0, dropped: 0, corners: 0, data: new Float32Array() };
  const count = (mesh: Mesh) => {
    seen.corners = mesh.corners;
    seen.data = mesh.data.slice(0, mesh.corners * STRIDE);
  };
  const press: Press = {
    print: (mesh) => {
      seen.live++;
      count(mesh);
    },
    keep: (mesh) => {
      seen.kept++;
      count(mesh);
      return { print: () => {}, drop: () => seen.dropped++ };
    },
    mask: (cut) => cut(),
    unmask: () => {},
  };
  const pen = new Pen(press);
  pen.camera = { at: [0, 1.7, 5], tilt: 0.2, turn: 0.6, zoom: 900, centre: [700, 450] };
  pen.begin();
  return { pen, seen };
};
const square: Point[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];

test('things that do not move are sent to the graphics card once', () => {
  const { pen, seen } = open();
  for (let i = 0; i < 10; i++) pen.once('wall', 'day', [0, 1, 4], () => pen.shape(square, '#ff0000'));
  assert.equal(seen.kept, 1);
  pen.once('wall', 'night', [0, 1, 4], () => pen.shape(square, '#0000ff'));
  assert.deepEqual([seen.kept, seen.dropped], [2, 1]);
});

test('a place on the floor and its spot on the screen belong together', () => {
  const { pen } = open();
  const spot = pen.spot([1.2, 0.5, -4])!;
  const back = pen.ground(spot.x, spot.y, 0.5)!;
  [1.2, 0.5, -4].forEach((value, i) => assert.ok(Math.abs(back[i] - value) < 1e-6));
});

test('a room turned to the right is drawn where it stands', () => {
  const { pen } = open();
  pen.inside({ at: [5, 0, -4], turn: Math.PI / 2 }, () => {
    const [x, y, z] = pen.place([1, 2, -3]);
    assert.ok(Math.abs(x - 8) < 1e-9 && y === 2 && Math.abs(z + 3) < 1e-9);
  });
});

test('a line becomes a strip with two sides', () => {
  const { pen, seen } = open();
  pen.line(square.slice(0, 2), 1, '#000000');
  pen.flush();
  assert.ok(seen.corners >= 4 && seen.corners % 2 === 0);
  assert.equal(seen.data[12], KIND.line);
  assert.equal(seen.data[6] + seen.data[6 + STRIDE], 0);
});

test('colours', () => {
  assert.equal(read('#ff8000'), 0xff0080ff);
  assert.equal(read(thin('#ff8000', 0.5)), 0x800080ff);
  assert.equal(read('rgb(255 128 0 / 1)'), 0xff0080ff);
  assert.equal(blend('#000000', '#ff8040', 0.5), '#804020');
});
