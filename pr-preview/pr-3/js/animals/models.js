// What the animals look like. Each function returns the `body` to put in the
// scene, plus the parts that move: `legs`, `wings` or `tail`.
import * as THREE from 'three';
import { ball, cone, eyes, joint, mat, part, tube } from './shapes.js';

export function bird(color, wing, beak, span) {
  const g = new THREE.Group();
  ball(g, color, [0, 0, 0], [0.32, 0.18, 0.18]);
  ball(g, color, [0.28, 0.13, 0], [0.14, 0.14, 0.14]);
  part(g, cone, beak, [0.45, 0.11, 0], [0.06, 0.16, 0.06], [0, 0, -Math.PI / 2]);
  eyes(g, 0.34, 0.17, 0.09, 0.035);
  part(g, cone, wing, [-0.42, 0.02, 0], [0.1, 0.34, 0.04], [0, 0, Math.PI / 2]);
  const wings = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.05, 0.12 * s);
    ball(j, wing, [-0.03, 0, span * 0.5 * s], [0.17, 0.025, span * 0.55]);
    return j;
  });
  return { body: g, wings };
}

export function butterfly(color) {
  const g = new THREE.Group();
  ball(g, '#2a1a10', [0, 0, 0], [0.1, 0.025, 0.025]);
  const wings = [-1, 1].map((s) => {
    const j = joint(g, 0, 0, 0);
    ball(j, color, [0.04, 0, 0.11 * s], [0.09, 0.008, 0.11]);
    ball(j, color, [-0.07, 0, 0.08 * s], [0.06, 0.008, 0.08]);
    return j;
  });
  return { body: g, wings };
}

function fourLegs(g, color, x, y, z, len, r) {
  const legs = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const j = joint(g, x * sx, y, z * sz);
    part(j, tube, color, [0, -len / 2, 0], [r, len, r]);
    legs.push(j);
  }
  return legs;
}

export function monkey() {
  const g = new THREE.Group();
  const fur = '#8a5a32', skin = '#e8c39a';
  ball(g, fur, [0, 0.55, 0], [0.32, 0.26, 0.22]);
  ball(g, fur, [0.3, 0.9, 0], [0.22, 0.22, 0.22]);
  ball(g, skin, [0.45, 0.86, 0], [0.1, 0.15, 0.15]);
  eyes(g, 0.52, 0.93, 0.065, 0.035);
  for (const s of [-1, 1]) ball(g, skin, [0.26, 0.95, 0.23 * s], [0.05, 0.09, 0.08]);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, 4.2), mat(fur));
  tail.position.set(-0.48, 0.72, 0);
  g.add(tail);
  return { body: g, legs: fourLegs(g, fur, 0.18, 0.45, 0.15, 0.45, 0.065) };
}

export function pig() {
  const g = new THREE.Group();
  const pink = '#f0a0a8';
  ball(g, pink, [0, 0.45, 0], [0.45, 0.3, 0.29]);
  ball(g, pink, [0.45, 0.6, 0], [0.22, 0.21, 0.21]);
  part(g, tube, '#d9707f', [0.68, 0.57, 0], [0.09, 0.1, 0.09], [0, 0, Math.PI / 2]);
  eyes(g, 0.6, 0.69, 0.1, 0.035);
  for (const s of [-1, 1]) part(g, cone, pink, [0.42, 0.83, 0.13 * s], [0.07, 0.14, 0.05]);
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14, 5.2), mat(pink));
  curl.position.set(-0.5, 0.55, 0);
  g.add(curl);
  return { body: g, legs: fourLegs(g, pink, 0.24, 0.3, 0.17, 0.3, 0.07) };
}

export function crab() {
  const g = new THREE.Group();
  const red = '#d9482b';
  ball(g, red, [0, 0.2, 0], [0.18, 0.12, 0.28]);
  eyes(g, 0.14, 0.36, 0.09, 0.05);
  for (const s of [-1, 1]) ball(g, red, [0.24, 0.22, 0.32 * s], [0.13, 0.09, 0.09]);
  const legs = [];
  for (const s of [-1, 1]) for (const x of [-0.12, 0, 0.1]) {
    const j = joint(g, x, 0.18, 0.22 * s);
    part(j, tube, red, [0, -0.06, 0.11 * s], [0.025, 0.26, 0.025], [-1.0 * s, 0, 0]);
    legs.push(j);
  }
  // surprise: this crab wears a sun hat
  part(g, tube, '#f2d060', [0, 0.33, 0], [0.19, 0.02, 0.19]);
  part(g, tube, '#f2d060', [0, 0.39, 0], [0.1, 0.11, 0.1]);
  part(g, tube, '#3070d0', [0, 0.36, 0], [0.105, 0.035, 0.105]);
  return { body: g, legs };
}

export function turtle() {
  const g = new THREE.Group();
  const green = '#7fae55';
  ball(g, '#4d6b2c', [0, 0.22, 0], [0.45, 0.22, 0.36]);
  ball(g, green, [0.52, 0.24, 0], [0.16, 0.13, 0.13]);
  eyes(g, 0.62, 0.29, 0.07, 0.033);
  const legs = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const j = joint(g, 0.27 * sx, 0.14, 0.28 * sz);
    ball(j, green, [0.04, -0.04, 0.12 * sz], [0.11, 0.05, 0.17]);
    legs.push(j);
  }
  return { body: g, legs };
}

export function dolphin() {
  const g = new THREE.Group();
  const blue = '#6d8fae';
  ball(g, blue, [0, 0, 0], [0.9, 0.3, 0.27]);
  ball(g, '#dfe8ee', [0.1, -0.09, 0], [0.72, 0.22, 0.23]);
  part(g, cone, blue, [0.98, -0.03, 0], [0.1, 0.38, 0.1], [0, 0, -Math.PI / 2]);
  eyes(g, 0.62, 0.08, 0.2, 0.045);
  part(g, cone, blue, [-0.1, 0.38, 0], [0.16, 0.36, 0.04], [0, 0, 0.5]);
  part(g, cone, blue, [-0.95, 0, 0], [0.11, 0.45, 0.09], [0, 0, Math.PI / 2]);
  ball(g, blue, [-1.2, 0, 0], [0.13, 0.04, 0.38]);
  return { body: g };
}

export function chicken() {
  const g = new THREE.Group();
  const white = '#f6f1e6';
  ball(g, white, [0, 0.34, 0], [0.24, 0.19, 0.16]);
  ball(g, white, [0.2, 0.55, 0], [0.11, 0.12, 0.1]);
  ball(g, '#d8262b', [0.2, 0.68, 0], [0.08, 0.06, 0.025]);
  part(g, cone, '#f2a01e', [0.34, 0.54, 0], [0.04, 0.11, 0.04], [0, 0, -Math.PI / 2]);
  eyes(g, 0.26, 0.58, 0.07, 0.025);
  part(g, cone, white, [-0.25, 0.46, 0], [0.1, 0.22, 0.07], [0, 0, 0.9]);
  const legs = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.2, 0.07 * s);
    part(j, tube, '#f2a01e', [0, -0.1, 0], [0.018, 0.2, 0.018]);
    return j;
  });
  return { body: g, legs };
}

export function fish(color) {
  const g = new THREE.Group();
  ball(g, color, [0, 0, 0], [0.26, 0.13, 0.07]);
  eyes(g, 0.16, 0.03, 0.055, 0.025);
  const tail = joint(g, -0.23, 0, 0);
  part(tail, cone, color, [-0.1, 0, 0], [0.11, 0.2, 0.025], [0, 0, -Math.PI / 2]);
  return { body: g, tail };
}
