// Trees: palm trees along the beach, leafy trees on the hills.
// Each kind has a few shape variants; every variant is one InstancedMesh,
// so hundreds of trees cost only a handful of draw calls.
import * as THREE from 'three';
import { fbm, mulberry32, smoothstep } from './noise.js';
import { heightAt, ISLANDS, MOUNTAIN } from './world.js';
import { makeLeafy, makePalm } from './tree-models.js';

const TREES_ON_HOME_ISLAND = 1100;
const TRIES_PER_TREE = 36;
const MAX_TREES_ON_ONE_ISLAND = 3200; // the mainland would otherwise have far too many
const MAX_SLOPE = 0.7;
const LOWEST_TREE = 1.3; // metres above the sea; lower is bare beach
const HILLS_FROM = 4.5; // palms grow below this height, leafy trees above it
const VARIANTS = 3;
const TREE_SINK = 0.2; // metres the foot sits below the ground, so no gap shows on slopes

// `chance`: how likely a tree is at a spot, for grove = 0 (open meadow) .. 1 (middle of a grove)
const KINDS = {
  palm: { make: makePalm, spacing: 3.2, radius: 0.5, chance: (grove) => 0.35 + 0.4 * smoothstep(0.3, 0.6, grove) },
  leafy: { make: makeLeafy, spacing: 5, radius: 0.6, chance: (grove) => smoothstep(0.35, 0.65, grove) * 0.9 },
};

// Keeps trees from growing inside each other.
function createSpacingGrid() {
  const cellSize = 6; // at least the largest spacing, so looking one cell around is enough
  const cells = new Map();
  const cellOf = (v) => Math.floor(v / cellSize);
  const key = (cx, cz) => `${cx},${cz}`;
  return {
    isFree(x, z, spacing) {
      const cx = cellOf(x), cz = cellOf(z);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        for (const other of cells.get(key(cx + i, cz + j)) ?? []) {
          if (Math.hypot(other.x - x, other.z - z) < Math.max(spacing, other.spacing)) return false;
        }
      }
      return true;
    },
    add(x, z, spacing) {
      const k = key(cellOf(x), cellOf(z));
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push({ x, z, spacing });
    },
  };
}

function randomSpot(rng, island) {
  const angle = rng() * Math.PI * 2, distance = Math.sqrt(rng()) * island.radius * 1.2;
  const x = island.x + Math.cos(angle) * distance, z = island.z + Math.sin(angle) * distance;
  return { x, y: heightAt(x, z), z };
}

function canGrowAt({ x, y, z }) {
  if (y < LOWEST_TREE) return false;
  if (Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z) < MOUNTAIN.radius) return false;
  const slope = Math.hypot(heightAt(x + 1, z) - y, heightAt(x, z + 1) - y);
  return slope <= MAX_SLOPE;
}

// which kind of tree grows here? null = none
function pickKind({ x, y, z }, rng) {
  // groves: some places get trees, some stay open meadows
  const grove = fbm(x * 0.025 + 40, z * 0.025 - 9, 2) * 0.5 + 0.5;
  const kind = y < HILLS_FROM ? 'palm' : 'leafy';
  return rng() < KINDS[kind].chance(grove) ? kind : null;
}

// a bigger island has more trees, in proportion to its size
function treesFor(island) {
  const homeRadius = ISLANDS[0].radius;
  return Math.min(MAX_TREES_ON_ONE_ISLAND, Math.round(TREES_ON_HOME_ISLAND * (island.radius / homeRadius) ** 2));
}

function plantTrees(rng, island) {
  const grid = createSpacingGrid();
  const trees = [];
  const wanted = treesFor(island);
  for (let tries = 0; tries < wanted * TRIES_PER_TREE && trees.length < wanted; tries++) {
    const spot = randomSpot(rng, island);
    if (!canGrowAt(spot)) continue;
    const kind = pickKind(spot, rng);
    if (!kind) continue;
    const { spacing, radius } = KINDS[kind];
    if (!grid.isFree(spot.x, spot.z, spacing)) continue;
    grid.add(spot.x, spot.z, spacing);

    const variant = Math.floor(rng() * VARIANTS);
    const yaw = rng() * Math.PI * 2;
    const scale = 0.8 + rng() * 0.5;
    trees.push({ ...spot, kind, variant, yaw, scale, radius: radius * scale, island });
  }
  return trees;
}

function treeMesh(geometry, material, trees, rng) {
  const mesh = new THREE.InstancedMesh(geometry, material, trees.length);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  trees.forEach((tree, i) => {
    dummy.position.set(tree.x, tree.y - TREE_SINK, tree.z);
    dummy.rotation.y = tree.yaw;
    dummy.scale.setScalar(tree.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    // every tree a tiny bit different in colour
    const light = 0.88 + rng() * 0.24;
    mesh.setColorAt(i, tint.setRGB(light, light, light * (0.95 + rng() * 0.1)));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false; // instances are spread over the whole island
  return mesh;
}

// Where a spot of the tree model (local x/y/z) is in the world for a planted tree.
function placeOnTree(tree, local) {
  const cos = Math.cos(tree.yaw), sin = Math.sin(tree.yaw); // same turn as the instance's rotation.y
  return {
    x: tree.x + (local.x * cos + local.z * sin) * tree.scale,
    y: tree.y - TREE_SINK + local.y * tree.scale,
    z: tree.z + (-local.x * sin + local.z * cos) * tree.scale,
  };
}

export function createTrees() {
  const rng = mulberry32(2024);
  const shapes = Object.entries(KINDS).flatMap(([kind, { make }]) =>
    Array.from({ length: VARIANTS }, (_, variant) => ({ kind, variant, geometry: make(rng) })));
  const trees = ISLANDS.flatMap((island) => plantTrees(rng, island));
  for (const tree of trees) {
    const { crown } = shapes.find(({ kind, variant }) => kind === tree.kind && variant === tree.variant).geometry.userData;
    if (!crown) continue;
    tree.crown = placeOnTree(tree, crown);
    // a point on the leaning trunk: t = 0 at the foot, 1 at the top (same curve as the trunk model)
    tree.trunkAt = (t) => placeOnTree(tree, { x: crown.x * t * t, y: crown.y * t, z: 0 });
  }

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  for (const { kind, variant, geometry } of shapes) {
    const same = trees.filter((tree) => tree.kind === kind && tree.variant === variant);
    if (same.length) group.add(treeMesh(geometry, material, same, rng));
  }
  return { group, trees };
}
