// A sandcastle with four towers, a gate and a little flag.
import * as THREE from 'three';
import { matte } from '../materials.js';

export function createSandcastleModel() {
  const castle = new THREE.Group();
  const sand = matte('#e3c488');
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    castle.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(1.4, 0.5, 1.4), sand, 0, 0.25, 0);
  add(new THREE.BoxGeometry(0.5, 0.45, 0.1), matte('#9a7a48'), 0, 0.22, 0.7); // gate
  for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
    add(new THREE.CylinderGeometry(0.2, 0.24, 0.9, 10), sand, x, 0.45, z);
    add(new THREE.ConeGeometry(0.26, 0.35, 10), matte('#d9a45a'), x, 1.07, z);
  }
  add(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 10), sand, 0, 0.8, 0);
  add(new THREE.ConeGeometry(0.34, 0.45, 10), matte('#d9a45a'), 0, 1.57, 0);
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), matte('#7a5230'), 0, 1.98, 0);
  add(new THREE.BoxGeometry(0.28, 0.16, 0.01), matte('#e03a2c'), 0.14, 2.12, 0);
  return castle;
}
