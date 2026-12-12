// Plants, coral and starfish on the bottom of the sea.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { distanceToHeight, heightAt, pointAt } from '../world.js';

// first spot, going out to sea, where the water is `depth` metres deep
export function seaSpot(angle, depth) {
  const { x, z } = pointAt(angle, distanceToHeight(angle, -depth, { max: 500 }));
  return new THREE.Vector3(x, heightAt(x, z), z);
}

// many copies of one shape, scattered over the seabed
function scatter(geometry, spawnAngle, { colors, count, size, flat = false }) {
  const mesh = new THREE.InstancedMesh(geometry, matte('#ffffff'), count);
  const dummy = new THREE.Object3D();
  const lean = () => (flat ? 0 : rand(-0.2, 0.2));
  for (let i = 0; i < count; i++) {
    dummy.position.copy(seaSpot(spawnAngle + rand(-0.7, 0.7), rand(1.8, 9)));
    dummy.position.x += rand(-2, 2);
    dummy.position.z += rand(-2, 2);
    dummy.position.y = heightAt(dummy.position.x, dummy.position.z);
    dummy.rotation.set(lean(), rand(0, 7), lean());
    // never let anything stick out of the water
    dummy.scale.setScalar(Math.min(rand(...size), Math.max(0.2, -dummy.position.y - 0.5)));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  }
  mesh.frustumCulled = false;
  return mesh;
}

export function createSeabed(spawnAngle) {
  const weed = new THREE.ConeGeometry(0.09, 1, 5).translate(0, 0.5, 0);
  const coral = new THREE.IcosahedronGeometry(0.5, 1).translate(0, 0.25, 0);
  const starfish = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 5).translate(0, 0.05, 0);
  const group = new THREE.Group();
  group.add(
    scatter(weed, spawnAngle, { colors: ['#2f8a3a', '#57a83c', '#1f6e4a'], count: 700, size: [0.5, 2.2] }),
    scatter(coral, spawnAngle, { colors: ['#ff6f7d', '#ff9a3c', '#b56ae0', '#ffd23e'], count: 160, size: [0.3, 1] }),
    scatter(starfish, spawnAngle, { colors: ['#ff7a2a', '#e8402c'], count: 80, size: [0.6, 1.2], flat: true }),
  );
  return group;
}
