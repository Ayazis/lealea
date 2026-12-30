// Surprise: a friendship bracelet around your wrist. Every animal friend you
// make turns one more wooden bead into a coloured one.
import * as THREE from 'three';
import { armShape } from './hand-model.js';

const BEADS = 18;
const BEAD_RADIUS = 0.0052;
const WRIST = new THREE.Vector3(0.004, -0.009, 0.064); // the middle of the arm, seen from the hand
const TILT = new THREE.Euler(0.2, 0, 0); // straight across the arm
const FIRST_BEAD = Math.PI * 0.72; // radians: between the thumb and the back of your hand, where you always see it
const WOOD = new THREE.Color('#c79a64');
const COLORS = ['#ff5a7a', '#ffb23e', '#ffe14d', '#59cf6a', '#3fb4ff', '#a673ff'].map((color) => new THREE.Color(color));

// where a bead lies on the skin in this direction
function placeOnSkin(arm, angle) {
  const out = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
  const across = out.clone().applyEuler(TILT);
  let away = 0;
  for (let i = 0; i < 12; i++) {
    const { x, y, z } = WRIST.clone().addScaledVector(across, away);
    away += BEAD_RADIUS * 0.7 - arm(x, y, z);
  }
  return out.multiplyScalar(away);
}

export function createBracelet() {
  const arm = armShape();
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(BEAD_RADIUS, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.3 }), BEADS);
  const place = new THREE.Matrix4();
  for (let i = 0; i < BEADS; i++) {
    const angle = FIRST_BEAD + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / BEADS)
    beads.setMatrixAt(i, place.setPosition(placeOnSkin(arm, angle)));
    beads.setColorAt(i, WOOD);
  }
  beads.position.copy(WRIST);
  beads.rotation.copy(TILT);
  let coloured = 0;
  return {
    beads,
    showFriends(count) {
      if (count === coloured) return;
      coloured = count;
      for (let i = 0; i < BEADS; i++) beads.setColorAt(i, i < count ? COLORS[i % COLORS.length] : WOOD);
      beads.instanceColor.needsUpdate = true;
    },
  };
}
