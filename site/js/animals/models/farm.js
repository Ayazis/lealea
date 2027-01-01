// Animals of the farm: cow and sheep.
import * as THREE from 'three';
import { simplex2, smoothstep } from '../../noise.js';
import { COAT, clay, eyes, line, patch } from '../../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, melted, mirrored, roundStick } from '../../shaping/distance.js';
import { figure, fourLegs } from '../figure.js';
import { shades } from '../paint.js';

const NOSTRIL = new THREE.CircleGeometry(1, 8);

// ---- cow -------------------------------------------------------------------

export const cow = figure(() => {
  const [white, black, pink, hoof, horn] = shades('#f7f3ea', '#2a2524', '#eeb0ac', '#3d332c', '#e6d8b4');
  const paint = (x, y, z, color) => {
    color.copy(white).lerp(black, smoothstep(0.08, 0.14, simplex2(x * 1.5 + 3, y * 1.3 + z * 1.6)));
    if (x > 0.72) color.lerpColors(black, white, smoothstep(0.075, 0.045, Math.abs(z))); // a white blaze on its face
    color.lerp(pink, smoothstep(1.13, 1.17, x));
  };
  const ears = mirrored(flattened(1, 2, 1.33, roundStick([0.82, 1.34, 0.13], [0.79, 1.31, 0.32], 0.05, 0.04)));
  const shape = melted(0.09, [
    chain([[-0.6, 0.97, 0], [0, 0.93, 0], [0.45, 1.0, 0]], [0.31, 0.36, 0.3], 0.15),
    chain([[0.5, 1.08, 0], [0.8, 1.26, 0]], [0.22, 0.15]),
    chain([[0.84, 1.27, 0], [1.08, 1.1, 0]], [0.15, 0.115], 0.05), egg([1.14, 1.06, 0], [0.09, 0.09, 0.11]), ears,
  ]);
  const horns = mirrored(bendy([[0.8, 1.38, 0.07], [0.8, 1.45, 0.14], [0.83, 1.54, 0.13]], [0.034, 0.028, 0.008]));
  const tail = bendy([[-0.88, 1.12, 0], [-0.98, 0.9, 0], [-0.97, 0.55, 0.02]], [0.032, 0.02, 0.018]);
  const udder = melted(0.03, [egg([-0.35, 0.6, 0], [0.17, 0.12, 0.15]), mirrored(roundStick([-0.29, 0.54, 0.06], [-0.29, 0.45, 0.065], 0.022)), mirrored(roundStick([-0.42, 0.54, 0.06], [-0.42, 0.45, 0.065], 0.022))]);
  return {
    body: [
      clay(shape, { step: 0.05, paint }),
      clay(horns, { step: 0.02, paint: horn.getStyle(), coat: 0.4 }),
      clay(tail, { step: 0.022, paint: '#f2ede2' }), clay(egg([-0.97, 0.5, 0.02], [0.05, 0.12, 0.05]), { step: 0.025, paint: '#2a2524' }),
      clay(udder, { step: 0.03, paint: pink.getStyle(), coat: COAT.skin }),
      ...eyes([0.93, 1.27, 0.118], 0.03, [0.8, 0.05, 1], { iris: '#3a2213' }),
      ...[-1, 1].map((side) => patch(shape, [1.24, 1.08, side * 0.045], NOSTRIL, { size: 0.02, paint: '#8c4f52' })),
      line(shape, [[1.17, 1.0, -0.08], [1.21, 0.99, 0], [1.17, 1.0, 0.08]], 0.008, '#8c4f52'),
    ],
    legs: fourLegs({ front: 0.42, back: -0.6, y: 0.75, z: 0.19 }, (side, front) => [clay(chain([[0, 0, 0], [front ? 0 : -0.05, -0.36, 0], [0, -0.7, 0]], [0.13, 0.072, 0.068], 0.04), {
      step: 0.036, paint: (x, y, z, color) => color.copy(white).lerp(hoof, smoothstep(-0.63, -0.66, y)), coat: (x, y) => (y < -0.65 ? 0.4 : COAT.fur),
    })]),
  };
}, { far: 20 });

// ---- sheep -----------------------------------------------------------------

export const sheep = figure(() => {
  const [wool, shade] = shades('#f8f3e6', '#d9cfb8');
  const curls = (x, y, z) => simplex2(x * 11 + y * 4, z * 11 - y * 9);
  const paintWool = (x, y, z, color) => color.lerpColors(shade, wool, 0.6 - curls(x, y, z) * 0.4);
  const fleece = bumpy(0.022, curls, melted(0.1, [
    chain([[-0.27, 0.58, 0], [0, 0.6, 0], [0.24, 0.62, 0]], [0.25, 0.28, 0.25], 0.1), egg([0.44, 0.88, 0], [0.13, 0.1, 0.12]), egg([-0.52, 0.6, 0], [0.09, 0.09, 0.08]),
  ]));
  const head = melted(0.04, [
    egg([0.5, 0.78, 0], [0.15, 0.13, 0.115], -0.4), egg([0.61, 0.7, 0], [0.08, 0.07, 0.075]),
    mirrored(flattened(1, 2, 0.8, roundStick([0.42, 0.8, 0.09], [0.38, 0.77, 0.23], 0.045, 0.035))),
  ]);
  return {
    body: [
      clay(fleece, { step: 0.036, paint: paintWool }),
      clay(head, { step: 0.025, paint: '#3c3532', coat: COAT.skin }),
      ...eyes([0.575, 0.81, 0.083], 0.026, [0.8, 0.05, 0.8], { iris: '#d8a63a', white: '#f4ead2' }),
      line(head, [[0.66, 0.66, -0.04], [0.69, 0.655, 0], [0.66, 0.66, 0.04]], 0.006, '#e8a8a0'),
    ],
    legs: fourLegs({ front: 0.2, back: -0.24, y: 0.42, z: 0.13 }, () => [clay(chain([[0, 0, 0], [0, -0.39, 0]], [0.06, 0.042]), { step: 0.025, paint: '#3c3532', coat: COAT.skin })]),
  };
});
