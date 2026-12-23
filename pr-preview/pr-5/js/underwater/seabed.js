// Plants, coral, shells and rocks on the bottom of the sea, all the way around every island.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { distanceToHeight, heightAt, ISLAND, ISLANDS, pointAt } from '../world.js';

const SHORE_ANGLES = 360;
const SHORE_STEP = 1;
const DECOR_RANGE = 2.4; // an island's seabed is only drawn within this many radii of you
const MAX_SCALE = 3; // the mainland is huge, but it does not get a hundred times more coral

// how far from the middle of an island its shore is, for angles all the way around (worked out once)
const shoreTables = new Map();
function shoreDistance(island, angle) {
  if (!shoreTables.has(island)) {
    shoreTables.set(island, Array.from({ length: SHORE_ANGLES }, (_, i) =>
      distanceToHeight((i / SHORE_ANGLES) * Math.PI * 2, 0, { island, step: SHORE_STEP, max: island.radius * 1.8 })));
  }
  const slot = Math.round(((angle / (Math.PI * 2)) % 1 + 1) % 1 * SHORE_ANGLES) % SHORE_ANGLES;
  return shoreTables.get(island)[slot];
}

// first spot, going out to sea from an island's shore, where the water is `depth` metres deep
export function seaSpot(angle, depth, island = ISLAND) {
  const { x, z } = pointAt(angle, distanceToHeight(angle, -depth, { from: shoreDistance(island, angle), island, max: island.radius * 2 }), island);
  return new THREE.Vector3(x, heightAt(x, z), z);
}

// many copies of one shape, scattered all around one island
function scatter(geometry, island, { colors, count, size, depth = [1.8, 9], flat = false, material = matte('#ffffff') }) {
  const amount = Math.round(count * Math.min(MAX_SCALE, island.radius / ISLAND.radius));
  const mesh = new THREE.InstancedMesh(geometry, material, amount);
  const dummy = new THREE.Object3D();
  const lean = () => (flat ? 0 : rand(-0.2, 0.2));
  for (let i = 0; i < amount; i++) {
    dummy.position.copy(seaSpot(rand(0, Math.PI * 2), rand(...depth), island));
    dummy.position.x += rand(-2, 2);
    dummy.position.z += rand(-2, 2);
    dummy.position.y = heightAt(dummy.position.x, dummy.position.z);
    dummy.rotation.set(lean(), rand(0, 7), lean());
    // never let anything stick out of the water
    dummy.scale.setScalar(Math.min(rand(...size), Math.max(0.2, -dummy.position.y - 0.5)));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  }
  mesh.frustumCulled = false;
  return mesh;
}

const SHAPES = {
  weed: new THREE.ConeGeometry(0.09, 1, 5).translate(0, 0.5, 0),
  kelp: new THREE.ConeGeometry(0.14, 3.2, 5).translate(0, 1.6, 0),
  coral: new THREE.IcosahedronGeometry(0.5, 1).translate(0, 0.25, 0),
  brain: new THREE.SphereGeometry(0.5, 10, 8).scale(1, 0.55, 1),
  tube: new THREE.CylinderGeometry(0.1, 0.16, 0.9, 7).translate(0, 0.45, 0),
  starfish: new THREE.CylinderGeometry(0.28, 0.28, 0.07, 5).translate(0, 0.05, 0),
  shell: new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 0.8),
  rock: new THREE.DodecahedronGeometry(0.6, 0).translate(0, 0.25, 0),
};

const KINDS = [
  { shape: 'weed', colors: ['#2f8a3a', '#57a83c', '#1f6e4a'], count: 1100, size: [0.5, 2.2] },
  { shape: 'kelp', colors: ['#2a7a44', '#3e9a4a'], count: 160, size: [0.8, 1.6], depth: [3, 11] },
  { shape: 'coral', colors: ['#ff6f7d', '#ff9a3c', '#b56ae0', '#ffd23e'], count: 300, size: [0.3, 1] },
  { shape: 'brain', colors: ['#e8a0c8', '#f0c060', '#a0d0e8'], count: 110, size: [0.4, 1.1] },
  { shape: 'tube', colors: ['#ff8fb0', '#ffc24a', '#9ad8ff', '#c9a0ff'], count: 120, size: [0.4, 1.2] },
  { shape: 'starfish', colors: ['#ff7a2a', '#e8402c'], count: 120, size: [0.6, 1.2], flat: true },
  { shape: 'shell', colors: ['#f7ece4', '#f2c9c0', '#ffe9b0'], count: 120, size: [0.5, 1], flat: true, depth: [0.8, 6] },
  { shape: 'rock', colors: ['#6f7478', '#85807a', '#5a6066'], count: 90, size: [0.5, 1.5] },
];

export function createSeabed() {
  const group = new THREE.Group();
  const islands = ISLANDS.map((island) => {
    const decor = new THREE.Group();
    for (const { shape, ...options } of KINDS) decor.add(scatter(SHAPES[shape], island, options));
    group.add(decor);
    return { island, decor };
  });
  return {
    group,
    // only draw the seabed of the islands you are near
    update({ x, z }) {
      for (const { island, decor } of islands) decor.visible = Math.hypot(x - island.x, z - island.z) < island.radius * DECOR_RANGE;
    },
  };
}
