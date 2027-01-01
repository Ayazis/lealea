// What the fruit plants look like: `plant` is made of leaves, `fruit` is one
// (bunch of) fruit, and `spots` are the places on the plant where fruit hangs.
import * as THREE from 'three';
import { shades } from '../animals/paint.js';
import { SHEET } from '../nature/leaf-textures.js';
import { ShapeCollector } from '../nature/shape-collector.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { clay } from '../shaping/clay.js';
import { bendy, bumpy, chain, egg, melted, roundStick } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';
import { frond, makeLeafy } from '../tree-models.js';

const TREE_SIZE = 0.68; // fruit trees are lower than the others, so you can reach

// a rosette of long leaves around (0, y, 0)
function rosette(shape, { count, y, length, width, rise, droop, dark, light }) {
  const [from, to] = shades(dark, light);
  for (let i = 0; i < count; i++) {
    const inner = i % 3 === 0;
    const leaf = frond({ length: length * (inner ? 0.75 : 1), width, rise: rise + (inner ? 0.35 : 0), droop, parts: 5 });
    leaf.rotateY(i * 2.39996).translate(0, y, 0);
    shape.add(leaf, {
      sheet: SHEET.frond, sway: (px, py, pz) => 0.05 * (px * px + pz * pz),
      color: (px, py, pz, out) => out.copy(from).lerp(to, Math.min(1, Math.hypot(px, pz) / length)),
    });
  }
}

function bananaPlant() {
  const shape = new ShapeCollector();
  shape.add(new THREE.CylinderGeometry(0.1, 0.17, 2.3, 9, 3, true).translate(0, 1.15, 0), { color: new THREE.Color('#9aa556'), bark: 1 });
  rosette(shape, { count: 10, y: 2.2, length: 2.1, width: 0.5, rise: 0.75, droop: 0.95, dark: '#4c8c35', light: '#a6cf5c' });
  return shape.build();
}

function bananaBunch() {
  const [yellow, green, brown] = shades('#ffd53a', '#b9c046', '#6b4a22');
  const bananas = Array.from({ length: 12 }, (_, i) => {
    const turn = i * 2.39996, y = -0.12 - Math.floor(i / 4) * 0.13;
    const at = (out, up) => [Math.cos(turn) * out, y + up, Math.sin(turn) * out];
    return bendy([at(0.03, 0), at(0.13, -0.02), at(0.17, 0.09), at(0.15, 0.17)], [0.018, 0.038, 0.036, 0.012], 3);
  });
  const stalk = roundStick([0, 0.12, 0], [0, -0.5, 0], 0.022);
  const paint = (x, y, z, color) => color.copy(yellow).lerp(green, smoothstep(0.08, 0.03, Math.hypot(x, z))).lerp(brown, smoothstep(0.03, 0.02, Math.hypot(x, z)));
  return clay(melted(0.008, [stalk, ...bananas]), { step: 0.021, paint, coat: 0.4 });
}

function pineapplePlant() {
  const shape = new ShapeCollector();
  rosette(shape, { count: 15, y: 0.02, length: 0.75, width: 0.1, rise: 0.95, droop: 0.55, dark: '#4d7a45', light: '#9dbb6c' });
  return shape.build();
}

function pineapple() {
  const [gold, deep, green] = shades('#f0a92e', '#a8611c', '#4f8a3a');
  const scales = (x, y, z) => Math.sin(Math.atan2(z, x) * 7 + y * 42) * Math.sin(Math.atan2(z, x) * 7 - y * 42);
  const body = bumpy(0.012, scales, egg([0, 0.17, 0], [0.125, 0.18, 0.125]));
  const leaves = Array.from({ length: 11 }, (_, i) => {
    const turn = i * 2.39996, out = 0.03 + 0.09 * (i / 11);
    return chain([[0, 0.33, 0], [Math.cos(turn) * out, 0.44, Math.sin(turn) * out], [Math.cos(turn) * out * 1.9, 0.54 - 0.05 * (i / 11), Math.sin(turn) * out * 1.9]], [0.022, 0.018, 0.004]);
  });
  return mergeShapes([
    clay(body, { step: 0.02, paint: (x, y, z, color) => color.copy(gold).lerp(deep, smoothstep(0.1, 0.7, scales(x, y, z))), coat: 0.6 }),
    clay(melted(0.01, leaves), { step: 0.016, paint: green.getStyle(), coat: 0.5 }),
  ]);
}

function strawberryPlant() {
  const shape = new ShapeCollector();
  const rng = mulberry32(12);
  const [dark, light] = shades('#3f7a2e', '#7fb24a');
  for (let i = 0; i < 9; i++) {
    const turn = i * 2.39996, out = 0.24 * Math.sqrt(i / 9);
    const leaf = new THREE.PlaneGeometry(0.4, 0.4).rotateX(-Math.PI / 2 + (rng() - 0.3) * 0.9).rotateY(turn);
    leaf.translate(Math.cos(turn) * out, 0.17 + rng() * 0.1, Math.sin(turn) * out);
    shape.add(leaf, { sheet: SHEET.clump, sway: 0.02, color: (x, y, z, color) => color.copy(dark).lerp(light, rng() * 0.8), outward: new THREE.Vector3(0, -0.3, 0) });
  }
  return shape.build();
}

function strawberry() {
  const [red, seed, green] = shades('#e3222e', '#ffd982', '#4f9a35');
  const seeds = (x, y, z) => Math.sin(Math.atan2(z, x) * 9 + Math.floor(y * 60) * 1.6) * Math.sin(y * 188);
  const berry = chain([[0, 0.015, 0], [0, -0.05, 0]], [0.047, 0.016], 0.02);
  const cap = melted(0.006, Array.from({ length: 6 }, (_, i) => roundStick([0, 0.058, 0], [Math.cos(i * 1.05) * 0.045, 0.05, Math.sin(i * 1.05) * 0.045], 0.011, 0.004)));
  return mergeShapes([
    clay(berry, { step: 0.009, paint: (x, y, z, color) => color.copy(red).lerp(seed, smoothstep(0.75, 0.95, seeds(x, y, z)) * 0.8), coat: 0.25 }),
    clay(cap, { step: 0.008, paint: green.getStyle(), coat: 0.5 }),
  ]);
}

const fruitTree = (seed) => {
  const tree = makeLeafy(mulberry32(seed));
  const { bunches } = tree.userData;
  tree.scale(TREE_SIZE, TREE_SIZE, TREE_SIZE);
  // on the outside of the leaves, low enough to reach
  const spots = bunches.slice(1).flatMap(({ middle, radius }) => {
    const away = Math.atan2(middle.z, middle.x);
    return [-0.75, 0, 0.75].map((turn, i) => new THREE.Vector3(
      middle.x + Math.cos(away + turn) * radius * 0.85, middle.y - radius * (0.42 + 0.12 * (i % 2)), middle.z + Math.sin(away + turn) * radius * 0.85,
    ).multiplyScalar(TREE_SIZE));
  });
  return { plant: tree, spots };
};

function roundFruit(size, light, blush, stretch = 1) {
  const [main, red, brown] = shades(light, blush, '#5a3d20');
  const ball = egg([0, -size, 0], [size, size * stretch, size]);
  return mergeShapes([
    clay(ball, { step: size / 4, paint: (x, y, z, color) => color.copy(main).lerp(red, smoothstep(-0.3, 0.6, simplex2(x / size * 0.8, y / size * 0.8 + 3))), coat: 0.25 }),
    clay(roundStick([0, -size * 0.1, 0], [0.01, size * 0.6, 0], size * 0.09), { step: size / 8, paint: brown.getStyle(), coat: 0.6 }),
  ]);
}

const spot = (x, y, z) => new THREE.Vector3(x, y, z);

// `reach`: metres from which you can pick; `trunk`: what you bump into (0 = nothing)
export const PLANTS = {
  banana: () => ({ plant: bananaPlant(), fruit: bananaBunch(), spots: [spot(0.32, 2.05, 0.1), spot(-0.25, 2.0, -0.25)], reach: 2.2, trunk: 0.2 }),
  pineapple: () => ({ plant: pineapplePlant(), fruit: pineapple(), spots: [spot(0, 0.24, 0)], reach: 1.9, trunk: 0 }),
  strawberry: () => ({ plant: strawberryPlant(), fruit: strawberry(), spots: [0, 1, 2, 3, 4, 5].map((i) => spot(Math.cos(i * 1.05) * 0.27, 0.13 + (i % 2) * 0.05, Math.sin(i * 1.05) * 0.27)), reach: 1.7, trunk: 0 }),
  mango: () => ({ ...fruitTree(71), fruit: roundFruit(0.105, '#f0a53a', '#d8483a', 1.25), reach: 3, trunk: 0.3 }),
  orange: () => ({ ...fruitTree(72), fruit: roundFruit(0.1, '#ff9a1e', '#ff8410'), reach: 3, trunk: 0.3 }),
  apple: () => ({ ...fruitTree(73), fruit: roundFruit(0.095, '#e8c23c', '#d32626', 0.92), reach: 3, trunk: 0.3 }),
};
