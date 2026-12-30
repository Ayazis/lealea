// The wings you see at your sides while you fly.
import * as THREE from 'three';
import { createFeatherMaterial } from './wings/feather-material.js';
import { DETAIL, FeatherCollector, WRIST, addArm, addHand } from './wings/wing-shape.js';

const SHOULDER = { x: 0.27, y: -0.17, z: -0.6 };
const SIZE = 0.5;
const TILT = 0.42; // the top of the wing turns towards you, so you can see it
const FLAP_ANGLE = 0.38;
const FLAP_SPEED = 7;
const HAND_DELAY = 0.9; // the hand follows the arm, like a real bird's
const UNFOLD_SECONDS = 0.6;
const FEATHER_BEND = 0.1; // metres

const color = (value) => new THREE.Color(value);
const LOOK = {
  long: [color('#ffffff'), color('#8cc8ff')],
  middle: [color('#ffffff'), color('#d3ebff')],
  short: [color('#ffffff'), color('#fffaf0')],
};

function geometryOf(addPart) {
  const feathers = new FeatherCollector(DETAIL.fine);
  addPart(feathers, LOOK);
  return feathers.build();
}

// side: 1 = right, -1 = left (the same wing in the mirror)
function createWing(side, armGeometry, handGeometry, material) {
  const mirror = new THREE.Group();
  mirror.scale.x = side;
  const arm = new THREE.Mesh(armGeometry, material);
  arm.position.set(0, SHOULDER.y, SHOULDER.z);
  arm.scale.setScalar(SIZE);
  const hand = new THREE.Mesh(handGeometry, material);
  hand.position.copy(WRIST);
  arm.add(hand);
  mirror.add(arm);
  return { mirror, arm, hand };
}

export function createWings(camera) {
  const { material, bend } = createFeatherMaterial();
  const armGeometry = geometryOf(addArm), handGeometry = geometryOf(addHand);
  const both = [1, -1].map((side) => createWing(side, armGeometry, handGeometry, material));
  const wings = new THREE.Group();
  wings.add(...both.map(({ mirror }) => mirror));
  wings.visible = false;
  camera.add(wings);
  let flap = 0;
  let open = 0; // 0 = folded, 1 = spread out

  return {
    update(dt, { flying, climbing }) {
      wings.visible = flying;
      if (!flying) { open = 0; return; }
      open = Math.min(1, open + dt / UNFOLD_SECONDS);
      flap += dt * FLAP_SPEED * (climbing ? 1.6 : 1);
      const shoulderX = Math.min(SHOULDER.x, camera.aspect * 0.24); // stay inside a narrow screen
      const folded = (1 - open) ** 2;
      for (const { arm, hand } of both) {
        arm.position.x = shoulderX;
        arm.rotation.set(TILT, -folded * 0.9, Math.sin(flap) * FLAP_ANGLE + 0.1);
        hand.rotation.set(0, -folded * 1.6, Math.sin(flap - HAND_DELAY) * FLAP_ANGLE * 0.8);
      }
      bend.value = -Math.cos(flap - HAND_DELAY) * FEATHER_BEND; // the air pushes them the other way
    },
  };
}
