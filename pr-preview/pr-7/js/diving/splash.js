// Water that flies up when you jump in: drops, and a ring that runs over the sea.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';
import { WATER_LEVEL } from '../world.js';

const DROPS = 26; // for a splash of size 1
const RINGS = 3;
const GRAVITY = 12;

export function createSplash(scene) {
  const drop = new THREE.SphereGeometry(0.09, 8, 6), water = matte('#dff6ff', { roughness: 0.15, transparent: true, opacity: 0.85 });
  const circle = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2);
  const drops = createParticles(scene, ({ object, velocity }, dt) => {
    velocity.y -= GRAVITY * dt;
    object.position.addScaledVector(velocity, dt);
    return object.position.y < WATER_LEVEL && velocity.y < 0;
  });
  const rings = createParticles(scene, (ring, dt) => {
    ring.wait -= dt;
    ring.object.visible = ring.wait <= 0;
    if (ring.wait > 0) return false;
    ring.age += dt;
    ring.object.scale.setScalar(0.3 + ring.age * 3.2);
    ring.object.material.opacity = Math.max(0, 0.7 - ring.age * 0.45);
    return ring.age > 1.6;
  });
  return {
    // `size`: 1 = a jump from a jetty, 3 = an enormous one
    at(x, z, size) {
      for (let i = 0; i < DROPS * size; i++) {
        const object = new THREE.Mesh(drop, water);
        const turn = rand(0, Math.PI * 2), out = rand(0.6, 2.2) * Math.sqrt(size);
        object.position.set(x + Math.cos(turn) * 0.4, WATER_LEVEL + 0.1, z + Math.sin(turn) * 0.4);
        object.scale.setScalar(rand(0.5, 1.5) * Math.sqrt(size));
        drops.add(object, 3, { velocity: new THREE.Vector3(Math.cos(turn) * out, rand(3, 6.5) * Math.sqrt(size), Math.sin(turn) * out) });
      }
      for (let i = 0; i < RINGS; i++) {
        const object = new THREE.Mesh(circle, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
        object.position.set(x, WATER_LEVEL + 0.12, z);
        object.renderOrder = 2;
        object.visible = false;
        rings.add(object, 5, { age: 0, wait: i * 0.25 });
      }
    },
    update(dt) { drops.update(dt); rings.update(dt); },
  };
}
