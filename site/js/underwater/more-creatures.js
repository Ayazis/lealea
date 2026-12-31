// More creatures you only meet deep in the sea: a friendly shark, sea horses,
// a fish that blows itself up, and starfish.
import * as THREE from 'three';
import { figure } from '../animals/figure.js';
import { shades } from '../animals/paint.js';
import { simplex2, smoothstep } from '../noise.js';
import { clay, eyes, fin, line, patch } from '../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, melted, mirrored, roundStick } from '../shaping/distance.js';

// ---- shark -----------------------------------------------------------------

// Surprise: he only eats seaweed, there is some between his teeth.
export const shark = figure(() => {
  const [back, belly] = shades('#6f8fae', '#f2f5f5');
  const paint = (x, y, z, color) => color.copy(back).lerp(belly, smoothstep(0.02, -0.07, y + Math.sin(x * 2.4) * 0.03) * (Math.abs(z) < 0.42 ? 1 : 0));
  const shape = melted(0.08, [
    bendy([[-1.6, 0.05, 0], [-0.9, 0.03, 0], [0, 0, 0], [0.8, 0, 0], [1.3, 0.03, 0]], [0.06, 0.2, 0.37, 0.34, 0.17]),
    flattened(2, 4, 0, bendy([[0.15, 0.3, 0], [-0.05, 0.56, 0], [-0.22, 0.76, 0]], [0.22, 0.13, 0.03])),
    mirrored(flattened(1, 3, -0.15, bendy([[0.45, -0.15, 0.26], [0.25, -0.15, 0.62], [-0.02, -0.15, 0.95]], [0.18, 0.13, 0.03]))),
  ]);
  const smile = [[0.9, -0.12, 0.28], [1.1, -0.15, 0.17], [1.22, -0.13, 0], [1.1, -0.15, -0.17], [0.9, -0.12, -0.28]];
  return {
    body: [
      clay(shape, { step: 0.055, paint, coat: 0.3 }),
      ...eyes([0.98, 0.09, 0.24], 0.055, [0.6, 0.1, 1], { iris: '#3f9ad0', white: '#ffffff' }),
      line(shape, smile, 0.026, '#fdfdfd', 0.1), line(shape, smile.map(([x, y, z]) => [x, y - 0.035, z]), 0.012, '#33475a'),
      line(shape, [[1.08, -0.12, 0.17], [1.1, -0.2, 0.17]], 0.02, '#4f9a3c', 0.2), // seaweed
    ],
    tail: [{ at: [-1.58, 0.05, 0], shapes: [clay(flattened(2, 3.5, 0, melted(0.05, [
      bendy([[0, 0, 0], [-0.2, 0.3, 0], [-0.42, 0.58, 0]], [0.1, 0.12, 0.02]), bendy([[0, 0, 0], [-0.14, -0.2, 0], [-0.28, -0.36, 0]], [0.1, 0.1, 0.02]),
    ])), { step: 0.045, paint: back.getStyle(), coat: 0.3 })] }],
  };
}, { far: 25 });

// ---- sea horse -------------------------------------------------------------

const SEAHORSES = [['#ffb52e', '#e8702a'], ['#ff8fb4', '#c4508c'], ['#8fd45c', '#3f9a6a']].map(([light, deep]) => figure(() => {
  const [color, ring] = shades(light, deep);
  const rings = (x, y) => Math.sin(y * 95 + x * 20);
  const paint = (x, y, z, out) => out.copy(color).lerp(ring, smoothstep(0.3, 0.95, rings(x, y)) * 0.6 + smoothstep(0.02, -0.12, x) * 0.3);
  const shape = bumpy(0.005, (x, y) => -rings(x, y), melted(0.025, [
    bendy([[0.02, 0.36, 0], [0.03, 0.24, 0], [0.05, 0.1, 0], [0, -0.06, 0], [-0.03, -0.2, 0], [0.04, -0.31, 0], [0.12, -0.27, 0], [0.09, -0.2, 0]], [0.06, 0.07, 0.1, 0.07, 0.04, 0.028, 0.02, 0.012]),
    egg([0.05, 0.42, 0], [0.085, 0.07, 0.06]), chain([[0.1, 0.4, 0], [0.23, 0.36, 0]], [0.032, 0.024]), egg([0.235, 0.358, 0], [0.018, 0.03, 0.028]),
    ...[[0, 0.5], [0.05, 0.52], [0.09, 0.5]].map(([x, y]) => roundStick([0.045, 0.45, 0], [x, y, 0], 0.02, 0.008)), // its crown
  ]));
  return {
    body: [
      clay(shape, { step: 0.015, paint, coat: 0.35 }),
      ...eyes([0.08, 0.435, 0.05], 0.019, [0.5, 0.05, 1], { iris: '#26334a', white: '#fffbe8' }),
    ],
    tail: [{ at: [-0.05, 0.1, 0], shapes: [fin([[0.01, 0.06], [-0.09, 0.09], [-0.12, 0], [-0.09, -0.07], [0.01, -0.05]], { paint: light })] }],
  };
}));
export const seahorse = (i) => SEAHORSES[i % SEAHORSES.length]();

// ---- pufferfish ------------------------------------------------------------

export const pufferfish = figure(() => {
  const [top, belly, dots] = shades('#f0c040', '#fffbea', '#8a5a2a');
  const spikes = Array.from({ length: 70 }, (_, i) => {
    const up = 1 - (2 * (i + 0.5)) / 70, turn = i * 2.39996, flat = Math.sqrt(1 - up * up);
    return [Math.cos(turn) * flat, up, Math.sin(turn) * flat];
  }).filter(([x]) => Math.abs(x) < 0.85);
  const ball = egg([0, 0, 0], [0.3, 0.28, 0.28]);
  const paint = (x, y, z, color) => color.copy(top).lerp(dots, smoothstep(0.35, 0.6, simplex2(x * 11, z * 11 + y * 4)) * smoothstep(0, 0.1, y)).lerp(belly, smoothstep(0.02, -0.08, y));
  const lips = new THREE.TorusGeometry(1, 0.4, 8, 16);
  return {
    body: [
      clay(melted(0.02, [ball, ...spikes.map(([x, y, z]) => roundStick([x * 0.26, y * 0.25, z * 0.25], [x * 0.37, y * 0.35, z * 0.35], 0.022, 0.004))]), { step: 0.024, paint, coat: 0.3 }),
      ...eyes([0.21, 0.1, 0.155], 0.05, [0.8, 0.1, 0.8], { iris: '#3aa0a8', white: '#ffffff' }),
      patch(ball, [0.3, -0.02, 0], lips, { size: 0.03, paint: '#e88a7a', coat: 0.3 }),
    ],
    tail: [{ at: [-0.28, 0, 0], shapes: [fin([[0.02, 0.03], [-0.1, 0.09], [-0.14, 0], [-0.1, -0.09], [0.02, -0.03]], { paint: '#f0a030' })] }],
  };
});

// ---- starfish --------------------------------------------------------------

const STARS = [['#ff7a4a', '#ffd0a0'], ['#d85aa8', '#ffc4e4'], ['#5a8af0', '#c8dcff']].map(([color, dots]) => figure(() => {
  const [main, light] = shades(color, dots);
  const arms = Array.from({ length: 5 }, (_, i) => {
    const turn = (i / 5) * Math.PI * 2;
    return roundStick([0, 0.06, 0], [Math.cos(turn) * 0.38, 0.04, Math.sin(turn) * 0.38], 0.11, 0.035);
  });
  const shape = melted(0.08, arms);
  return {
    body: [
      clay(shape, { step: 0.03, paint: (x, y, z, out) => out.copy(main).lerp(light, smoothstep(0.35, 0.6, simplex2(x * 17, z * 17))), coat: 0.5 }),
      ...eyes([0.07, 0.15, 0.05], 0.03, [0.7, 1, 0.1], { iris: '#22180f', white: '#ffffff' }),
    ],
  };
}));
export const starfish = (i) => STARS[i % STARS.length]();
