// What the rowing boat looks like. The bow points towards -z, the way you look.
// Three parts are missing while it is broken: planks, the mast and the sail.
import * as THREE from 'three';
import { matte } from '../materials.js';

const WOOD = '#8a5a30';
const DARK_WOOD = '#5a3b20';

function box(parent, color, size, position, turn = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), matte(color));
  mesh.position.set(...position);
  mesh.rotation.y = turn;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// heights are metres above the water line
function createHull() {
  const hull = new THREE.Group();
  box(hull, DARK_WOOD, [1.4, 0.3, 2.8], [0, 0.05, 0.2]); // bottom
  box(hull, WOOD, [0.12, 0.4, 2.8], [0.76, 0.38, 0.2]); // right side
  box(hull, WOOD, [1.6, 0.4, 0.12], [0, 0.38, 1.62]); // stern
  for (const side of [-1, 1]) box(hull, WOOD, [0.12, 0.4, 1.3], [side * 0.39, 0.38, -1.75], -side * 0.65); // bow
  box(hull, DARK_WOOD, [0.9, 0.06, 0.3], [0, 0.42, 0.9]); // seat
  return hull;
}

function createPlanks() {
  const planks = new THREE.Group();
  box(planks, '#b98a52', [0.12, 0.4, 2.8], [-0.76, 0.38, 0.2]); // left side
  return planks;
}

function createMast() {
  const mast = new THREE.Group();
  box(mast, DARK_WOOD, [0.09, 3, 0.09], [0, 1.6, -1.35]);
  box(mast, '#e8402c', [0.45, 0.22, 0.02], [0.25, 3, -1.35]); // flag
  return mast;
}

function createSail() {
  const shape = new THREE.Shape().moveTo(0, 0).lineTo(1, 0).lineTo(0, 1.1);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(shape), matte('#fff4dd', { side: THREE.DoubleSide }));
  sail.position.set(0.05, 1.8, -1.35);
  return sail;
}

export function createBoatModel() {
  const group = new THREE.Group();
  const parts = [createPlanks(), createMast(), createSail()];
  group.add(createHull(), ...parts);
  return { group, parts };
}
