// What grows on the bottom of the sea: seaweed, coral, sponges, anemones, stars
// and shells. They are painted in light tints; every copy gets its own colour.
import * as THREE from 'three';
import { shades } from '../animals/paint.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { COAT, clay, painted } from '../shaping/clay.js';
import { bendy, bumpy, egg, melted } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';
import { shellGeometry } from './ruins.js';

const [WHITE, SHADE] = shades('#ffffff', '#7b8385');
// darker near the ground, light at the tips
const lighterUp = (height) => (x, y, z, color) => color.lerpColors(SHADE, WHITE, smoothstep(-0.1 * height, height, y));
const UP = new THREE.Vector3(0, 1, 0);

// a leaf that stands up from (x, z), leans towards `turn` and gets narrow at the end
function blade({ x, z, turn, tall, width, lean, pieces, colors, ruffle = 0 }) {
  const positions = [], normals = [], paints = [], indices = [];
  const dx = Math.cos(turn), dz = Math.sin(turn);
  const color = new THREE.Color();
  for (let i = 0; i <= pieces; i++) {
    const up = i / pieces;
    const wide = width * Math.sin(Math.PI * (0.2 + 0.78 * up)) ** 0.7;
    const out = lean * tall * up * up;
    color.lerpColors(colors[0], colors[1], up);
    for (const side of [-1, 1]) {
      const curl = ruffle * width * Math.sin(up * 19 + side * 1.3);
      positions.push(x + dx * (out + curl) - dz * wide * side, tall * up * (1 - lean * up * 0.25), z + dz * (out + curl) + dx * wide * side);
      normals.push(dx * -0.35, 0.93, dz * -0.35); // lit like the ground around it
      paints.push(color.r, color.g, color.b);
    }
    if (i < pieces) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(paints, 3));
  geometry.setIndex(indices);
  return geometry;
}

const GRASS = shades('#2f5a3a', '#d8f2a0');

// a tuft of long thin leaves: a meadow of them covers the bottom
export function seagrassGeometry() {
  const rng = mulberry32(5);
  return mergeShapes(Array.from({ length: 9 }, (_, i) => {
    const turn = i * 2.39996, out = 0.17 * Math.sqrt(i / 9);
    return blade({ x: Math.cos(turn) * out, z: Math.sin(turn) * out, turn: turn + rng(), tall: 0.4 + rng() * 0.42, width: 0.014 + rng() * 0.007, lean: 0.1 + rng() * 0.3, pieces: 4, colors: GRASS });
  }));
}

// a low bush of curly fronds
export function algaeGeometry() {
  const rng = mulberry32(21);
  return mergeShapes(Array.from({ length: 26 }, (_, i) => blade({
    x: 0, z: 0, turn: i * 2.39996, tall: 0.2 + rng() * 0.34, width: 0.017 + rng() * 0.012, lean: 0.2 + rng() * 0.75, pieces: 6, colors: [SHADE, WHITE], ruffle: 1.3,
  })));
}

export const KELP_HEIGHT = 6;
// a long stalk with leaves on all sides and little floats that hold it up
export function kelpGeometry() {
  const rng = mulberry32(14);
  const LEAVES = 34;
  const [root, tip, float] = shades('#4f5a22', '#f2e08a', '#e0c060');
  const stalk = blade({ x: 0, z: 0, turn: 0, tall: KELP_HEIGHT, width: 0.03, lean: 0.02, pieces: 14, colors: [root, tip] });
  const parts = [stalk, stalk.clone().rotateY(Math.PI / 2)];
  for (let i = 0; i < LEAVES; i++) {
    const up = 0.08 + (i / LEAVES) * 0.92, turn = i * 2.39996;
    const colors = [root.clone().lerp(tip, up * 0.6), root.clone().lerp(tip, 0.35 + up * 0.65)];
    parts.push(blade({ x: 0, z: 0, turn, tall: 0.5 + rng() * 0.45, width: 0.055 + rng() * 0.025, lean: 0.75 + rng() * 0.5, pieces: 5, colors, ruffle: 0.35 }).translate(0, up * KELP_HEIGHT, 0));
    if (i % 2) continue;
    const bulb = new THREE.SphereGeometry(0.035, 6, 5).translate(Math.cos(turn) * 0.05, up * KELP_HEIGHT, Math.sin(turn) * 0.05);
    parts.push(onlyBasics(painted(bulb, float.getStyle())));
  }
  return mergeShapes(parts);
}

// soft plants have no coat (see swayingMaterial)
function onlyBasics(geometry) {
  geometry.deleteAttribute('coat');
  return geometry;
}

const stick = (from, to, ra, rb, sides) => {
  const way = to.clone().sub(from), length = way.length();
  return new THREE.CylinderGeometry(rb, ra, length, sides, 1, true).translate(0, length / 2, 0)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize())).translate(from.x, from.y, from.z);
};

// a little tree of coral: every branch splits in three, and has a pale tip
export function coralGeometry() {
  const rng = mulberry32(12);
  const branches = [];
  function grow(from, way, length, radius, splits) {
    const to = from.clone().addScaledVector(way, length);
    branches.push(stick(from, to, radius, radius * 0.74, 5));
    if (!splits) { branches.push(new THREE.SphereGeometry(radius * 0.86, 5, 4).translate(to.x, to.y, to.z)); return; }
    for (let i = 0; i < 3; i++) {
      const around = i * 2.1 + rng() * 1.2;
      const next = way.clone().add(new THREE.Vector3(Math.cos(around) * 0.75, 0.25, Math.sin(around) * 0.75)).normalize();
      grow(to, next, length * (0.65 + rng() * 0.2), radius * 0.7, splits - 1);
    }
  }
  grow(new THREE.Vector3(0, -0.05, 0), UP, 0.3, 0.09, 3);
  return mergeShapes(branches.map((branch) => painted(branch, lighterUp(0.85), COAT.cloth)));
}

// a fan of thin branches, a little hollow like a hand
export function fanGeometry() {
  const rng = mulberry32(3);
  const branches = [];
  function grow(from, lean, length, radius, splits) {
    const to = from.clone().add(new THREE.Vector3(Math.sin(lean) * length, Math.cos(lean) * length, (rng() - 0.5) * 0.04));
    branches.push(stick(from, to, radius, radius * 0.8, 4));
    if (!splits) return;
    for (const side of [-1, 1]) grow(to, lean + side * (0.2 + rng() * 0.32), length * (0.78 + rng() * 0.14), radius * 0.76, splits - 1);
  }
  for (const lean of [-0.75, 0, 0.75]) grow(new THREE.Vector3(0, -0.03, 0), lean, 0.3, 0.027, 4);
  const fan = mergeShapes(branches.map((branch) => painted(branch, lighterUp(1), COAT.cloth)));
  const { position } = fan.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, position.getZ(i) + position.getX(i) ** 2 * 0.45 + Math.sin(position.getY(i) * 3) * 0.08);
  return fan;
}

// a wide plate on a short foot
export function tableGeometry() {
  const plate = new THREE.LatheGeometry([[0.1, -0.05], [0.09, 0.2], [0.25, 0.36], [0.62, 0.45], [0.8, 0.5], [0.79, 0.53], [0.6, 0.5], [0.25, 0.44], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
  const { position } = plate.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), away = Math.hypot(x, z), turn = Math.atan2(z, x);
    const wavy = 1 + away * (0.16 * Math.sin(turn * 3 + 1) + 0.05 * Math.sin(turn * 8));
    position.setXYZ(i, x * wavy, position.getY(i) + away * 0.07 * Math.sin(turn * 5), z * wavy);
  }
  plate.computeVertexNormals();
  return painted(plate, (x, y, z, color) => color.lerpColors(SHADE, WHITE, smoothstep(0.1, 0.8, Math.hypot(x, z)) * 0.8 + simplex2(x * 16, z * 16) * 0.2), COAT.cloth);
}

// a light on a stalk, for in the deep: only the ball glows (see seabed-carpet.js)
export function glowPlantGeometry() {
  const rng = mulberry32(2);
  return mergeShapes(Array.from({ length: 5 }, (_, i) => {
    const turn = i * 2.4, tall = 0.25 + rng() * 0.45, x = Math.cos(turn) * 0.11, z = Math.sin(turn) * 0.11;
    const foot = new THREE.Vector3(x * 0.4, 0, z * 0.4), top = new THREE.Vector3(x * 1.5, tall, z * 1.5);
    return [painted(stick(foot, top, 0.012, 0.007, 4), '#1c3a40'), painted(new THREE.SphereGeometry(0.036, 8, 6).translate(top.x, top.y, top.z), '#ffffff')];
  }).flat().map(onlyBasics));
}

// a round coral with winding grooves
export function brainGeometry() {
  const ball = new THREE.SphereGeometry(0.5, 32, 15, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const groove = (x, y, z) => 1 - smoothstep(0, 0.35, Math.abs(simplex2(x * 5.5 + y * 2, z * 5.5 - y * 2)));
  const { position } = ball.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const out = 1 - groove(x, y, z) * 0.07;
    position.setXYZ(i, x * out, y * out * 0.7, z * out);
  }
  ball.computeVertexNormals();
  return painted(ball, (x, y, z, color) => color.lerpColors(WHITE, SHADE, groove(x, y / 0.7, z) * 0.8), COAT.cloth);
}

// a group of hollow tubes
export function spongeGeometry() {
  const rng = mulberry32(9);
  return mergeShapes(Array.from({ length: 6 }, (_, i) => {
    const tall = 0.4 + rng() * 0.65, radius = 0.075 + rng() * 0.045, turn = i * 1.2;
    const outline = [[0.75, -0.05], [0.85, 0.4], [1, 0.8], [1.12, 0.97], [1.0, 1], [0.78, 0.95], [0.6, 0.55]].map(([wide, up]) => new THREE.Vector2(wide * radius, up * tall));
    const tube = new THREE.LatheGeometry(outline, 9);
    return painted(tube, (x, y, z, color) => color.lerpColors(SHADE, WHITE, smoothstep(0, 0.9 * tall, y) * (Math.hypot(x, z) < radius * 0.8 && y > tall * 0.5 ? 0.25 : 1)), COAT.cloth)
      .rotateZ(-Math.cos(turn) * 0.24).rotateX(Math.sin(turn) * 0.24).translate(Math.cos(turn) * 0.16, 0, Math.sin(turn) * 0.16);
  }));
}

// soft arms that wave
export function anemoneGeometry() {
  const arms = Array.from({ length: 34 }, (_, i) => {
    const turn = i * 2.39996, out = Math.sqrt((i + 0.5) / 34);
    const foot = new THREE.Vector3(Math.cos(turn) * out * 0.2, 0.1, Math.sin(turn) * out * 0.2);
    const tip = foot.clone().add(new THREE.Vector3(Math.cos(turn) * out * 0.28, 0.38 - out * 0.14, Math.sin(turn) * out * 0.28));
    return [stick(foot, tip, 0.026, 0.019, 4), new THREE.SphereGeometry(0.03, 5, 3).translate(tip.x, tip.y, tip.z)];
  }).flat();
  const base = new THREE.CylinderGeometry(0.24, 0.19, 0.16, 16).translate(0, 0.05, 0);
  return mergeShapes([base, ...arms].map((part) => onlyBasics(painted(part, lighterUp(0.45)))));
}

export function starfishGeometry() {
  const arms = Array.from({ length: 5 }, (_, i) => {
    const turn = (i / 5) * Math.PI * 2, at = (away, y) => [Math.cos(turn) * away, y, Math.sin(turn) * away];
    return bendy([at(0, 0.035), at(0.17, 0.035), at(0.32, 0.02)], [0.075, 0.056, 0.026], 2);
  });
  return clay(melted(0.05, arms), { step: 0.034, coat: COAT.cloth, paint: (x, y, z, color) => color.lerpColors(SHADE, WHITE, 0.55 + 0.45 * smoothstep(0.3, -0.2, simplex2(x * 24, z * 24))) });
}

export const scallopGeometry = () => shellGeometry({
  rings: 5, spokes: 30, height: 0.34, folds: 7, paint: (x, y, z, color) => color.lerpColors(SHADE, WHITE, 0.65 + 0.35 * Math.sin(Math.hypot(x / 1.5, z / 1.25) * 22)),
}).scale(0.26, 0.26, 0.26).translate(-0.18, 0, 0);

export function urchinGeometry() {
  const spikes = Array.from({ length: 70 }, (_, i) => {
    const y = 1 - ((i + 0.5) / 70) * 1.35, around = i * 2.39996, wide = Math.sqrt(Math.max(0, 1 - y * y));
    const way = new THREE.Vector3(Math.cos(around) * wide, y, Math.sin(around) * wide);
    return stick(way.clone().multiplyScalar(0.1), way.clone().multiplyScalar(0.27 + (i % 3) * 0.03), 0.013, 0.002, 4);
  });
  return mergeShapes([new THREE.SphereGeometry(0.12, 12, 9), ...spikes].map((part) => painted(part, (x, y, z, color) => color.lerpColors(SHADE, WHITE, smoothstep(0.1, 0.3, Math.hypot(x, y, z))), COAT.wet).translate(0, 0.08, 0)));
}

export function rockGeometry() {
  const [algae] = shades('#7fae6a');
  const lumps = (x, y, z) => simplex2(x * 1.9 + y, z * 1.9 - y) * 0.75 + simplex2(x * 5 + y * 3, z * 5) * 0.25;
  return clay(bumpy(0.14, lumps, egg([0, 0.18, 0], [0.6, 0.44, 0.52])), {
    step: 0.075, coat: COAT.stone,
    paint: (x, y, z, color, normal) => color.lerpColors(SHADE, WHITE, 0.55 + 0.45 * simplex2(x * 6, z * 6 + y * 9)).lerp(algae, smoothstep(0.4, 0.9, normal.y + simplex2(x * 3, z * 3) * 0.3) * 0.75),
  });
}
