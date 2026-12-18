// More animals: a frog, a flamingo, a snail, and two secret ones (a unicorn and a firefly).
// Same rules as models.js: they look towards +x.
import * as THREE from 'three';
import { ball, cone, eyes, joint, part, tube } from './shapes.js';

export function frog() {
  const g = new THREE.Group();
  const green = '#4caf3a';
  ball(g, green, [0, 0.14, 0], [0.2, 0.13, 0.15]);
  ball(g, '#cfe8a0', [0.05, 0.09, 0], [0.15, 0.09, 0.12]);
  for (const s of [-1, 1]) {
    ball(g, green, [0.15, 0.27, 0.07 * s], [0.06, 0.06, 0.06]);
    ball(g, '#111111', [0.2, 0.28, 0.07 * s], [0.03, 0.03, 0.03]);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const j = joint(g, -0.1, 0.1, 0.13 * s);
    ball(j, green, [-0.04, -0.03, 0.04 * s], [0.12, 0.05, 0.05]);
    legs.push(j);
  }
  return { body: g, legs };
}

export function flamingo() {
  const g = new THREE.Group();
  const pink = '#ff8fb3';
  ball(g, pink, [0, 0.75, 0], [0.34, 0.2, 0.2]);
  part(g, tube, pink, [0.28, 1.0, 0], [0.04, 0.55, 0.04], [0, 0, -0.35]);
  ball(g, pink, [0.38, 1.28, 0], [0.09, 0.08, 0.08]);
  part(g, cone, '#222222', [0.5, 1.26, 0], [0.04, 0.14, 0.04], [0, 0, -Math.PI / 2 - 0.4]);
  eyes(g, 0.42, 1.31, 0.05, 0.02);
  part(g, cone, '#ff6f9c', [-0.34, 0.8, 0], [0.1, 0.3, 0.06], [0, 0, 1.5]);
  const legs = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.62, 0.07 * s);
    part(j, tube, '#ff6f9c', [0, -0.31, 0], [0.018, 0.62, 0.018]);
    return j;
  });
  return { body: g, legs };
}

export function snail() {
  const g = new THREE.Group();
  ball(g, '#d8c7a8', [0, 0.05, 0], [0.22, 0.05, 0.07]);
  ball(g, '#d8c7a8', [0.17, 0.12, 0], [0.05, 0.08, 0.06]);
  for (const s of [-1, 1]) {
    part(g, tube, '#d8c7a8', [0.2, 0.2, 0.03 * s], [0.008, 0.1, 0.008]);
    ball(g, '#111111', [0.2, 0.26, 0.03 * s], [0.014, 0.014, 0.014]);
  }
  const shell = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.06, 8, 16), new THREE.MeshStandardMaterial({ color: '#d0702a', roughness: 0.7 }));
  shell.position.set(-0.04, 0.2, 0);
  shell.castShadow = true;
  g.add(shell);
  ball(g, '#e48a3c', [-0.04, 0.2, 0], [0.07, 0.07, 0.07]);
  return { body: g, legs: [] };
}

const MANE = ['#ff5a5a', '#ffb23e', '#ffe23e', '#5ad65a', '#4aa8ff', '#b05aff'];

export function unicorn() {
  const g = new THREE.Group();
  const white = '#fbf8ff';
  ball(g, white, [0, 0.75, 0], [0.5, 0.28, 0.24]);
  part(g, tube, white, [0.45, 1.05, 0], [0.11, 0.5, 0.11], [0, 0, -0.6]);
  ball(g, white, [0.72, 1.25, 0], [0.2, 0.15, 0.13]);
  part(g, cone, '#ffd23e', [0.78, 1.55, 0], [0.04, 0.3, 0.04], [0, 0, -0.5]);
  eyes(g, 0.8, 1.3, 0.1, 0.03);
  MANE.forEach((color, i) => ball(g, color, [0.4 - i * 0.08, 1.2 - i * 0.07, 0], [0.07, 0.1, 0.05]));
  MANE.forEach((color, i) => ball(g, color, [-0.55 - i * 0.03, 0.8 - i * 0.07, 0], [0.07, 0.08, 0.05]));
  const legs = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const j = joint(g, 0.32 * sx, 0.55, 0.15 * sz);
    part(j, tube, white, [0, -0.28, 0], [0.06, 0.56, 0.06]);
    legs.push(j);
  }
  return { body: g, legs };
}

// glows by itself, so it needs its own bright material
export function firefly() {
  const g = new THREE.Group();
  const glow = new THREE.MeshBasicMaterial({ color: '#f4ff7a', toneMapped: false });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), glow);
  lamp.position.set(-0.08, 0, 0);
  g.add(lamp);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#e8ff5a', transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false }));
  halo.position.copy(lamp.position);
  g.add(halo);
  ball(g, '#3a2a1a', [0.04, 0, 0], [0.1, 0.05, 0.05]);
  eyes(g, 0.1, 0.03, 0.03, 0.015);
  const wings = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.04, 0.03 * s);
    ball(j, '#dfe9ff', [0, 0.02, 0.07 * s], [0.07, 0.01, 0.07]);
    return j;
  });
  return { body: g, wings };
}
