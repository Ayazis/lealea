// What you see of yourself: two hands, and the slingshot when you hold it.
import * as THREE from 'three';
import { createBracelet } from './bracelet.js';
import { GRIP, handGeometry, skinMaterial } from './hand-model.js';
import { createShirtSleeve, createPyjamaSleeve } from './sleeves.js';
import { createSlingshot } from './slingshot-model.js';

const RIGHT = 1, LEFT = -1;

// side: RIGHT or LEFT
function createHand(side, geometry, skin) {
  const hand = new THREE.Group();
  const sleeves = { clothes: createShirtSleeve(), pyjama: createPyjamaSleeve() };
  sleeves.pyjama.visible = false;
  hand.add(new THREE.Mesh(geometry, skin), sleeves.clothes, sleeves.pyjama);
  hand.scale.x = side; // a left hand is a right hand in the mirror
  hand.userData.sleeves = sleeves;
  return hand;
}

// the slingshot stands up between the thumb and the fingers
function putInFist(sling, fist) {
  sling.position.copy(GRIP);
  sling.rotation.z = Math.PI / 2;
  fist.add(sling);
}

// ---- poses: `x` is how far from the middle of the screen -------------------

// around the handle of the slingshot
function poseFist(hand, x, kick) {
  hand.position.set(x + 0.02, -0.235, -0.43 + kick * 0.05);
  hand.rotation.set(0.2, 0.3, -1.5);
}

// big strokes
function poseSwimming(hand, side, x, stroke) {
  const reach = Math.max(0, Math.sin(stroke));
  hand.position.set(side * (x * 0.6 + reach * 0.1), -0.21, -0.52 - Math.cos(stroke) * 0.07);
  hand.rotation.set(0.5, -side * reach * 0.6, -side * 0.3);
}

// arms swing when you walk; only the right hand grabs
function poseWalking(hand, side, x, stroke, { walking, kick }) {
  const wave = Math.sin(stroke);
  const swing = walking ? wave * side * 0.035 : wave * 0.004;
  const grab = side === RIGHT ? kick : 0;
  hand.position.set(side * (x - grab * 0.1), -0.215 + swing * 0.4 + grab * 0.08, -0.47 - swing - grab * 0.18);
  hand.rotation.set(0.6 - grab * 0.4, side * 0.12, -side * 0.12);
}

function strokeSpeed({ swimming, walking, speed }) {
  if (swimming) return 3.5;
  return walking ? speed * 1.9 : 1.2;
}

export function createHands(camera) {
  const skin = skinMaterial();
  const openHand = handGeometry('open');
  const right = createHand(RIGHT, openHand, skin);
  const left = createHand(LEFT, openHand, skin);
  const fist = createHand(RIGHT, handGeometry('fist'), skin);
  const { sling, swing } = createSlingshot();
  putInFist(sling, fist);
  const bracelet = createBracelet();
  camera.add(right, left, fist);
  let stroke = 0; // where the arms are in their swing
  let kick = 0; // 1 = just grabbed or shot, fades to 0

  return {
    grab() { kick = 1; },
    // `outfit`: 'clothes' or 'pyjama'; `color`: of the shirt
    wear(outfit, color) {
      for (const { userData: { sleeves } } of [right, left, fist]) {
        for (const [name, sleeve] of Object.entries(sleeves)) sleeve.visible = name === outfit;
        sleeves.clothes.userData.dye(color);
      }
      bracelet.beads.visible = outfit !== 'pyjama'; // it is under your sleeve
    },
    update(dt, { armed, swimming, speed, flying, friends }) {
      const holding = armed && !swimming;
      fist.visible = !flying && holding;
      right.visible = left.visible = !flying && !holding;
      if (flying) return;
      kick = Math.max(0, kick - dt * 4);
      const walking = speed > 0.5;
      stroke += dt * strokeSpeed({ swimming, walking, speed });
      // stay inside the screen, also in a narrow window
      const x = Math.min(0.3, camera.aspect * 0.2);

      bracelet.showFriends(friends);
      const wearer = holding ? fist : right;
      if (bracelet.beads.parent !== wearer) wearer.add(bracelet.beads);
      if (holding) {
        poseFist(fist, x, kick);
        swing(kick);
        return;
      }
      for (const [hand, side] of [[right, RIGHT], [left, LEFT]]) {
        if (swimming) poseSwimming(hand, side, x, stroke);
        else poseWalking(hand, side, x, stroke, { walking, kick });
      }
    },
  };
}
