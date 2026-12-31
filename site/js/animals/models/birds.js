// Everything with wings: parrots, gulls, the flamingo, butterflies, the firefly and bats.
// (`wings` are the two joints that flap; see behaviours.js.)
import * as THREE from 'three';
import { remember } from '../../remember.js';
import { simplex2, smoothstep } from '../../noise.js';
import { COAT, clay, eyes } from '../../shaping/clay.js';
import { bendy, chain, egg, flattened, melted, mirrored, roundStick } from '../../shaping/distance.js';
import { figure } from '../figure.js';
import { shades, spot } from '../paint.js';
import { joint } from '../shapes.js';
import { birdWing, butterflyWing, foldedWing, tailFan } from '../wings.js';
import { fireflyBody } from './forest.js';

// two joints on the back, with a wing on each
function addWings({ body, ...parts }, [x, y, z], wing) {
  const wings = [-1, 1].map((side) => {
    const pivot = joint(body, x, y, z * side);
    pivot.add(wing(side));
    return pivot;
  });
  return { body, ...parts, wings };
}

// ---- parrot ----------------------------------------------------------------

const PARROT_WING = 0.52;

const parrotBody = remember((plumage, wing, beak) => figure(() => {
  const [main, second, white, hook] = shades(plumage, wing, '#fdf6ea', beak);
  const cheeks = spot([0.35, 0.145, 0.1], 0.045, 0.012);
  const shape = melted(0.05, [
    chain([[-0.24, -0.05, 0], [-0.08, -0.02, 0], [0.1, 0.02, 0]], [0.08, 0.145, 0.15], 0.08),
    egg([0.27, 0.14, 0], [0.135, 0.125, 0.115]),
    mirrored(roundStick([0.02, -0.12, 0.05], [-0.06, -0.17, 0.05], 0.045, 0.02)),
  ]);
  const paint = (x, y, z, color) => {
    color.copy(main).lerp(second, smoothstep(-0.1, -0.26, x) * 0.8).lerp(white, cheeks(x, y, z));
  };
  const beakShape = melted(0.012, [bendy([[0.37, 0.16, 0], [0.45, 0.135, 0], [0.475, 0.07, 0], [0.455, 0.035, 0]], [0.052, 0.04, 0.02, 0.006]), roundStick([0.38, 0.095, 0], [0.425, 0.075, 0], 0.03, 0.014)]);
  return {
    body: [
      clay(shape, { step: 0.026, paint }),
      clay(beakShape, { step: 0.0135, paint: hook.getStyle(), coat: 0.2 }),
      ...eyes([0.345, 0.17, 0.088], 0.024, [0.55, 0.05, 1], { iris: '#f0c23a', white: '#2a1c14' }),
      ...tailFan({ at: [-0.25, -0.04, 0], tilt: -0.12, length: 0.42, width: 0.085, count: 5, spread: 0.35, colors: [main, second] }),
    ],
  };
}));

export const parrot = (plumage, wing, beak) => addWings(parrotBody(plumage, wing, beak)(), [0.08, 0.06, 0.1], (side) => birdWing(side, plumage, wing, PARROT_WING));

// ---- gull ------------------------------------------------------------------

const GULL_WHITE = '#fbfcfd', GULL_GREY = '#a9b6c2';
const GULL_WING = 0.85;

const gullBody = figure(() => {
  const [white, grey, yellow, red, dark] = shades(GULL_WHITE, GULL_GREY, '#f2b632', '#d8372a', '#3a4048');
  const shape = melted(0.05, [
    chain([[-0.27, 0.01, 0], [-0.08, 0, 0], [0.14, 0.01, 0]], [0.055, 0.135, 0.12], 0.1),
    egg([0.27, 0.095, 0], [0.115, 0.095, 0.09]),
  ]);
  const beak = bendy([[0.36, 0.085, 0], [0.46, 0.078, 0], [0.5, 0.055, 0]], [0.027, 0.02, 0.007]);
  const feet = mirrored(chain([[-0.12, -0.115, 0.045], [-0.28, -0.1, 0.05]], [0.012, 0.024]));
  return {
    body: [
      clay(shape, { step: 0.025, paint: (x, y, z, color) => color.copy(white).lerp(grey, smoothstep(0.06, 0.11, y) * smoothstep(0.16, 0.08, x)) }),
      clay(beak, { step: 0.012, paint: (x, y, z, color) => color.copy(yellow).lerp(red, spot([0.465, 0.06, 0], 0.012, 0.006)(x, y, z)), coat: 0.25 }),
      clay(feet, { step: 0.013, paint: '#f0a03a', coat: 0.4 }),
      ...eyes([0.32, 0.12, 0.068], 0.0175, [0.55, 0.05, 1], { iris: '#e8d27a', white: '#2a2a2a' }),
      ...tailFan({ at: [-0.24, 0.01, 0], tilt: 0, length: 0.22, width: 0.08, count: 6, spread: 0.7, colors: [white, dark] }),
    ],
  };
});

export const gull = () => addWings(gullBody(), [0.08, 0.06, 0.09], (side) => birdWing(side, GULL_WHITE, GULL_GREY, GULL_WING));

// ---- flamingo --------------------------------------------------------------

export const flamingo = figure(() => {
  const [pink, rose, pale, black] = shades('#ff9db8', '#f2668e', '#ffd3dc', '#26222a');
  const shape = melted(0.05, [
    chain([[-0.26, 0.76, 0], [-0.05, 0.77, 0], [0.14, 0.78, 0]], [0.07, 0.165, 0.13], 0.1),
    bendy([[0.16, 0.8, 0], [0.32, 0.86, 0], [0.33, 1.0, 0], [0.24, 1.13, 0], [0.27, 1.28, 0], [0.38, 1.33, 0]], [0.09, 0.055, 0.042, 0.037, 0.037, 0.045]),
    egg([0.4, 1.325, 0], [0.08, 0.06, 0.056]),
  ]);
  const bill = bendy([[0.455, 1.325, 0], [0.545, 1.3, 0], [0.575, 1.24, 0], [0.555, 1.195, 0]], [0.036, 0.033, 0.025, 0.008]);
  return {
    body: [
      clay(shape, { step: 0.026, paint: (x, y, z, color) => color.copy(pink).lerp(pale, smoothstep(0.72, 0.62, y) * 0.8).lerp(rose, smoothstep(0.4, 0.9, simplex2(x * 8, y * 8 + z * 5)) * 0.3) }),
      clay(bill, { step: 0.0135, paint: (x, y, z, color) => color.copy(y < 1.262 ? black : pale), coat: 0.25 }),
      ...eyes([0.428, 1.342, 0.043], 0.0165, [0.55, 0.05, 1], { iris: '#f2d23c' }),
      ...foldedWing(shape, { at: [0.12, 0.83], length: 0.38, colors: [rose, pink] }),
      ...tailFan({ at: [-0.26, 0.78, 0], tilt: -0.35, length: 0.17, width: 0.07, count: 5, spread: 0.6, colors: [pink, rose] }),
    ],
    legs: [-1, 1].map((side) => ({ at: [0, 0.66, 0.065 * side], shapes: [clay(melted(0.012, [
      chain([[0, 0.02, 0], [0, -0.14, 0], [-0.02, -0.34, 0], [0, -0.64, 0]], [0.05, 0.019, 0.017, 0.0125], 0.015),
      egg([-0.02, -0.34, 0], [0.024, 0.028, 0.024]),
      flattened(1, 3, -0.645, melted(0.03, [-0.5, 0, 0.5].map((turn) => roundStick([0, -0.645, 0], [Math.cos(turn) * 0.1, -0.645, Math.sin(turn) * 0.1], 0.022, 0.014)))),
    ]), { step: 0.016, paint: (x, y, z, color) => color.copy(pink).lerp(rose, smoothstep(-0.05, -0.12, y)), coat: (x, y) => (y > -0.08 ? COAT.fur : 0.45) })] })),
  };
});

// ---- butterfly and firefly -------------------------------------------------

const butterflyBody = figure(() => ({
  body: [
    clay(melted(0.01, [
      chain([[-0.11, -0.012, 0], [-0.04, 0, 0], [0.03, 0.004, 0]], [0.011, 0.018, 0.024]),
      egg([0.07, 0.008, 0], [0.022, 0.02, 0.022]),
      mirrored(bendy([[0.08, 0.02, 0.008], [0.14, 0.055, 0.03], [0.175, 0.055, 0.045]], [0.0035, 0.003, 0.006])),
    ]), { step: 0.0075, paint: (x, y, z, color) => color.set(Math.sin(x * 190) > 0.3 && x < 0 ? '#8a5a2c' : '#2b1a12') }),
    ...eyes([0.08, 0.013, 0.014], 0.0105, [1, 0.1, 0.8]),
  ],
}));

export const butterfly = (color) => addWings(butterflyBody(), [0, 0.01, 0.008], (side) => butterflyWing(side, color));

export function firefly() {
  const insect = addWings(fireflyBody(), [0.05, 0.045, 0.02], (side) => {
    const wing = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#e4f0ff', transparent: true, opacity: 0.55, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    wing.scale.set(0.05, 1, 0.095);
    wing.position.set(-0.03, 0.01, 0.09 * side);
    return wing;
  });
  // glows by itself, so it needs its own bright material
  const light = (radius, extra) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 10), new THREE.MeshBasicMaterial({ toneMapped: false, ...extra }));
    ball.position.set(-0.08, 0, 0);
    insect.body.add(ball);
  };
  light(0.075, { color: '#f4ff7a' });
  light(0.2, { color: '#e8ff5a', transparent: true, opacity: 0.2, depthWrite: false });
  return insect;
}

// ---- bat -------------------------------------------------------------------

const batBody = figure(() => {
  const [fur, pale, pink] = shades('#7a5a78', '#c9a6b8', '#f0a8b4');
  const shape = melted(0.03, [
    egg([-0.03, 0, 0], [0.12, 0.085, 0.08]), egg([0.1, 0.035, 0], [0.075, 0.07, 0.072]), egg([0.165, 0.02, 0], [0.025, 0.02, 0.026]),
    mirrored(flattened(0, 2, 0.09, roundStick([0.09, 0.09, 0.045], [0.08, 0.175, 0.07], 0.042, 0.012))), // big ears
  ]);
  return {
    body: [
      clay(shape, { step: 0.015, paint: (x, y, z, color) => color.copy(fur).lerp(pale, smoothstep(-0.02, -0.06, y)).lerp(pink, spot([0.118, 0.12, 0.052], 0.018, 0.012)(x, y, z)) }),
      ...eyes([0.155, 0.055, 0.038], 0.019, [1, 0.05, 0.5], { iris: '#2c1a10', white: '#fdf6ea' }),
    ],
  };
});

const BAT_WING = 0.42;
// a thin skin between long fingers, with a scalloped edge
const batSkin = remember(() => {
  const wing = new THREE.Shape().moveTo(0.1, 0).quadraticCurveTo(0.16, 0.2, 0.05, BAT_WING)
    .quadraticCurveTo(-0.06, 0.34, -0.12, 0.33).quadraticCurveTo(-0.08, 0.22, -0.17, 0.18).quadraticCurveTo(-0.09, 0.1, -0.1, 0);
  return new THREE.ShapeGeometry(wing, 8).rotateX(Math.PI / 2);
});
const batSkinMaterial = remember(() => new THREE.MeshStandardMaterial({ color: '#5b3f5c', roughness: 0.7, side: THREE.DoubleSide }));

export const bat = () => addWings(batBody(), [-0.02, 0.03, 0.05], (side) => {
  const wing = new THREE.Mesh(batSkin(), batSkinMaterial());
  wing.scale.z = side;
  return wing;
});
