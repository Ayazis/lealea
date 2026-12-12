// Coconuts: they hang under the palm leaves. Shake a palm and one drops;
// walk over it to pick it up. Plucked palms grow a new one after a while.
// Surprise: now and then a coconut is golden!
import * as THREE from 'three';
import { matte } from './materials.js';
import { rand } from './noise.js';
import { createParticles } from './particles.js';
import { heightAt, WATER_LEVEL } from './world.js';

const NUTS_PER_PALM = 3;
const NUT_RADIUS = 0.2;
const HANG_UNDER_CROWN = 0.45; // metres
const SHAKE_REACH = 12; // metres from your eyes to the top of the palm
const LOOKING_AT = 0.9; // cosine of the angle between where you look and the crown
const PICK_UP_DISTANCE = 1.4;
const GROW_BACK_SECONDS = 60;
const LIE_SECONDS = 90; // a forgotten coconut disappears after this
const GOLDEN_CHANCE = 0.1;
const GRAVITY = 14;
const BOUNCE = 0.35; // share of the speed that is left after hitting the ground

const GEOMETRY = new THREE.SphereGeometry(NUT_RADIUS, 8, 6);
const BROWN = matte('#4a3320');
const GOLD = matte('#ffc933', { metalness: 0.6, roughness: 0.35, emissive: '#6b4a00' });
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

// the spots under the crown where the nuts hang
function hangingNuts(palm) {
  return Array.from({ length: NUTS_PER_PALM }, (_, k) => {
    const angle = (k / NUTS_PER_PALM) * Math.PI * 2 + palm.yaw;
    return {
      palm,
      at: new THREE.Vector3(
        palm.crown.x + Math.cos(angle) * 0.3,
        palm.crown.y - HANG_UNDER_CROWN - (k % 2) * 0.12,
        palm.crown.z + Math.sin(angle) * 0.3,
      ),
      present: true,
      growBack: 0,
    };
  });
}

// palms: planted trees that have a `crown`; playerPos: the player's feet (stays the same object)
// onCollect(golden) is called when you pick one up
export function createCoconuts(scene, palms, playerPos, onCollect) {
  const nuts = palms.filter((palm) => palm.crown).flatMap(hangingNuts);
  nuts.forEach((nut, index) => { nut.index = index; });
  const mesh = new THREE.InstancedMesh(GEOMETRY, BROWN, nuts.length);
  mesh.frustumCulled = false; // spread over the whole island
  const placeInstance = (index) => {
    const nut = nuts[index];
    mesh.setMatrixAt(index, nut.present ? new THREE.Matrix4().setPosition(nut.at) : HIDDEN);
    mesh.instanceMatrix.needsUpdate = true;
  };
  nuts.forEach((nut) => placeInstance(nut.index));
  scene.add(mesh);

  const fallen = createParticles(scene, (nut, dt) => {
    if (!nut.landed) fall(nut, dt);
    return nut.landed && nut.object.position.distanceTo(playerPos) < PICK_UP_DISTANCE && collect(nut);
  });

  function fall(nut, dt) {
    const { position } = nut.object;
    nut.velocity.y -= GRAVITY * dt;
    position.addScaledVector(nut.velocity, dt);
    const ground = Math.max(heightAt(position.x, position.z), WATER_LEVEL) + NUT_RADIUS;
    if (position.y > ground) return;
    position.y = ground;
    if (nut.velocity.y < -2) { // a little bounce: boing!
      const up = -nut.velocity.y * BOUNCE;
      nut.velocity.multiplyScalar(BOUNCE).setY(up);
    } else {
      nut.landed = true;
    }
  }

  function collect(nut) {
    onCollect(nut.golden);
    return true; // gone from the ground
  }

  function drop(nut) {
    nut.present = false;
    nut.growBack = GROW_BACK_SECONDS;
    placeInstance(nut.index);
    const golden = Math.random() < GOLDEN_CHANCE;
    const fallingNut = new THREE.Mesh(GEOMETRY, golden ? GOLD : BROWN);
    fallingNut.position.copy(nut.at);
    fallingNut.castShadow = true;
    fallen.add(fallingNut, LIE_SECONDS, {
      velocity: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)), landed: false, golden,
    });
  }

  // the palm whose top you are looking at, if it is close enough
  function palmInSight(eye, look) {
    let best = null, bestAim = LOOKING_AT;
    for (const palm of palms) {
      if (!palm.crown) continue;
      const to = new THREE.Vector3(palm.crown.x, palm.crown.y, palm.crown.z).sub(eye);
      const distance = to.length();
      const aim = to.dot(look) / distance;
      if (distance < SHAKE_REACH && aim > bestAim) { best = palm; bestAim = aim; }
    }
    return best;
  }

  return {
    // 'dropped': a coconut fell; 'empty': a palm is in front of you but has none left; null: no palm
    shake(eye, look) {
      const palm = palmInSight(eye, look);
      if (!palm) return null;
      const nut = nuts.find((candidate) => candidate.palm === palm && candidate.present);
      if (!nut) return 'empty';
      drop(nut);
      return 'dropped';
    },
    update(dt) {
      for (const nut of nuts) {
        if (nut.present) continue;
        nut.growBack -= dt;
        if (nut.growBack > 0) continue;
        nut.present = true;
        placeInstance(nut.index);
      }
      fallen.update(dt);
    },
  };
}
