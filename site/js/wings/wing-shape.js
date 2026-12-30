// Builds a right wing out of single feathers: x points to the tip of the wing,
// y up and z back. It has two parts, so it can fold at the wrist: the arm and the hand.
import * as THREE from 'three';
import { lerp } from '../noise.js';

export const WRIST = new THREE.Vector3(0.4, 0, -0.1);
const HAND_END = new THREE.Vector3(0.24, 0, 0.05); // seen from the wrist
const SHOULDER = new THREE.Vector3();

// How finely a wing is made. `rows` and `across` are the points along and across
// a feather; with a `density` below 1 there are fewer feathers, but broader ones.
export const DETAIL = {
  fine: { rows: 14, across: [-1, -0.5, 0, 0.5, 1], density: 1 },
  simple: { rows: 5, across: [-1, 0, 1], density: 0.55 }, // there are many birds
};

// how wide a feather is, from its root (0) to its tip (1)
const widthAt = (t) => Math.min(1, 0.35 + t * 2.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.62) / 0.38) ** 2.4));

export class FeatherCollector {
  constructor(detail) {
    this.detail = detail;
    this.values = { position: [], normal: [], color: [], uv: [], flex: [] };
    this.indices = [];
  }

  // `turn`: 0 = straight back, a quarter circle = straight out to the side
  add({ root, turn, length, width, height, droop, colors, flex }) {
    const { position, normal, color, uv } = this.values;
    const { rows, across } = this.detail;
    const first = position.length / 3;
    const along = { x: Math.sin(turn), z: Math.cos(turn) };
    const aside = { x: along.z, z: -along.x };
    const paint = new THREE.Color();
    for (let row = 0; row <= rows; row++) for (const side of across) {
      const t = 1 - (1 - row / rows) ** 1.7; // more points near the tip, so it is nicely round
      const out = side * width * 0.5 * widthAt(t);
      const curve = t * t * length * 0.06; // the tips sweep back a little
      position.push(
        root.x + along.x * t * length + aside.x * (out - curve),
        // round like a roof, and one side tucked under its neighbour
        root.y + height + (0.3 * t - t * t) * droop * length - side * side * width * 0.09 + side * width * 0.1,
        root.z + along.z * t * length + aside.z * (out - curve),
      );
      const lean = side * 0.45 - 0.15;
      const up = 1 / Math.hypot(lean, 1);
      normal.push(aside.x * lean * up, up, aside.z * lean * up);
      paint.lerpColors(colors[0], colors[1], THREE.MathUtils.smoothstep(t, 0.35, 1)).multiplyScalar(lerp(0.78, 1, Math.min(1, t * 2.5)));
      color.push(paint.r, paint.g, paint.b);
      uv.push(t, side * 0.5 + 0.5);
      this.values.flex.push(flex * t * t);
      if (row === rows || side === 1) continue;
      const a = first + row * across.length + across.indexOf(side), b = a + across.length;
      this.indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    const SIZES = { position: 3, normal: 3, color: 3, uv: 2, flex: 1 };
    for (const [name, size] of Object.entries(SIZES)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(this.values[name], size));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

// one row of feathers along the bone from `from` to `to`; [first, last] everywhere
function addRow(collector, { from, to, offset, count, turn, length, width, height, droop = 0.16, colors, flex = 0 }) {
  const { density } = collector.detail;
  const feathers = Math.round(count * density);
  for (let i = 0; i < feathers; i++) {
    const share = i / (feathers - 1);
    collector.add({
      root: from.clone().lerp(to, share).add(offset),
      turn: lerp(turn[0], turn[1], share), length: lerp(length[0], length[1], share), width: lerp(width[0], width[1], share) / density,
      height: height + i * 0.0012, droop, colors, flex: lerp(flex * 0.5, flex, share),
    });
  }
}

const NOWHERE = new THREE.Vector3();

// The long feathers lie at the bottom, with shorter and shorter rows on top.
// `look`: { long, middle, short }, each [colour at the root, colour at the tip]
export function addArm(collector, look) {
  const bone = { from: SHOULDER, to: WRIST, offset: NOWHERE };
  addRow(collector, { ...bone, count: 11, turn: [-0.1, 0.55], length: [0.14, 0.34], width: [0.066, 0.08], height: 0, colors: look.long, flex: 0.5 });
  addRow(collector, { ...bone, count: 12, turn: [0, 0.65], length: [0.11, 0.2], width: [0.062, 0.064], height: 0.012, colors: look.middle });
  addRow(collector, { ...bone, count: 14, turn: [0.1, 0.8], length: [0.09, 0.11], width: [0.05, 0.05], height: 0.022, colors: look.short });
  addRow(collector, { ...bone, offset: new THREE.Vector3(0, 0, -0.02), count: 16, turn: [0.3, 0.95], length: [0.055, 0.06], width: [0.042, 0.042], height: 0.028, droop: 0.5, colors: look.short });
}

export function addHand(collector, look, offset = NOWHERE) {
  const bone = { from: SHOULDER, to: HAND_END, offset };
  addRow(collector, { ...bone, count: 10, turn: [0.6, 1.5], length: [0.36, 0.42], width: [0.08, 0.062], height: 0, colors: look.long, flex: 1 });
  addRow(collector, { ...bone, count: 10, turn: [0.7, 1.5], length: [0.21, 0.2], width: [0.064, 0.05], height: 0.012, colors: look.middle, flex: 0.2 });
  addRow(collector, { ...bone, count: 10, turn: [0.85, 1.5], length: [0.11, 0.1], width: [0.05, 0.042], height: 0.022, colors: look.short });
  addRow(collector, { ...bone, offset: new THREE.Vector3(0, 0, -0.015).add(offset), count: 9, turn: [1, 1.5], length: [0.06, 0.06], width: [0.042, 0.036], height: 0.027, droop: 0.4, colors: look.short });
}
