// Trees: palm trees along the beach, leafy trees on the hills.
// Each kind has a few shape variants. Trees of the same variant that stand near
// each other are one InstancedMesh, so a whole forest costs few draw calls, and
// forests behind you or far away cost next to nothing.
import * as THREE from 'three';
import { fbm, mulberry32, smoothstep } from './noise.js';
import { breathe } from './loading.js';
import { fieldShare } from './fields.js';
import { heightAt, isBuiltUp, ISLANDS, MOUNTAIN, randomSpotOn, WATER_LEVEL } from './world.js';
import { leafMaterials } from './nature/leaf-material.js';
import { makeLeafy, makePalm } from './tree-models.js';

const TREES_ON_HOME_ISLAND = 1100;
const TRIES_PER_TREE = 36;
const MAX_TREES_ON_ONE_ISLAND = 3200; // the mainland would otherwise have far too many
const MAX_SLOPE = 0.7;
const LOWEST_TREE = 1.3; // metres above the sea; lower is bare beach
const HILLS_FROM = 4.5; // palms grow below this height, leafy trees above it
const VARIANTS = 3;
const SHAPE_SEED = 2024;
// saved games know a tree by its number, so with another seed your huts would move
const PLANT_SEED = 582134391;
const PATCH = 80; // metres: trees in the same square are drawn together
const MAINLAND_PATCH = 160; // they stand further apart there
const SEEN_WITHIN = 1000, SEEN_UNDER_WATER = 100; // metres; further away the haze hides them
const DETAIL_REACH = 85; // patches further away than this get simpler trees
const TREE_SINK = 0.2; // metres the foot sits below the ground, so no gap shows on slopes

// `chance`: how likely a tree is at a spot, for grove = 0 (open meadow) .. 1 (middle of a grove)
const KINDS = {
  palm: { make: makePalm, spacing: 3.2, radius: 0.5, topRadius: 1.1, chance: (grove) => 0.35 + 0.4 * smoothstep(0.3, 0.6, grove) },
  leafy: { make: makeLeafy, spacing: 5, radius: 0.6, topRadius: 1.7, chance: (grove) => smoothstep(0.35, 0.65, grove) * 0.9 },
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
  const { x, z } = randomSpotOn(island, rng, 1.2);
  return { x, y: heightAt(x, z), z };
}

function canGrowAt({ x, y, z }) {
  if (y < LOWEST_TREE || isBuiltUp(x, z, 3) || fieldShare(x, z) > 0.3) return false;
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

async function plantTrees(rng, island) {
  const grid = createSpacingGrid();
  const trees = [];
  const wanted = treesFor(island);
  for (let tries = 0; tries < wanted * TRIES_PER_TREE && trees.length < wanted; tries++) {
    if (tries % 1000 === 0) await breathe();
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

function treeMesh(shape, { material, shadow }, trees, rng) {
  const mesh = new THREE.InstancedMesh(shape.near, material, trees.length);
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
  mesh.customDepthMaterial = shadow;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// the trees of one shape, split into squares of land: a list of lists
function patchesOf(trees) {
  const patches = new Map();
  for (const tree of trees) {
    const size = tree.island.mainland ? MAINLAND_PATCH : PATCH;
    const key = `${Math.floor(tree.x / size)},${Math.floor(tree.z / size)},${size}`;
    if (!patches.has(key)) patches.set(key, []);
    patches.get(key).push(tree);
  }
  return [...patches.values()];
}

// the same tree twice: with all its leaves, and a simple one for far away
function createShape(kind, variant) {
  const { make } = KINDS[kind];
  const seed = SHAPE_SEED + variant * 31 + (kind === 'palm' ? 0 : 500);
  return { kind, variant, near: make(mulberry32(seed)), far: make(mulberry32(seed), true) };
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

export async function createTrees() {
  const rng = mulberry32(PLANT_SEED);
  const shapes = Object.keys(KINDS).flatMap((kind) => Array.from({ length: VARIANTS }, (_, variant) => createShape(kind, variant)));
  const trees = [];
  for (const island of ISLANDS) trees.push(...await plantTrees(rng, island));
  for (const tree of trees) {
    const { crown, top } = shapes.find(({ kind, variant }) => kind === tree.kind && variant === tree.variant).near.userData;
    // where you can stand on the tree, and how to get there
    tree.top = { ...placeOnTree(tree, crown ?? top), radius: KINDS[tree.kind].topRadius * tree.scale };
    tree.climbHeight = tree.top.y - tree.y;
    tree.trunkAt = (t) => placeOnTree(tree, { x: 0, y: top.y * t, z: 0 });
    if (!crown) continue;
    tree.crown = placeOnTree(tree, crown);
    // a point on the leaning trunk: t = 0 at the foot, 1 at the top (same curve as the trunk model)
    tree.trunkAt = (t) => placeOnTree(tree, { x: crown.x * t * t, y: crown.y * t, z: 0 });
  }

  const materials = leafMaterials();
  const group = new THREE.Group();
  const places = new Map(); // tree -> where it is in which mesh
  const patches = shapes.flatMap((shape) => {
    const same = trees.filter((tree) => tree.kind === shape.kind && tree.variant === shape.variant);
    return patchesOf(same).map((near) => {
      const mesh = treeMesh(shape, materials, near, rng);
      near.forEach((tree, i) => places.set(tree, { mesh, i }));
      return { shape, mesh };
    });
  });
  group.add(...patches.map(({ mesh }) => mesh));

  return {
    group, trees,
    // chop a tree down. It stays in the list (saved games count on that), but nothing is left of it
    fell(tree) {
      const { mesh, i } = places.get(tree);
      mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
      mesh.instanceMatrix.needsUpdate = true;
      tree.felled = true;
      tree.radius = tree.top.radius = -1; // nothing to bump into, nothing to stand on
    },
    // trees near you get all their leaves
    update({ x, y, z }) {
      for (const { shape, mesh } of patches) {
        const { center, radius } = mesh.boundingSphere;
        const distance = Math.hypot(center.x - x, center.y - y, center.z - z) - radius;
        mesh.visible = distance < (y < WATER_LEVEL ? SEEN_UNDER_WATER : SEEN_WITHIN);
        mesh.geometry = distance < DETAIL_REACH ? shape.near : shape.far;
      }
    },
  };
}
