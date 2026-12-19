// What you see of yourself: two hands, and the slingshot when you hold it.
import * as THREE from 'three';
import { matte } from '../materials.js';

const RIGHT = 1, LEFT = -1;
const FORWARD = -Math.PI / 2; // capsules stand upright; this tilts them to point forward

function createSling() {
  const sling = new THREE.Group();
  const stick = (color, x, y, length, lean) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, length, 6), matte(color));
    mesh.position.set(x, y, 0);
    mesh.rotation.z = lean;
    sling.add(mesh);
  };
  const wood = '#7a4a24', elastic = '#d8262b';
  stick(wood, 0, -0.07, 0.14, 0);
  stick(wood, -0.035, 0.035, 0.11, 0.6);
  stick(wood, 0.035, 0.035, 0.11, -0.6);
  stick(elastic, 0, 0.075, 0.13, Math.PI / 2);
  return sling;
}

// side: RIGHT or LEFT
function createHand(side, skin, sleeve) {
  const hand = new THREE.Group();
  const capsule = (material, radius, length, [x, y, z], lift = 0, lean = 0) => {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 10), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(FORWARD + lift, 0, lean);
    hand.add(mesh);
    return mesh;
  };
  const palm = capsule(skin, 0.032, 0.03, [0, 0, 0]);
  palm.scale.set(1.25, 1, 0.65);
  for (let i = 0; i < 4; i++) capsule(skin, 0.0095, 0.045, [(i - 1.5) * 0.021, 0.004, -0.07], 0.15); // fingers
  capsule(skin, 0.011, 0.035, [-0.048 * side, 0, -0.022], 0, -0.7 * side); // thumb
  capsule(skin, 0.027, 0.1, [0.012 * side, -0.012, 0.1], 0.2); // wrist
  capsule(sleeve, 0.038, 0.16, [0.035 * side, -0.052, 0.24], 0.3);
  return hand;
}

// ---- poses: `x` is how far from the middle of the screen -------------------

// around the handle of the slingshot
function poseFist(hand, x, kick) {
  hand.position.set(x + 0.005, -0.285, -0.47 + kick * 0.08);
  hand.rotation.set(0.35, 0.15, -1.2);
}

// big strokes
function poseSwimming(hand, side, x, stroke) {
  const reach = Math.max(0, Math.sin(stroke));
  hand.position.set(side * (x * 0.6 + reach * 0.1), -0.2, -0.52 - Math.cos(stroke) * 0.07);
  hand.rotation.set(0.1, -side * reach * 0.6, -side * 0.3);
}

// arms swing when you walk; only the right hand grabs
function poseWalking(hand, side, x, stroke, { walking, kick }) {
  const wave = Math.sin(stroke);
  const swing = walking ? wave * side * 0.035 : wave * 0.004;
  const grab = side === RIGHT ? kick : 0;
  hand.position.set(side * (x - grab * 0.1), -0.23 + swing * 0.4 + grab * 0.08, -0.5 - swing - grab * 0.18);
  hand.rotation.set(0.25, side * 0.15, -side * 0.25);
}

function strokeSpeed({ swimming, walking, speed }) {
  if (swimming) return 3.5;
  return walking ? speed * 1.9 : 1.2;
}

export function createHands(camera) {
  const skin = matte('#e8b08a'), sleeve = matte('#2f9e8f');
  const sling = createSling();
  const right = createHand(RIGHT, skin, sleeve);
  const left = createHand(LEFT, skin, sleeve);
  camera.add(sling, right, left);
  let stroke = 0; // where the arms are in their swing
  let kick = 0; // 1 = just grabbed or shot, fades to 0

  return {
    grab() { kick = 1; },
    update(dt, { armed, swimming, speed, flying }) {
      right.visible = !flying;
      if (flying) { sling.visible = false; left.visible = false; return; }
      kick = Math.max(0, kick - dt * 4);
      const walking = speed > 0.5;
      stroke += dt * strokeSpeed({ swimming, walking, speed });
      // stay inside the screen, also in a narrow window
      const x = Math.min(0.3, camera.aspect * 0.2);

      const holding = armed && !swimming;
      sling.visible = holding;
      left.visible = !holding;
      if (holding) {
        sling.position.set(x, -0.19, -0.5 + kick * 0.08);
        poseFist(right, x, kick);
        return;
      }
      for (const [hand, side] of [[right, RIGHT], [left, LEFT]]) {
        if (swimming) poseSwimming(hand, side, x, stroke);
        else poseWalking(hand, side, x, stroke, { walking, kick });
      }
    },
  };
}
