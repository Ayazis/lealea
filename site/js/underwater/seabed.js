// The big things on the bottom of the sea around every island: reefs covered in
// coral, and forests of kelp. (The small plants are in seabed-carpet.js.)
import * as THREE from 'three';
import { IS_TOUCH } from '../device.js';
import { breathe } from '../loading.js';
import { mulberry32 } from '../noise.js';
import { clayMaterial } from '../shaping/clay.js';
import { distanceToHeight, heightAt, ISLAND, ISLANDS, pointAt, polarOf } from '../world.js';
import { swayingMaterial } from './current.js';
import { anemoneGeometry, brainGeometry, coralGeometry, fanGeometry, KELP_HEIGHT, kelpGeometry, spongeGeometry, tableGeometry } from './plant-shapes.js';
import { ROCK_HEIGHT, reefRocks } from './reef-rocks.js';

const SHORE_ANGLES = 360;
const SHORE_STEP = 1;
const DRAWN_WITHIN = 46; // metres: further away the water is too blue to see them
const STRETCH = 40; // metres of coast that are drawn, or not, in one go
const REEFS = 24, DEEP_REEFS = 10, FORESTS = 9; // around the first island (about)
const REEF_DEPTH = [5.5, 11], FOREST_DEPTH = [5, 11];
const DEEP_RING = [1.2, 1.6]; // deep reefs stand this many radii from the middle
const DEEP = -11;
const KELP_PER_FOREST = IS_TOUCH ? 14 : 30;
const FOREST_SIZE = 6, REEF_SIZE = 5; // metres from the middle
const CORAL_PER_REEF = IS_TOUCH ? 55 : 150;
const ROOM_AROUND_TREASURE = 7;
const UNDER_SURFACE = 1; // metres that stay free above a reef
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

const SOFT = swayingMaterial(), HARD = clayMaterial();
// `share`: how much of the coral on a reef is of this kind; `size` in metres
const CORALS = {
  coral: { shape: coralGeometry(), colors: ['#ff6f7d', '#ffa04a', '#c47af0', '#ffe06a', '#7cc4ff'], share: 0.28, size: [0.7, 1.5] },
  fan: { shape: fanGeometry(), colors: ['#e860b8', '#ff8a5a', '#9a70f0', '#ffd45a'], share: 0.17, size: [0.8, 1.7] },
  table: { shape: tableGeometry(), colors: ['#f0b888', '#9fd4b0', '#d8a0d0', '#f4d89a'], share: 0.1, size: [0.8, 1.7] },
  brain: { shape: brainGeometry(), colors: ['#f4b0d8', '#f8d47a', '#a8e0f0', '#b8e898'], share: 0.13, size: [0.6, 1.4] },
  sponge: { shape: spongeGeometry(), colors: ['#ffa4c0', '#ffd46a', '#98dcff', '#d0acff'], share: 0.12, size: [0.7, 1.4] },
  anemone: { shape: anemoneGeometry(), colors: ['#ff9ccc', '#c4b0ff', '#a0f8d0', '#ffcc8a'], share: 0.2, size: [0.8, 1.6], material: SOFT },
};
const KELP_COLORS = ['#c8b858', '#a8b850', '#d8a848'];

const amountFor = (island, count) => Math.round(count * Math.min(MAX_SCALE, island.radius / ISLAND.radius));
const between = (rng, [low, high]) => low + rng() * (high - low);
const pickFrom = (rng, list) => list[Math.floor(rng() * list.length)];

function pickCoral(rng) {
  let share = rng();
  return Object.keys(CORALS).find((kind) => (share -= CORALS[kind].share) <= 0) ?? 'coral';
}

const UP = new THREE.Vector3(0, 1, 0);

// everything that stands on one reef: add(kind, matrix, color)
function buildReef(add, { x, y, z }, rng) {
  const size = Math.min(1.5, (-y - UNDER_SURFACE) / ROCK_HEIGHT) * (0.8 + rng() * 0.2);
  const which = Math.floor(rng() * reefRocks().length);
  const reef = new THREE.Object3D(), plant = new THREE.Object3D();
  reef.position.set(x, y, z);
  reef.rotation.y = rng() * Math.PI * 2;
  reef.scale.setScalar(size);
  reef.updateMatrix();
  add(`rock${which}`, reef.matrix, new THREE.Color().setScalar(0.85 + rng() * 0.3));
  const favourite = Object.fromEntries(Object.entries(CORALS).map(([kind, { colors }]) => [kind, pickFrom(rng, colors)])); // a reef has its own colours
  for (const { at, out } of reefRocks()[which].holds.slice(0, CORAL_PER_REEF)) {
    const kind = pickCoral(rng);
    plant.position.copy(at).addScaledVector(out, -0.06);
    plant.quaternion.setFromUnitVectors(UP, out.clone().multiplyScalar(0.8).add(UP).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rng() * 6.3));
    plant.scale.setScalar((between(rng, CORALS[kind].size) * (0.45 + rng() * 0.4)) / size);
    plant.updateMatrix();
    const color = new THREE.Color(rng() < 0.65 ? favourite[kind] : pickFrom(rng, CORALS[kind].colors));
    add(kind, plant.matrix.clone().premultiply(reef.matrix), color);
  }
  return { x, y, z, top: y + ROCK_HEIGHT * size };
}

function plantForest(add, middle, rng) {
  const kelp = new THREE.Object3D();
  for (let i = 0; i < KELP_PER_FOREST; i++) {
    const turn = i * 2.39996 + rng(), out = Math.sqrt((i + 0.5) / KELP_PER_FOREST) * FOREST_SIZE;
    const x = middle.x + Math.cos(turn) * out, z = middle.z + Math.sin(turn) * out, y = heightAt(x, z);
    const tall = Math.min(1.5, (-y - 0.6) / KELP_HEIGHT) * (0.6 + rng() * 0.4);
    if (tall < 0.25) continue;
    kelp.position.set(x, y - 0.05, z);
    kelp.rotation.y = rng() * 6.3;
    kelp.scale.set(0.9 + rng() * 0.5, tall, 0.9 + rng() * 0.5);
    kelp.updateMatrix();
    add('kelp', kelp.matrix, new THREE.Color(pickFrom(rng, KELP_COLORS)));
  }
}

function deepSpot(island, rng) {
  for (let tries = 0; tries < 20; tries++) {
    const { x, z } = pointAt(rng() * Math.PI * 2, island.radius * between(rng, DEEP_RING), island);
    const y = heightAt(x, z);
    if (y < DEEP) return { x, y, z };
  }
  return null;
}

function meshOf(kind, copies) {
  const [shape, material] = kind.startsWith('rock') ? [reefRocks()[Number(kind.slice(4))].geometry, HARD]
    : kind === 'kelp' ? [KELP, SOFT] : [CORALS[kind].shape, CORALS[kind].material ?? HARD];
  const mesh = new THREE.InstancedMesh(shape, material, copies.length);
  copies.forEach(({ matrix, color }, i) => {
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color);
  });
  mesh.receiveShadow = true;
  mesh.castShadow = kind.startsWith('rock');
  return mesh;
}
const KELP = kelpGeometry();

// one island: its reefs, and the coast in stretches, so only what is near you has to be drawn
function plantAround(island, isFree) {
  const rng = mulberry32(500 + island.seed);
  const stretches = Math.ceil((Math.PI * 2 * island.radius) / STRETCH);
  const plants = Array.from({ length: stretches }, () => new Map()); // for each stretch: kind -> copies
  const collector = ({ x, z }) => {
    const share = (polarOf(x, z, island).angle / (Math.PI * 2) + 1) % 1;
    const here = plants[Math.floor(share * stretches)];
    return (kind, matrix, color) => {
      if (!here.has(kind)) here.set(kind, []);
      here.get(kind).push({ matrix: matrix.clone(), color });
    };
  };
  const spots = (count, depth) => Array.from({ length: amountFor(island, count) }, () => seaSpot(rng() * Math.PI * 2, between(rng, depth), island)).filter(isFree);
  const deep = Array.from({ length: amountFor(island, DEEP_REEFS) }, () => deepSpot(island, rng)).filter(Boolean);
  const reefs = [...spots(REEFS, REEF_DEPTH), ...deep].map((spot) => buildReef(collector(spot), spot, rng));
  const awayFromReefs = ({ x, z }) => reefs.every((reef) => Math.hypot(reef.x - x, reef.z - z) > FOREST_SIZE + REEF_SIZE);
  for (const spot of spots(FORESTS * 2, FOREST_DEPTH).filter(awayFromReefs)) plantForest(collector(spot), spot, rng);

  const groups = plants.filter((here) => here.size).map((here) => {
    const group = new THREE.Group();
    group.add(...[...here].map(([kind, copies]) => meshOf(kind, copies)));
    return { group, around: new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere()) };
  });
  return { reefs, groups };
}

// nothing big stands on top of the `treasure` (a point)
export async function createSeabed(treasure) {
  const isFree = ({ x, z }) => Math.hypot(x - treasure.x, z - treasure.z) > ROOM_AROUND_TREASURE;
  const planted = [];
  for (const island of ISLANDS) {
    planted.push(plantAround(island, isFree));
    await breathe();
  }
  const stretches = planted.flatMap(({ groups }) => groups);
  const group = new THREE.Group();
  group.add(...stretches.map((stretch) => stretch.group));
  return {
    group,
    reefs: planted.flatMap(({ reefs }) => reefs), // { x, y, z, top }
    update(eye) {
      for (const stretch of stretches) stretch.group.visible = stretch.around.distanceToPoint(eye) < DRAWN_WITHIN;
    },
  };
}
