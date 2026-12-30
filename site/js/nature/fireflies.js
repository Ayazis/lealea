// A surprise for who dares to go outside at night: little lights that drift
// between the trees and blink.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';
import { createSoftDot } from '../sky/soft-dot.js';
import { heightAt } from '../world.js';

const COUNT = 90;
const FIELD = 44; // metres: the square around you that they live in
const LOWEST_GROUND = 2; // not above the beach or the sea
const RECHECK_SECONDS = 0.5; // looking up the ground is slow work

export function createFireflies(scene) {
  const rng = mulberry32(404);
  const flies = Array.from({ length: COUNT }, () => ({ x: rng() * FIELD, z: rng() * FIELD, up: 0.5 + rng() * 1.9, phase: rng() * 50, ground: -10 }));
  const positions = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  const geometry = new THREE.BufferGeometry().setAttribute('position', positions).setAttribute('color', colors);
  const lights = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: createSoftDot(), size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  lights.frustumCulled = false;
  lights.visible = false;
  scene.add(lights);
  let time = 0, nextCheck = 0;

  // the field moves along with you, but every firefly stays where it is until you leave it behind
  const wrap = (v, middle) => v + Math.round((middle - v) / FIELD) * FIELD;

  return {
    // `night`: 0 = day, 1 = full night
    update(dt, pos, night) {
      lights.visible = night > 0.3;
      if (!lights.visible) return;
      time += dt;
      nextCheck -= dt;
      const check = nextCheck <= 0;
      if (check) nextCheck = RECHECK_SECONDS;
      flies.forEach((fly, i) => {
        const t = time * 0.35 + fly.phase;
        const x = wrap(fly.x, pos.x) + Math.sin(t) * 1.6 + Math.sin(t * 2.3) * 0.5, z = wrap(fly.z, pos.z) + Math.cos(t * 0.8) * 1.6;
        if (check) fly.ground = heightAt(x, z);
        const blink = fly.ground > LOWEST_GROUND ? Math.max(0, Math.sin(time * 1.4 + fly.phase * 3)) ** 2 * night * 5 : 0;
        positions.setXYZ(i, x, fly.ground + fly.up + Math.sin(t * 1.7) * 0.3, z);
        colors.setXYZ(i, blink * 0.75, blink, blink * 0.2);
      });
      positions.needsUpdate = colors.needsUpdate = true;
    },
  };
}
