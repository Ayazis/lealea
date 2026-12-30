// Little building blocks for the animals (every model looks towards +x).
import * as THREE from 'three';
import { matte } from '../materials.js';

// animals share materials: one per colour
const materials = new Map();
function mat(color) {
  if (!materials.has(color)) materials.set(color, matte(color));
  return materials.get(color);
}
const sphere = new THREE.SphereGeometry(1, 20, 14);
export const cone = new THREE.ConeGeometry(1, 1, 14);
export const tube = new THREE.CylinderGeometry(1, 1, 1, 12);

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

// a pivot, so legs / wings / tails can swing
export function joint(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
