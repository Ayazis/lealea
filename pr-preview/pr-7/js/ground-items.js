// Things that lie on the ground until you walk over them: sticks, bricks. After
// a while there is a new one in the same place.
import * as THREE from 'three';
import { heightAt } from './world.js';

const PICK_UP_DISTANCE = 1.3;
const HIGH_ABOVE = 2; // metres: from the top of a tree you cannot reach it
const TILT = 0.05; // nothing lies perfectly flat

// `spots`: { x, y, z, yaw, back } where `back` = seconds until it lies there again; `onPick()` is called for each one you find
export function createGroundItems({ scene, player, spots, geometry, material, lift, growBackSeconds, onPick }) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const place = (spot, visible) => {
    dummy.position.set(spot.x, spot.y + lift, spot.z);
    dummy.rotation.set(0, spot.yaw, TILT);
    dummy.scale.setScalar(visible ? 1 : 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(spots.indexOf(spot), dummy.matrix);
  };
  spots.forEach((spot) => place(spot, true));

  return {
    // the closest one that lies on the ground
    nearest(pos) {
      const distance = (spot) => Math.hypot(spot.x - pos.x, spot.z - pos.z);
      return spots.filter((spot) => spot.back <= 0).reduce((best, spot) => (distance(spot) < distance(best) ? spot : best));
    },
    // the ground changed around this spot: things there drop with it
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
        if (player.swimming || Math.abs(spot.y - player.pos.y) > HIGH_ABOVE || Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) > PICK_UP_DISTANCE) continue;
        spot.back = growBackSeconds;
        place(spot, false);
        changed = true;
        onPick();
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
