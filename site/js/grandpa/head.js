// Opa's head: a big nose, kind blue eyes, a white beard, glasses and a straw hat.
import * as THREE from 'three';
import { simplex2 } from '../noise.js';
import { remember } from '../remember.js';
import { COAT, clay, eyes, line, painted } from '../shaping/clay.js';
import { bumpy, chain, egg, melted, mirrored, roundStick } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';

export const SKIN = '#e6ab86';
const BLUSH = new THREE.Color('#dd8468');
const skinColor = new THREE.Color(SKIN);
const WHITE_HAIR = new THREE.Color('#f7f5f0'), SHADED_HAIR = new THREE.Color('#cfccc6');
const STRAW = new THREE.Color('#f3dc9a'), DARK_STRAW = new THREE.Color('#c9a35c');

const EYE = { at: [0.137, 1.688, 0.047], radius: 0.0215 };

const RED_SPOTS = [[0.205, 1.625, 0, 0.05, 0.75], [0.12, 1.625, 0.075, 0.05, 0.6], [0.02, 1.65, 0.14, 0.05, 0.5]]; // nose, cheeks, ears
function paintFace(x, y, z, color) {
  let red = 0;
  for (const [sx, sy, sz, size, strength] of RED_SPOTS) red = Math.max(red, strength * (1 - Math.hypot(x - sx, y - sy, Math.abs(z) - sz) / size));
  color.copy(skinColor).lerp(BLUSH, red);
}

function face() {
  const lids = [ // around the eyes, so they do not bulge
    chain([[0.137, 1.709, 0.026], [0.146, 1.714, 0.048], [0.132, 1.708, 0.072]], [0.008, 0.009, 0.007], 0.006),
    chain([[0.142, 1.669, 0.028], [0.147, 1.665, 0.048], [0.134, 1.668, 0.07]], [0.007, 0.008, 0.006], 0.006),
  ];
  const skull = melted(0.03, [
    egg([0.02, 1.68, 0], [0.13, 0.15, 0.115]),
    egg([0.055, 1.59, 0], [0.095, 0.08, 0.085]),
    mirrored(egg([0.1, 1.622, 0.055], [0.045, 0.036, 0.036])), // cheeks
    roundStick([0.13, 1.725, -0.05], [0.13, 1.725, 0.05], 0.022), // brow
    roundStick([0.01, 1.4, 0], [0.02, 1.56, 0], 0.066, 0.06), // neck
    mirrored(egg([0.015, 1.655, 0.122], [0.026, 0.04, 0.014])),
  ]);
  const nose = chain([[0.142, 1.69, 0], [0.18, 1.637, 0], [0.188, 1.625, 0]], [0.016, 0.026, 0.028], 0.012);
  return melted(0.012, [skull, nose, mirrored(melted(0.004, lids))]);
}

const paintHair = (x, y, z, color) => color.lerpColors(SHADED_HAIR, WHITE_HAIR, 0.5 + 0.5 * simplex2(z * 70 + x * 40, y * 14));
const locks = (x, y, z) => simplex2(z * 45 + x * 25, y * 9);

function hair() {
  const beard = melted(0.03, [
    chain([[0.115, 1.55, 0], [0.12, 1.47, 0], [0.1, 1.395, 0]], [0.062, 0.062, 0.026], 0.04),
    mirrored(chain([[0.03, 1.63, 0.11], [0.055, 1.565, 0.098], [0.095, 1.51, 0.05]], [0.022, 0.036, 0.055], 0.03)),
  ]);
  const roundTheBack = melted(0.03, [
    egg([-0.045, 1.665, 0], [0.1, 0.115, 0.122]),
    mirrored(egg([-0.02, 1.7, 0.1], [0.045, 0.05, 0.034])),
  ]);
  const moustache = mirrored(chain([[0.172, 1.598, 0.006], [0.168, 1.585, 0.045], [0.135, 1.578, 0.088], [0.12, 1.592, 0.108]], [0.021, 0.022, 0.014, 0.006], 0.01));
  const brows = mirrored(chain([[0.152, 1.734, 0.022], [0.155, 1.745, 0.05], [0.133, 1.737, 0.085]], [0.01, 0.013, 0.007], 0.008));
  const look = { step: 0.0105, paint: paintHair };
  return [
    clay(bumpy(0.006, locks, melted(0.004, [beard, roundTheBack])), look),
    clay(bumpy(0.003, locks, moustache), { ...look, step: 0.007 }),
    clay(bumpy(0.002, locks, brows), { ...look, step: 0.005 }),
  ];
}

function glasses() {
  const metal = (geometry) => painted(geometry, '#8a6a35', COAT.shiny);
  const wire = (points) => metal(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point))), 10, 0.0028, 6));
  return [
    ...[-1, 1].flatMap((side) => [
      metal(new THREE.TorusGeometry(0.034, 0.0026, 6, 26).rotateY(Math.PI / 2 + side * -0.16).translate(0.174, 1.684, side * 0.046)),
      wire([[0.168, 1.69, side * 0.08], [0.1, 1.69, side * 0.118], [0.01, 1.685, side * 0.13]]),
    ]),
    wire([[0.18, 1.69, -0.013], [0.188, 1.696, 0], [0.18, 1.69, 0.013]]),
  ];
}

// woven: rings around, strands across
function paintStraw(x, y, z, color) {
  const around = Math.atan2(z, x) * 34, out = Math.hypot(x, z) * 300 + y * 300;
  color.lerpColors(DARK_STRAW, STRAW, 0.6 + 0.2 * Math.sin(around) * Math.sin(out) + 0.2 * simplex2(around * 0.3, out * 0.05));
}

function hat() {
  const outline = [[0.128, -0.012], [0.2, -0.018], [0.27, -0.004], [0.305, 0.014], [0.309, 0.02], [0.303, 0.022], [0.268, 0.006], [0.2, -0.006], [0.15, 0], [0.143, 0.012],
    [0.139, 0.05], [0.134, 0.1], [0.125, 0.125], [0.105, 0.138], [0.06, 0.13], [0, 0.122]].map(([radius, up]) => new THREE.Vector2(radius, up));
  const straw = new THREE.LatheGeometry(outline, 72);
  const { position } = straw.attributes;
  for (let i = 0; i < position.count; i++) { // an old hat is never quite flat
    const x = position.getX(i), z = position.getZ(i);
    const out = Math.max(0, Math.hypot(x, z) - 0.15);
    position.setY(i, position.getY(i) + Math.sin(Math.atan2(z, x) * 3 + 0.7) * out * 0.09);
  }
  straw.computeVertexNormals();
  const ribbon = new THREE.CylinderGeometry(0.1435, 0.1475, 0.034, 40, 1, true).translate(0, 0.03, 0);
  return [painted(straw, paintStraw, COAT.cloth), painted(ribbon, '#d8402f', COAT.cloth)]
    .map((geometry) => geometry.rotateZ(0.07).translate(0.012, 1.765, 0));
}

export const headGeometry = remember(() => {
  const skin = face();
  return mergeShapes([
    clay(skin, { step: 0.009, paint: paintFace, coat: COAT.skin }),
    ...hair(), ...glasses(), ...hat(),
    ...eyes(EYE.at, EYE.radius, [1, -0.03, 0.06], { iris: '#4f8fc4', white: '#f6f2ec' }),
    line(skin, [[0.16, 1.572, -0.024], [0.165, 1.565, 0], [0.16, 1.572, 0.024]], 0.006, '#b9584c'), // his smile, under the moustache
  ]);
});
