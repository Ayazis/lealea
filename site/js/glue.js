// Glues the parts of something that never moves together: one mesh for each
// material instead of one for each part, so it is much less work to draw.
import * as THREE from 'three';
import { mergeShapes } from './shaping/merge.js';

const isPlainPart = (object) => object.isMesh && !object.isInstancedMesh && !Array.isArray(object.material);

function shapeIn(toGroup, mesh) {
  const shape = mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toGroup, mesh.matrixWorld));
  if (!shape.index) shape.setIndex(Array.from({ length: shape.attributes.position.count }, (_, i) => i));
  return shape;
}

export function glue(group) {
  group.updateMatrixWorld(true);
  const toGroup = group.matrixWorld.clone().invert();
  const parts = new Map(); // material and shadow -> meshes
  group.traverse((object) => {
    if (!isPlainPart(object)) return;
    const key = [object.material.uuid, object.castShadow, object.receiveShadow, Object.keys(object.geometry.attributes)].join();
    if (!parts.has(key)) parts.set(key, []);
    parts.get(key).push(object);
  });
  for (const meshes of parts.values()) {
    if (meshes.length < 2) continue;
    const [{ material, castShadow, receiveShadow }] = meshes;
    const glued = Object.assign(new THREE.Mesh(mergeShapes(meshes.map((mesh) => shapeIn(toGroup, mesh))), material), { castShadow, receiveShadow });
    for (const mesh of meshes) mesh.removeFromParent();
    group.add(glued);
  }
  return group;
}
