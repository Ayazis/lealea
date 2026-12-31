// A little lean-to hut: a ridge pole from a tree to a forked post, with two roofs of sticks and palm leaves.
// The hut looks along +x (away from the tree); the tree is at x = 0.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { leafMaterials } from '../nature/leaf-material.js';
import { SHEET } from '../nature/leaf-textures.js';
import { ShapeCollector } from '../nature/shape-collector.js';
import { mulberry32 } from '../noise.js';
import { frond } from '../tree-models.js';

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

// palm leaves on top of each other, hanging down from the ridge to the ground
function thatch(sign) {
  const rng = mulberry32(sign + 5);
  const shape = new ShapeCollector();
  const dry = new THREE.Color('#b9a35c'), green = new THREE.Color('#7da24a');
  const down = new THREE.Vector3(0, -RIDGE_HEIGHT, sign * HALF_WIDTH).normalize();
  const outward = new THREE.Vector3(0, HALF_WIDTH, sign * RIDGE_HEIGHT).normalize();
  const place = new THREE.Matrix4().makeBasis(down, outward, down.clone().cross(outward));
  const LEAVES = 22;
  for (let i = 0; i < LEAVES; i++) {
    const lower = i % 2; // every second leaf starts halfway down
    const leaf = frond({ length: lower ? 1.9 : 2.5, width: 0.42 + rng() * 0.12, rise: 0.05, droop: 0.05, parts: 4 });
    leaf.rotateY((rng() - 0.5) * 0.3).applyMatrix4(place);
    const start = down.clone().multiplyScalar(lower ? 1.25 : -0.08).addScaledVector(outward, 0.1 + rng() * 0.06);
    leaf.translate(0.05 + (i / (LEAVES - 1)) * LENGTH, RIDGE_HEIGHT + start.y, start.z);
    shape.add(leaf, { sheet: SHEET.frond, color: dry.clone().lerp(green, rng() ** 1.5) });
  }
  const mesh = new THREE.Mesh(shape.build(), leafMaterials().material);
  mesh.customDepthMaterial = leafMaterials().shadow;
  mesh.castShadow = mesh.receiveShadow = true;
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
  side.add(layer, thatch(sign));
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
  const leaves = matte('#6b6a35', { side: THREE.DoubleSide });
  hut.add(pole(new THREE.Vector3(0.1, RIDGE_HEIGHT, 0), new THREE.Vector3(LENGTH, RIDGE_HEIGHT, 0), 0.05, wood));
  hut.add(pole(new THREE.Vector3(LENGTH, 0, 0), new THREE.Vector3(LENGTH, RIDGE_HEIGHT + 0.1, 0), 0.05, wood));
  hut.add(roofSide(1, wood, leaves), roofSide(-1, wood, leaves));
  const bed = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(1.4, 0.12, 1.1), matte('#7fb85a'));
  bed.position.set(1.8, 0.07, 0);
  bed.receiveShadow = true;
  hut.add(bed);
  return hut;
}
