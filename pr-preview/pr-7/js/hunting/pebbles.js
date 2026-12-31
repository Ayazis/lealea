// Pebbles from the slingshot.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { createParticles } from '../particles.js';
import { heightAt, WATER_LEVEL } from '../world.js';

const GEOMETRY = new THREE.SphereGeometry(0.08, 8, 6);
const MATERIAL = matte('#6d6a66');
const SPEED = 28;
const GRAVITY = 9; // less than the player's, so you can aim straight at things
const LIFE = 2; // seconds

// hitTest(path) gets the line a pebble flew this frame; returns true if it hit something
export function createPebbles(scene, hitTest) {
  const pebbles = createParticles(scene, ({ object, velocity }, dt) => {
    const from = object.position.clone();
    velocity.y -= GRAVITY * dt;
    object.position.addScaledVector(velocity, dt);
    const { x, y, z } = object.position;
    return hitTest(new THREE.Line3(from, object.position)) || y < Math.max(WATER_LEVEL, heightAt(x, z));
  });
  return {
    shoot(from, direction) {
      const pebble = new THREE.Mesh(GEOMETRY, MATERIAL);
      pebble.position.copy(from).addScaledVector(direction, 0.6);
      pebbles.add(pebble, LIFE, { velocity: direction.clone().multiplyScalar(SPEED) });
    },
    update: pebbles.update,
  };
}
