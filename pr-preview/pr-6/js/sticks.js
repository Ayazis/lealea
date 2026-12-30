// Sticks that lie on the ground, mostly under the trees. Walk over one to pick it up.
import * as THREE from 'three';
import { matte } from './materials.js';
import { mulberry32 } from './noise.js';
import { heightAt, ISLANDS } from './world.js';

const HOME_COUNT = 220; // sticks on the first island; bigger islands get more
const MAX_PER_ISLAND = 500;
const PICK_UP_DISTANCE = 1.3;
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
  const spots = scatterSpots(trees);
  const geometry = new THREE.CylinderGeometry(0.025, 0.035, LENGTH, 5).rotateZ(Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geometry, matte('#7a5230'), spots.length);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const place = (spot, visible) => {
    dummy.position.set(spot.x, spot.y + 0.04, spot.z);
    dummy.rotation.set(0, spot.yaw, 0.05);
    dummy.scale.setScalar(visible ? 1 : 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(spots.indexOf(spot), dummy.matrix);
  };
  spots.forEach((spot) => place(spot, true));

  return {
    // the closest stick that lies on the ground
    nearest(pos) {
      const distance = (spot) => Math.hypot(spot.x - pos.x, spot.z - pos.z);
      return spots.filter((spot) => spot.back <= 0).reduce((best, spot) => (distance(spot) < distance(best) ? spot : best));
    },
    // the ground changed around this spot: sticks there drop with it
    settle(x, z, radius) {
      for (const spot of spots) {
        if (Math.hypot(spot.x - x, spot.z - z) > radius) continue;
        spot.y = heightAt(spot.x, spot.z);
        place(spot, spot.back <= 0);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    update(dt) {
      let changed = false;
      for (const spot of spots) {
        if (spot.back > 0) {
          spot.back -= dt;
          if (spot.back <= 0) { place(spot, true); changed = true; }
          continue;
        }
        if (Math.abs(spot.x - player.pos.x) > PICK_UP_DISTANCE || Math.abs(spot.z - player.pos.z) > PICK_UP_DISTANCE) continue;
        if (player.swimming || Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) > PICK_UP_DISTANCE) continue;
        spot.back = GROW_BACK_SECONDS;
        place(spot, false);
        changed = true;
        inventory.addSticks(1);
        sound.play('pick');
        hud.tell(inventory.sticks === 1 ? '🪵 Een tak!' : `🪵 ${inventory.sticks} takken!`, 1.5);
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
