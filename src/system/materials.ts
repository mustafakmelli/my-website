import {
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  MeshStandardMaterial,
  RepeatWrapping,
  Shape,
  SRGBColorSpace,
  type BufferGeometry,
} from 'three';

export const COLOR = {
  basalt: '#24222b',
  stone: '#f4ead6',
  shade: '#d3c3a2',
  brass: '#f2b632',
  coral: '#ef5b45',
  shutter: '#17938a',
  steel: '#dfe8ea',
  dark: '#152b30',
  jasmine: '#ffffff',
};

export const paint = (color: string, roughness = 0.7, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });

const texture = (width: number, height: number, draw: (pen: CanvasRenderingContext2D) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const result = new CanvasTexture(canvas);
  result.colorSpace = SRGBColorSpace;
  result.wrapS = result.wrapT = RepeatWrapping;
  result.anisotropy = 8;
  return result;
};

/** Ablaq, the rows of dark and light stone that Damascus is known for. */
export const ablaq = () =>
  new MeshStandardMaterial({
    roughness: 0.8,
    map: texture(4, 64, (pen) => {
      pen.fillStyle = COLOR.stone;
      pen.fillRect(0, 0, 4, 64);
      pen.fillStyle = COLOR.basalt;
      pen.fillRect(0, 0, 4, 30);
    }),
  });

/** Wraps a shape in horizontal stone rows, whatever its form. */
export const courses = (geometry: BufferGeometry, rowPair = 0.46) => {
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) uv.setXY(i, 0.5, position.getY(i) / rowPair);
  return geometry;
};

const starPoints = (radius: number) => {
  // Two squares, one turned by 45 degrees, cross at this inner radius
  const inner = (radius * Math.SQRT1_2) / Math.cos(Math.PI / 8);
  return Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    const r = i % 2 ? inner : radius;
    return [Math.cos(angle) * r, Math.sin(angle) * r] as const;
  });
};

/** The eight-pointed star shared by Damascus tiles and the plan of the Petronas Towers. */
export const starShape = (radius: number) => {
  const shape = new Shape();
  starPoints(radius).forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};

export const starTiles = () =>
  texture(256, 256, (pen) => {
    pen.fillStyle = '#ffffff';
    pen.fillRect(0, 0, 256, 256);
    pen.translate(128, 128);
    const star = (radius: number, color: string) => {
      pen.fillStyle = color;
      pen.beginPath();
      for (const [x, y] of starPoints(radius)) pen.lineTo(x, y);
      pen.fill();
    };
    star(127, '#d9cfbd');
    star(104, '#f6f0e4');
    star(44, '#d9cfbd');
  });

/** A wall with a pointed arch cut out of it, centred on x and standing on y = 0. */
export const archWall = (width: number, height: number, depth: number, opening: number, spring: number) => {
  const wall = new Shape();
  wall.moveTo(-width / 2, 0);
  wall.lineTo(-opening / 2, 0);
  wall.lineTo(-opening / 2, spring);
  const tip = spring + opening * 0.72;
  wall.quadraticCurveTo(-opening / 2, spring + opening * 0.46, 0, tip);
  wall.quadraticCurveTo(opening / 2, spring + opening * 0.46, opening / 2, spring);
  wall.lineTo(opening / 2, 0);
  wall.lineTo(width / 2, 0);
  wall.lineTo(width / 2, height);
  wall.lineTo(-width / 2, height);
  wall.closePath();
  const geometry = new ExtrudeGeometry(wall, { depth, bevelEnabled: false, curveSegments: 18 });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
};

/** A roof with a ridge along x. */
export const gable = (width: number, height: number, depth: number) => {
  const side = new Shape();
  side.moveTo(-depth / 2, 0);
  side.lineTo(0, height);
  side.lineTo(depth / 2, 0);
  side.closePath();
  const geometry = new ExtrudeGeometry(side, { depth: width, bevelEnabled: false });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-width / 2, 0, 0);
  return geometry;
};

export const cssColor = (name: string) =>
  new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
