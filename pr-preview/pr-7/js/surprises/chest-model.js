// A pirate's treasure chest: planks, iron bands, a round lid and a heap of gold.
import * as THREE from 'three';
import { mulberry32, simplex2 } from '../noise.js';
import { COAT, clayMesh, painted } from '../shaping/clay.js';
import { mergeShapes } from '../shaping/merge.js';
import { matte } from '../materials.js';

const SIZE = { width: 1.2, height: 0.6, depth: 0.8 };
const LID = 0.3; // how high the round lid is
const PLANKS = 4;
const COINS = 90;

function paintWood(x, y, z, color) {
  color.set('#8a5830').multiplyScalar(0.8 + 0.3 * simplex2(x * 5, y * 40 + z * 40) * 0.5 + 0.12 * Math.sin(Math.floor(y * 6.6) * 5));
}
const iron = (geometry) => painted(geometry, '#4a4640', 0.4);
const brass = (geometry) => painted(geometry, '#e0aa3a', 0.12);

function boxParts() {
  const { width, height, depth } = SIZE;
  const plank = height / PLANKS;
  const boards = Array.from({ length: PLANKS }, (_, i) => new THREE.BoxGeometry(width - (i % 2) * 0.012, plank - 0.012, depth - (i % 2) * 0.012).translate(0, plank * (i + 0.5), 0));
  const bands = [-0.48, 0, 0.48].map((x) => new THREE.BoxGeometry(0.085, height + 0.01, depth + 0.035).translate(x, height / 2, 0));
  const edges = [0.03, height - 0.03].map((y) => new THREE.BoxGeometry(width + 0.03, 0.06, depth + 0.03).translate(0, y, 0));
  const lock = [new THREE.BoxGeometry(0.2, 0.22, 0.05).translate(0, height - 0.1, depth / 2 + 0.035), new THREE.TorusGeometry(0.075, 0.018, 8, 18).translate(0, height - 0.2, depth / 2 + 0.06)];
  const nails = [-0.48, 0.48].flatMap((x) => [0.12, 0.3, 0.48].map((y) => new THREE.SphereGeometry(0.022, 8, 6).translate(x, y, depth / 2 + 0.02)));
  const handles = [-1, 1].map((side) => new THREE.TorusGeometry(0.1, 0.018, 8, 18, Math.PI).rotateZ(Math.PI).rotateY(Math.PI / 2).translate(side * (width / 2 + 0.03), 0.42, 0));
  return [...boards.map((board) => painted(board, paintWood, COAT.cloth)), ...[...bands, ...edges].map(iron), ...[...lock, ...nails, ...handles].map(brass)];
}

// hinged at the back: y = 0 is the top of the box, and it reaches from z = 0 to the front
function lidParts() {
  const { width, depth } = SIZE;
  const arch = (long, extra) => new THREE.CylinderGeometry(depth / 2 + extra, depth / 2 + extra, long, 22, 1, false, 0, Math.PI)
    .rotateZ(Math.PI / 2).scale(1, LID / (depth / 2), 1).translate(0, 0, depth / 2);
  return [
    painted(arch(width, 0), paintWood, COAT.cloth), painted(new THREE.BoxGeometry(width, 0.03, depth).translate(0, 0, depth / 2), paintWood, COAT.cloth),
    ...[-0.48, 0, 0.48].map((x) => iron(arch(0.085, 0.02).translate(x, 0, 0))),
    brass(new THREE.BoxGeometry(0.14, 0.12, 0.05).translate(0, 0.02, depth + 0.03)),
  ];
}

function heapOfGold() {
  const rng = mulberry32(77);
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.018, 16), matte('#ffcc33', { emissive: '#8a5c00', metalness: 0.55, roughness: 0.28 }), COINS);
  const coin = new THREE.Object3D();
  for (let i = 0; i < COINS; i++) {
    const x = (rng() * 2 - 1) * 0.5, z = (rng() * 2 - 1) * 0.31;
    coin.position.set(x, 0.55 + 0.17 * (1 - (x / 0.55) ** 2) * (1 - (z / 0.36) ** 2) + rng() * 0.03, z);
    coin.rotation.set((rng() - 0.5) * 1.3, rng() * 6, (rng() - 0.5) * 1.3);
    coin.updateMatrix();
    coins.setMatrixAt(i, coin.matrix);
  }
  const gems = ['#e0304a', '#30b86a', '#3a7ae8', '#b04ae0'].map((color, i) => {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.08, flatShading: true }));
    gem.position.set(-0.36 + i * 0.24, 0.74, (i % 2 ? 0.12 : -0.05));
    gem.rotation.set(i, i * 2, 0.4);
    return gem;
  });
  const heap = new THREE.Group();
  heap.add(coins, ...gems);
  return heap;
}

// `lid` turns around its hinge, `coins` is the gold inside
export function createChestModel() {
  const chest = new THREE.Group(), lid = new THREE.Group();
  lid.position.set(0, SIZE.height, -SIZE.depth / 2);
  lid.add(clayMesh(mergeShapes(lidParts())));
  const coins = heapOfGold();
  chest.add(clayMesh(mergeShapes(boxParts())), lid, coins);
  return { chest, lid, coins };
}
