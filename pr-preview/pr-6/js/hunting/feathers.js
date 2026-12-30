// The cloud of feathers a chicken leaves behind.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';

const GEOMETRY = new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.25, 0.5);
const MATERIAL = matte('#fffaf0');
const COUNT = 25;

function flutter({ object, velocity }, dt) {
  velocity.multiplyScalar(1 - 2 * dt);
  velocity.y -= 2.5 * dt;
  object.position.addScaledVector(velocity, dt);
  object.rotation.x += dt * 5;
  object.rotation.y += dt * 3;
}

export function createFeathers(scene) {
  const feathers = createParticles(scene, flutter);
  return {
    poof(at) {
      for (let i = 0; i < COUNT; i++) {
        const feather = new THREE.Mesh(GEOMETRY, MATERIAL);
        feather.position.copy(at);
        feathers.add(feather, rand(1, 2), { velocity: new THREE.Vector3(rand(-2, 2), rand(0.5, 3), rand(-2, 2)) });
      }
    },
    update: feathers.update,
  };
}
