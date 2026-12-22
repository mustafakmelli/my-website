import { type Camera, KIND, type Mesh, NEAR, type Press, STRIDE } from './pen';

/** Moves every corner to its place on the screen. Lines get their width and their wobble here. */
const CORNERS = `#version 300 es
layout(location = 0) in vec3 place;
layout(location = 1) in vec3 way;
layout(location = 2) in vec4 stroke; // side, width, gap between knots, shift
layout(location = 3) in vec3 life; // seed, sway, kind
layout(location = 4) in vec4 color;
uniform vec3 eye;
uniform vec4 look; // cos and sin of the turn, cos and sin of the tilt
uniform vec4 lens; // zoom, middle x, middle y, pixels in one unit
uniform vec2 size;
uniform float time;
uniform float sheet;
out vec4 paint;
out vec2 glow;
vec3 turned(vec3 v) {
  float right = v.x * look.x + v.z * look.y;
  float ahead = v.x * look.y - v.z * look.x;
  return vec3(right, v.y * look.z + ahead * look.w, ahead * look.z - v.y * look.w);
}
void main() {
  vec3 at = place;
  at.x += life.y * sin(time * 1.1 + at.y * 1.7 + at.z);
  at.y += life.y * 0.4 * sin(time * 1.7 + at.x * 3.0);
  vec3 seen = turned(at - eye);
  float depth = max(seen.z, ${NEAR});
  vec2 move = vec2(0.0);
  glow = vec2(0.0);
  if (life.z == ${KIND.line}.0) {
    vec3 along = turned(way);
    vec2 on = along.xy * depth - seen.xy * along.z;
    float reach = max(length(on), 1e-6);
    vec2 normal = vec2(-on.y, on.x) / reach;
    float metre = lens.x / depth;
    float alive = sin(life.x + sheet * 2.1) * 0.42;
    float shift = (stroke.w * 1.5 + alive) * lens.w * min(1.0, stroke.z * metre / (30.0 * lens.w));
    float near = clamp(sqrt(metre / (130.0 * lens.w)), 0.5, 2.6);
    float wide = max(0.4 * lens.w, stroke.y * near * lens.w * 0.95);
    move = normal * (shift + stroke.x * wide);
  } else if (life.z == ${KIND.glow}.0) {
    seen.xy += way.xy * way.z;
    glow = way.xy;
  } else move = vec2(1.0, -0.6) * stroke.y * lens.w * 0.5;
  gl_Position = vec4(
    (lens.y / size.x * 2.0 - 1.0) * seen.z + seen.x * lens.x * 2.0 / size.x + move.x * 2.0 / size.x * depth,
    (1.0 - lens.z / size.y * 2.0) * seen.z + seen.y * lens.x * 2.0 / size.y + move.y * 2.0 / size.y * depth,
    seen.z - ${NEAR * 2},
    seen.z
  );
  paint = color;
}`;

/** Fills the triangles, with a little paper grain in the colour. */
const COLORS = `#version 300 es
precision highp float;
in vec4 paint;
in vec2 glow;
uniform vec4 lens;
out vec4 color;
float grain(vec2 at) {
  return fract(sin(dot(floor(at), vec2(12.9898, 78.233))) * 43758.5453);
}
void main() {
  float strong = paint.a;
  if (glow != vec2(0.0)) {
    float left = max(0.0, 1.0 - length(glow));
    strong *= left * left;
  }
  vec2 at = mod(gl_FragCoord.xy / lens.w, 1024.0);
  float paper = 0.985 + 0.02 * grain(at / 1.6) + 0.012 * grain(at / 5.0);
  color = vec4(paint.rgb * paper, 1.0) * strong;
}`;

export type Printer = Press & {
  /** While this is true, meshes are kept but nothing appears on the screen. */
  quiet: boolean;
  begin: (camera: Camera, size: readonly [number, number], ratio: number, time: number, sheet: number) => void;
};

/** Draws meshes with WebGL. Returns nothing when the browser cannot do that. */
export const openPrinter = (canvas: HTMLCanvasElement): Printer | undefined => {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: true, depth: false });
  if (!gl) return undefined;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, COLORS],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [eye, look, lens, size, clock, sheetNumber] = ['eye', 'look', 'lens', 'size', 'time', 'sheet'].map(uniform);

  const slot = () => {
    const list = gl.createVertexArray();
    const [data, index] = [gl.createBuffer(), gl.createBuffer()];
    gl.bindVertexArray(list);
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    let from = 0;
    [3, 3, 4, 3].forEach((count, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, count, gl.FLOAT, false, STRIDE * 4, from * 4);
      from += count;
    });
    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, STRIDE * 4, from * 4);
    return {
      load: (mesh: Mesh, use: number) => {
        gl.bindVertexArray(list);
        gl.bindBuffer(gl.ARRAY_BUFFER, data);
        gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.corners * STRIDE), use);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index.subarray(0, mesh.count), use);
      },
      print: (count: number) => {
        gl.bindVertexArray(list);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      },
      drop: () => {
        gl.deleteVertexArray(list);
        gl.deleteBuffer(data);
        gl.deleteBuffer(index);
      },
    };
  };
  const live = slot();

  const printer: Printer = {
    quiet: false,
    begin: ({ at, tilt, turn, zoom, centre }, [wide, high], ratio, time, sheet) => {
      gl.viewport(0, 0, wide, high);
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.STENCIL_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.uniform3f(eye, ...at);
      gl.uniform4f(look, Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt));
      gl.uniform4f(lens, zoom, centre[0], centre[1], ratio);
      gl.uniform2f(size, wide, high);
      gl.uniform1f(clock, time);
      gl.uniform1f(sheetNumber, sheet);
    },
    print: (mesh) => {
      if (printer.quiet) return;
      live.load(mesh, gl.STREAM_DRAW);
      live.print(mesh.count);
    },
    keep: (mesh) => {
      const kept = slot();
      kept.load(mesh, gl.STATIC_DRAW);
      const { count } = mesh;
      return { print: () => !printer.quiet && kept.print(count), drop: kept.drop };
    },
    mask: (cut, inside) => {
      if (printer.quiet) return cut();
      gl.enable(gl.STENCIL_TEST);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.colorMask(false, false, false, false);
      gl.stencilFunc(gl.ALWAYS, 1, 1);
      gl.stencilOp(gl.REPLACE, gl.REPLACE, gl.REPLACE);
      cut();
      gl.colorMask(true, true, true, true);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
      gl.stencilFunc(gl.EQUAL, inside ? 1 : 0, 1);
    },
    unmask: () => gl.disable(gl.STENCIL_TEST),
  };
  return printer;
};
