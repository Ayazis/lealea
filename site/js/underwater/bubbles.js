// Air bubbles around you.
import * as THREE from 'three';
import { rand } from '../noise.js';
import { WATER_LEVEL } from '../world.js';

const COUNT = 80;
const RISE_SPEED = 0.8;

export function createBubbles() {
  const positions = new Float32Array(COUNT * 3).map(() => rand(-6, 6));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: '#dff8ff', size: 0.06, transparent: true, opacity: 0.7, depthWrite: false,
  }));
  points.frustumCulled = false;

  return {
    points,
    update(dt, eye) {
      points.position.copy(eye);
      const highest = Math.min(4, WATER_LEVEL - eye.y);
      for (let y = 1; y < positions.length; y += 3) {
        positions[y] += dt * RISE_SPEED;
        // bubbles pop at the surface and start again lower down
        if (positions[y] > highest) positions[y] = -4;
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
