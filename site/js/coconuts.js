// Coconuts: they hang under the palm leaves. Shake a palm and they drop;
// walk over one to pick it up. Plucked palms grow a new one after a while.
// Surprise: now and then a coconut is golden!
import * as THREE from 'three';
import { matte } from './materials.js';
import { rand } from './noise.js';
import { createNearby } from './nearby.js';
import { createParticles } from './particles.js';
import { heightAt, WATER_LEVEL } from './world.js';

const NUTS_PER_PALM = 3;
const NUT_RADIUS = 0.2;
const HANG_UNDER_CROWN = 0.45; // metres
const PICK_UP_DISTANCE = 1.4;
const GROW_BACK_SECONDS = 60;
const LIE_SECONDS = 90; // a forgotten coconut disappears after this
const GOLDEN_CHANCE = 0.1;
const SEEN_FROM = 90; // metres
const GRAVITY = 14;
const BOUNCE = 0.35; // share of the speed that is left after hitting the ground

const GEOMETRY = new THREE.SphereGeometry(NUT_RADIUS, 11, 8);
const BROWN = matte('#4a3320');
const GOLD = matte('#ffc933', { metalness: 0.6, roughness: 0.35, emissive: '#6b4a00' });

// the spots under the crown where the nuts hang
function hangingNuts(palm) {
  return Array.from({ length: NUTS_PER_PALM }, (_, k) => {
    const angle = (k / NUTS_PER_PALM) * Math.PI * 2 + palm.yaw;
    const at = new THREE.Vector3(
      palm.crown.x + Math.cos(angle) * 0.3,
      palm.crown.y - HANG_UNDER_CROWN - (k % 2) * 0.12,
      palm.crown.z + Math.sin(angle) * 0.3,
    );
    return { palm, at, x: at.x, z: at.z, matrix: new THREE.Matrix4().setPosition(at), hidden: false, growBack: 0 };
  });
}

// palms: planted trees that have a `crown`; playerPos: the player's feet (stays the same object)
// onCollect(golden) is called when you pick one up
export function createCoconuts(scene, palms, playerPos, onCollect) {
  const nuts = palms.filter((palm) => palm.crown).flatMap(hangingNuts);
  const growing = new Set(); // the ones that were plucked
  const hanging = createNearby(scene, { geometry: GEOMETRY, material: BROWN, items: nuts, reach: SEEN_FROM, castShadow: false });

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
    nut.hidden = true;
    nut.growBack = GROW_BACK_SECONDS;
    growing.add(nut);
    hanging.changed();
    const golden = Math.random() < GOLDEN_CHANCE;
    const fallingNut = new THREE.Mesh(GEOMETRY, golden ? GOLD : BROWN);
    fallingNut.position.copy(nut.at);
    fallingNut.castShadow = true;
    fallen.add(fallingNut, LIE_SECONDS, {
      velocity: new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1)), landed: false, golden,
    });
  }

  return {
    // shake a palm: all its coconuts drop; returns how many
    shake(palm) {
      const ripe = nuts.filter((nut) => nut.palm === palm && !nut.hidden);
      ripe.forEach(drop);
      return ripe.length;
    },
    // this palm is gone: no coconuts will grow there again
    forget(palm) {
      for (const nut of nuts) {
        if (nut.palm !== palm) continue;
        nut.hidden = true;
        growing.delete(nut);
      }
      hanging.changed();
    },
    update(dt) {
      for (const nut of growing) {
        nut.growBack -= dt;
        if (nut.growBack > 0) continue;
        nut.hidden = false;
        growing.delete(nut);
        hanging.changed();
      }
      hanging.update(playerPos);
      fallen.update(dt);
    },
  };
}
