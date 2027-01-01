// A black sky full of stars.
import * as THREE from 'three';
import { createSoftDot } from '../sky/soft-dot.js';

export function createStarSky(count = 2500) {
  const positions = [];
  for (let i = 0; i < count; i++) {
    const spot = new THREE.Vector3().randomDirection().multiplyScalar(700);
    positions.push(spot.x, Math.abs(spot.y), spot.z);
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ map: createSoftDot(), size: 5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
}
