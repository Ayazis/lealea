// A little lean-to hut: a ridge pole from a tree to a forked post, with two roofs of sticks and palm leaves.
// The hut looks along +x (away from the tree); the tree is at x = 0.
import * as THREE from 'three';
import { matte } from '../materials.js';

const RIDGE_HEIGHT = 2.5; // high enough to walk in
const LENGTH = 3.6;
const HALF_WIDTH = 1.9;

function pole(from, to, radius, material) {
  const length = from.distanceTo(to);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.15, length, 6), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  mesh.castShadow = true;
  return mesh;
}

function roofSide(sign, wood, leaves) {
  const side = new THREE.Group();
  const slope = Math.atan2(RIDGE_HEIGHT, HALF_WIDTH);
  const width = Math.hypot(RIDGE_HEIGHT, HALF_WIDTH);
  const layer = new THREE.Mesh(new THREE.BoxGeometry(LENGTH, 0.07, width), leaves);
  layer.position.set(LENGTH / 2, RIDGE_HEIGHT / 2 + 0.04, sign * HALF_WIDTH / 2);
  layer.rotation.x = sign * slope; // the roof drops from the ridge to the ground at the side
  layer.castShadow = true;
  layer.receiveShadow = true;
  side.add(layer);
  // sticks leaning along the roof
  for (let i = 0; i < 6; i++) {
    const x = 0.2 + (i / 5) * (LENGTH - 0.4);
    side.add(pole(new THREE.Vector3(x, RIDGE_HEIGHT, 0), new THREE.Vector3(x, 0.02, sign * HALF_WIDTH), 0.03, wood));
  }
  return side;
}

export function createHutModel() {
  const hut = new THREE.Group();
  const wood = matte('#7a5230');
  const leaves = matte('#3f8a3a', { side: THREE.DoubleSide });
  hut.add(pole(new THREE.Vector3(0.1, RIDGE_HEIGHT, 0), new THREE.Vector3(LENGTH, RIDGE_HEIGHT, 0), 0.05, wood));
  hut.add(pole(new THREE.Vector3(LENGTH, 0, 0), new THREE.Vector3(LENGTH, RIDGE_HEIGHT + 0.1, 0), 0.05, wood));
  hut.add(roofSide(1, wood, leaves), roofSide(-1, wood, leaves));
  const bed = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(1.4, 0.12, 1.1), matte('#7fb85a'));
  bed.position.set(1.8, 0.07, 0);
  bed.receiveShadow = true;
  hut.add(bed);
  return hut;
}
