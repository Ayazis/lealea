// Opa's body: a holiday shirt with flowers over a round belly, and blue shorts.
import * as THREE from 'three';
import { mulberry32, simplex2 } from '../noise.js';
import { COAT, clay, line, painted, patch } from '../shaping/clay.js';
import { bumpy, egg, melted, mirrored, roundStick } from '../shaping/distance.js';

const SHIRT = new THREE.Color('#ec5f3f'), SHIRT_SHADE = new THREE.Color('#cf4a30');
export const SHORTS = '#2d6a8c';
const FLOWERS = 64; // tries: they do not all fit
const FLOWER_COLORS = ['#fff3dc', '#ffd84f', '#ffffff', '#ffb9c9'];

const folds = (x, y, z) => simplex2(y * 7 + z * 3, x * 5 + z * 4) * 0.7 + simplex2(y * 16 - z * 6, x * 9) * 0.3;
export const paintShirt = (x, y, z, color) => color.lerpColors(SHIRT_SHADE, SHIRT, 0.6 + folds(x, y, z) * 0.6);

const shirtShape = () => bumpy(0.006, folds, melted(0.07, [
  egg([0.045, 1.06, 0], [0.165, 0.19, 0.185]), // the belly
  egg([-0.005, 1.27, 0], [0.125, 0.19, 0.185]),
  roundStick([-0.005, 1.385, -0.15], [-0.005, 1.385, 0.15], 0.07),
  egg([0.02, 0.93, 0], [0.15, 0.09, 0.175]),
]));

// five petals around the middle, drawn flat
function flowerShape() {
  const EDGE = 40;
  const positions = [0, 0, 0], indices = [];
  for (let i = 0; i < EDGE; i++) {
    const angle = (i / EDGE) * Math.PI * 2;
    const out = 0.42 + 0.58 * Math.abs(Math.sin(angle * 2.5)) ** 0.6;
    positions.push(Math.cos(angle) * out, Math.sin(angle) * out, 0);
    indices.push(0, i + 1, ((i + 1) % EDGE) + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  geometry.setIndex(indices);
  return geometry;
}

function flowers(shirt) {
  const rng = mulberry32(4);
  const petals = flowerShape(), heart = new THREE.CircleGeometry(0.28, 10);
  const spots = [];
  for (let i = 0; i < FLOWERS; i++) {
    const angle = rng() * Math.PI * 2, y = 0.92 + rng() * 0.44;
    const spot = [Math.cos(angle) * 0.17, y, Math.sin(angle) * 0.2];
    const size = 0.03 + rng() * 0.017;
    if (spots.some(({ at, size: other }) => Math.hypot(...at.map((v, axis) => v - spot[axis])) < (size + other) * 1.15)) continue;
    spots.push({ at: spot, size, spin: rng() * 6, paint: FLOWER_COLORS[spots.length % FLOWER_COLORS.length] });
  }
  return spots.flatMap(({ at, paint, ...how }) => [
    patch(shirt, at, petals, { ...how, paint }),
    patch(shirt, at, heart, { ...how, lift: 0.0032, paint: '#e8892b' }),
  ]);
}

function collarAndButtons(shirt) {
  const collar = mirrored(roundStick([0.06, 1.435, 0.045], [0.115, 1.38, 0.055], 0.016, 0.01));
  const back = new THREE.TorusGeometry(0.076, 0.016, 8, 24, Math.PI * 1.25).rotateX(Math.PI / 2).rotateY(Math.PI * 0.625 + Math.PI).translate(0.008, 1.435, 0);
  const button = new THREE.CircleGeometry(1, 12);
  return [
    clay(collar, { step: 0.008, paint: paintShirt, coat: COAT.cloth }),
    painted(back, paintShirt, COAT.cloth),
    line(shirt, [1.38, 1.25, 1.1, 0.95, 0.88].map((y) => [0.2, y, 0.004]), 0.0022, '#a83a26', COAT.cloth),
    ...[1.31, 1.2, 1.09, 0.98].map((y) => patch(shirt, [0.22, y, 0.012], button, { size: 0.0095, lift: 0.004, paint: '#fff6e6', coat: COAT.wet })),
  ];
}

export function clothesParts() {
  const shirt = shirtShape();
  const hips = melted(0.04, [egg([0.0, 0.87, 0], [0.135, 0.11, 0.17]), mirrored(roundStick([0, 0.86, 0.09], [0, 0.78, 0.1], 0.095))]);
  return [
    clay(shirt, { step: 0.016, paint: paintShirt, coat: COAT.cloth }),
    clay(hips, { step: 0.024, paint: SHORTS, coat: COAT.cloth }),
    ...flowers(shirt),
    ...collarAndButtons(shirt),
  ];
}
