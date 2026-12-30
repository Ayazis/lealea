// The parachute you see above you when you fall from high up (player.js decides when).
import * as THREE from 'three';
import { createCanopy } from './canopy.js';

const COLORS = ['#ff5a4e', '#ffd23e'];
const RADIUS = 0.95;
const CANOPY = { y: 1.1, z: -1.9 }; // seen from the camera: just above your view
const HANDS = { x: 0.35, y: -0.55, z: -0.9 };
const OPEN_SECONDS = 0.35;
const SWAY = 0.05;
const FUN = 10;

// from the rim of the canopy down to your two hands
function createRopes() {
  const points = [];
  for (const side of [-1, 1]) {
    for (const [along, back] of [[1, 0], [0.7, 0.7], [0.7, -0.7]]) {
      points.push(
        new THREE.Vector3(side * along * RADIUS, CANOPY.y, CANOPY.z + back * RADIUS),
        new THREE.Vector3(side * HANDS.x, HANDS.y, HANDS.z),
      );
    }
  }
  return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#5a4636' }));
}

export function createParachute({ player, camera, hud, sound, needs }) {
  const chute = new THREE.Group();
  const canopy = createCanopy(RADIUS, COLORS);
  canopy.position.set(0, CANOPY.y, CANOPY.z);
  chute.add(canopy, createRopes());
  chute.visible = false;
  camera.add(chute);
  let open = 0; // seconds since it opened

  return {
    update(dt) {
      if (player.parachuting && !chute.visible) {
        open = 0;
        sound.play('whoosh');
        needs.delight(FUN);
        hud.tell('🪂 Plop! Je parachute gaat open!', 3);
      }
      chute.visible = player.parachuting;
      if (!chute.visible) return;
      open += dt;
      const size = Math.min(1, open / OPEN_SECONDS);
      chute.scale.set(size, 1, 1);
      chute.rotation.z = Math.sin(open * 1.8) * SWAY;
    },
  };
}
