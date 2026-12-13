// Surprise: a pirate's treasure chest on the bottom of the sea.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { seaSpot } from './seabed.js';

const DEPTH = 5;
const FIND_DISTANCE = 3.5;

function createChest() {
  const chest = new THREE.Group();
  const part = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    chest.add(mesh);
    return mesh;
  };
  const wood = matte('#7a4a24');
  const gold = matte('#ffcc22', { emissive: '#7a5200', metalness: 0.5, roughness: 0.3 });
  part(new THREE.BoxGeometry(1.2, 0.6, 0.8), wood, 0, 0.3, 0);
  const lid = part(new THREE.BoxGeometry(1.2, 0.15, 0.8), wood, 0, 0.9, -0.55);
  lid.rotation.x = -1.1; // open
  for (const x of [-0.45, 0.45]) part(new THREE.BoxGeometry(0.1, 0.64, 0.84), gold, x, 0.3, 0);
  const coin = new THREE.SphereGeometry(0.11, 8, 6);
  for (let i = 0; i < 40; i++) part(coin, gold, rand(-0.45, 0.45), rand(0.55, 0.75), rand(-0.28, 0.28));
  return chest;
}

export function createTreasure(spawnAngle, hud) {
  const chest = createChest();
  chest.position.copy(seaSpot(spawnAngle + 0.05, DEPTH));
  chest.scale.setScalar(1.3);
  chest.rotation.y = Math.atan2(-chest.position.x, -chest.position.z); // lid opens towards the beach
  let found = false;

  return {
    chest,
    update(diver) {
      if (found || diver.distanceTo(chest.position) >= FIND_DISTANCE) return;
      found = true;
      hud.celebrate('🏴‍☠️ Wauw! Je hebt de piratenschat gevonden! 💰');
    },
  };
}
