import { curve, type Pen, type Point } from './pen';
import { facing, type Palette, ring } from './shapes';

/** A cat that turns up in every room. Its eyes and tail move. */
export const cat = (pen: Pen, colors: Palette, time: number, look: number, [x, y, z]: Point) => {
  const at = facing(z, x, y, 0.72);
  const tail = Math.sin(time * 1.4) * 0.1;
  pen.line(
    at(
      curve([
        [0.24, 0.06],
        [0.5, 0.03],
        [0.68, 0.12],
        [0.7 + tail, 0.34],
        [0.6 + tail * 1.6, 0.48],
      ])
    ),
    4.2,
    colors.basalt
  );
  const body = curve(
    [
      [-0.2, 0],
      [-0.24, 0.3],
      [-0.16, 0.6],
      [0.02, 0.68],
      [0.2, 0.52],
      [0.32, 0.2],
      [0.28, 0],
      [0.05, -0.02],
    ],
    true,
    5
  );
  pen.shape(at(body), colors.lime, 1.1);
  pen.wash(
    at(
      curve(
        [
          [0.06, 0.62],
          [0.2, 0.5],
          [0.31, 0.2],
          [0.27, 0.02],
          [0.14, 0.12],
          [0.1, 0.4],
        ],
        true,
        4
      )
    ),
    colors.basalt,
    0
  );
  pen.line(
    at([
      [-0.1, 0.01],
      [-0.09, 0.26],
    ]),
    0.8
  );
  pen.line(
    at([
      [0.02, 0.01],
      [0.01, 0.2],
    ]),
    0.8
  );
  const turn = look * 0.05;
  const face = facing(z + 0.01, x + (turn - 0.06) * 0.72, y + 0.56, 0.72);
  pen.shape(
    face([
      [-0.2, 0.14],
      [-0.2, 0.42],
      [-0.06, 0.29],
    ]),
    colors.lime,
    0.9
  );
  pen.shape(
    face([
      [0.2, 0.14],
      [0.2, 0.42],
      [0.06, 0.29],
    ]),
    colors.basalt,
    0.9
  );
  pen.shape(
    face(
      curve(
        [
          [-0.22, 0.1],
          [-0.17, 0.25],
          [0, 0.3],
          [0.17, 0.25],
          [0.22, 0.1],
          [0.12, -0.04],
          [-0.12, -0.04],
        ],
        true,
        4
      )
    ),
    colors.lime,
    1
  );
  pen.wash(
    face(
      curve(
        [
          [0.03, 0.29],
          [0.17, 0.24],
          [0.21, 0.1],
          [0.08, 0.1],
        ],
        true,
        4
      )
    ),
    colors.basalt,
    0
  );
  const blink = time % 5 < 0.16;
  for (const u of [-0.09, 0.09]) {
    if (blink)
      pen.line(
        face([
          [u - 0.035, 0.13],
          [u + 0.035, 0.13],
        ]),
        0.9
      );
    else {
      pen.shape(face(ring(u, 0.13, 0.045, 8)), colors.lamp, 0.5);
      pen.wash(face(ring(u + turn * 0.4, 0.13, 0.022, 6, 1.6)), colors.ink, 0);
    }
  }
  pen.line(
    face([
      [-0.03, 0.05],
      [0, 0.03],
      [0.03, 0.05],
    ]),
    0.8
  );
  for (const way of [-1, 1])
    for (const v of [0.02, 0.06])
      pen.line(
        face([
          [way * 0.08, v + 0.01],
          [way * 0.3, v * 2 - 0.02],
        ]),
        0.4
      );
};
