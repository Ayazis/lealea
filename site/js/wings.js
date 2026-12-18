// The wings you see at your sides while you fly.
import * as THREE from 'three';
import { matte } from './materials.js';

const FEATHERS = 7;
const SHOULDER = { x: 0.22, y: -0.04, z: -0.4 };
const FLAP_ANGLE = 0.55;
const FLAP_SPEED = 7;

function createWing(side) {
  const pivot = new THREE.Group();
  pivot.position.set(SHOULDER.x * side, SHOULDER.y, SHOULDER.z);
  const white = matte('#ffffff'), tip = matte('#cfe6ff');
  for (let i = 0; i < FEATHERS; i++) {
    const length = 0.55 + i * 0.07;
    const feather = new THREE.Mesh(new THREE.BoxGeometry(length, 0.012, 0.09), i % 2 ? white : tip);
    feather.position.x = side * length / 2; // so it turns around its root
    const root = new THREE.Group();
    root.position.z = i * 0.085;
    root.rotation.y = -side * i * 0.14; // the feathers fan out backwards
    root.add(feather);
    pivot.add(root);
  }
  return pivot;
}

export function createWings(camera) {
  const wings = new THREE.Group();
  const left = createWing(-1), right = createWing(1);
  wings.add(left, right);
  wings.visible = false;
  camera.add(wings);
  let flap = 0;
  return {
    update(dt, { flying, climbing }) {
      wings.visible = flying;
      if (!flying) return;
      flap += dt * FLAP_SPEED * (climbing ? 1.6 : 1);
      const angle = Math.sin(flap) * FLAP_ANGLE - 0.2;
      right.rotation.z = angle;
      left.rotation.z = -angle;
    },
  };
}
