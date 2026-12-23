// Little building blocks for the animals (every model looks towards +x).
import * as THREE from 'three';
import { matte } from '../materials.js';

// animals share materials: one per colour
const materials = new Map();
export function mat(color) {
  if (!materials.has(color)) materials.set(color, matte(color));
  return materials.get(color);
}
const sphere = new THREE.SphereGeometry(1, 14, 10);
export const cone = new THREE.ConeGeometry(1, 1, 8);
export const tube = new THREE.CylinderGeometry(1, 1, 1, 7);

export function part(parent, geo, color, [x, y, z], [sx, sy, sz], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}
export const ball = (p, color, pos, size) => part(p, sphere, color, pos, size);

export function eyes(p, x, y, z, r) {
  for (const s of [-1, 1]) {
    ball(p, '#ffffff', [x, y, z * s], [r, r, r]);
    ball(p, '#111111', [x + r * 0.7, y, z * s], [r * 0.55, r * 0.55, r * 0.55]);
  }
}

// a pivot, so legs / wings / tails can swing
export function joint(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
