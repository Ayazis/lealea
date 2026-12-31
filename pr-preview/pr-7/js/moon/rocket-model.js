// The rocket, in three building pieces: engines with fins, the body, and the nose.
import * as THREE from 'three';
import { matte } from '../materials.js';

function part(group, geometry, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(geometry, matte(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

export function createRocketModel() {
  const base = new THREE.Group(), body = new THREE.Group(), nose = new THREE.Group();
  part(base, new THREE.CylinderGeometry(0.7, 1, 0.8, 16), '#6c7480', 0, 0.4, 0);
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    part(base, new THREE.BoxGeometry(0.9, 1.8, 0.15), '#e8402c', Math.cos(angle) * 1.2, 0.9, -Math.sin(angle) * 1.2).rotation.y = angle;
  }
  part(body, new THREE.CylinderGeometry(0.95, 0.95, 3.2, 20), '#f2f4f7', 0, 2.4, 0);
  part(body, new THREE.SphereGeometry(0.4, 16, 12), '#8fdcff', 0, 2.9, 0.75, { emissive: '#2a6a8a' });
  part(nose, new THREE.ConeGeometry(0.95, 1.8, 20), '#e8402c', 0, 4.9, 0);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 14), new THREE.MeshBasicMaterial({ color: '#ffb22e', transparent: true, opacity: 0.9 }));
  flame.rotation.x = Math.PI;
  flame.position.y = -1.2;
  flame.visible = false;

  const group = new THREE.Group();
  group.add(base, body, nose, flame);
  return { group, pieces: [base, body, nose], flame };
}
