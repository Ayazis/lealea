// A striped dome: the cloth of your parachute and of your umbrella.
import * as THREE from 'three';

const FLATNESS = 0.6; // height as a share of the radius
const STRIPES = 8; // the two colors take turns

export function createCanopy(radius, colors) {
  const canopy = new THREE.Group();
  const slice = (Math.PI * 2) / STRIPES;
  for (let i = 0; i < STRIPES; i++) {
    const geometry = new THREE.SphereGeometry(radius, 4, 6, i * slice, slice, 0, Math.PI / 2);
    canopy.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide })));
  }
  canopy.scale.y = FLATNESS;
  return canopy;
}
