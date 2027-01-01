// Many copies of one small thing, spread over the whole world, of which only
// those near you are drawn: coconuts, fruit. Far away they are too small to see.
import * as THREE from 'three';

const REFRESH_AFTER = 10; // metres you can walk before looking again what is near

// `items`: { matrix, x, z, hidden? }; `reach`: metres from which you can see them
export function createNearby(scene, { geometry, material, items, reach, castShadow = true }) {
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  mesh.frustumCulled = false; // they are all around you
  mesh.castShadow = castShadow;
  mesh.receiveShadow = castShadow;
  mesh.count = 0;
  scene.add(mesh);
  let looked = null; // where you were when we looked last

  function refresh({ x, z }) {
    looked = { x, z };
    const far = (reach + REFRESH_AFTER) ** 2;
    let count = 0;
    for (const item of items) {
      if (item.hidden || (item.x - x) ** 2 + (item.z - z) ** 2 > far) continue;
      mesh.setMatrixAt(count++, item.matrix);
    }
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, count * 16);
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    mesh,
    // something was hidden or came back
    changed() { looked = null; },
    update(pos) {
      if (!looked || Math.hypot(pos.x - looked.x, pos.z - looked.z) > REFRESH_AFTER) refresh(pos);
    },
  };
}
