// Sticks that lie on the ground, mostly under the trees. Walk over one to pick it up.
import * as THREE from 'three';
import { createGroundItems } from './ground-items.js';
import { matte } from './materials.js';
import { mulberry32 } from './noise.js';
import { heightAt, ISLANDS } from './world.js';

const HOME_COUNT = 220; // sticks on the first island; bigger islands get more
const MAX_PER_ISLAND = 500;
const GROW_BACK_SECONDS = 150;
const LENGTH = 0.9;
const LOWEST = 1.3; // no sticks on the wet beach

function scatterOnIsland(island, trees, rng) {
  const wanted = Math.min(MAX_PER_ISLAND, Math.round(HOME_COUNT * (island.radius / ISLANDS[0].radius) ** 2));
  const here = trees.filter((tree) => tree.island === island);
  const spots = [];
  for (let tries = 0; here.length && tries < wanted * 20 && spots.length < wanted; tries++) {
    const tree = here[Math.floor(rng() * here.length)];
    const angle = rng() * Math.PI * 2, distance = tree.radius + 0.8 + rng() * 3.5;
    const x = tree.x + Math.cos(angle) * distance, z = tree.z + Math.sin(angle) * distance;
    const y = heightAt(x, z);
    if (y > LOWEST) spots.push({ x, y, z, yaw: rng() * Math.PI, back: 0 });
  }
  return spots;
}

function scatterSpots(trees) {
  const rng = mulberry32(31);
  return ISLANDS.flatMap((island) => scatterOnIsland(island, trees, rng));
}

export function createSticks(scene, trees, player, inventory, hud, sound) {
  return createGroundItems({
    scene, player,
    spots: scatterSpots(trees),
    geometry: new THREE.CylinderGeometry(0.025, 0.035, LENGTH, 5).rotateZ(Math.PI / 2),
    material: matte('#7a5230'),
    lift: 0.04,
    growBackSeconds: GROW_BACK_SECONDS,
    onPick() {
      inventory.addSticks(1);
      sound.play('pick');
      hud.tell(inventory.sticks === 1 ? '🪵 Een tak!' : `🪵 ${inventory.sticks} takken!`, 1.5);
    },
  });
}
