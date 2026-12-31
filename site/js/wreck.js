// What the sea washed up on the beach after the ship sank.
import * as THREE from 'three';
import { rand } from './noise.js';
import { glue } from './glue.js';
import { heightAt } from './world.js';
import { ball, cone, joint, part, tube } from './animals/shapes.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const ring = new THREE.TorusGeometry(0.4, 0.1, 8, 16);
const WOOD = '#7a5230';
const DARK_WOOD = '#5a3b20';
const SINK = 0.12; // metres the pieces sit in the sand

function placeOnBeach(scene, { x, z }, yaw) {
  const piece = joint(scene, x, heightAt(x, z) - SINK, z);
  piece.rotation.y = yaw;
  return piece;
}

// the broken side of the ship: ribs of different heights, a bent mast and a ragged sail
function hull(parent) {
  part(parent, box, DARK_WOOD, [0, 0.12, 0], [4.6, 0.24, 1.4]);
  [1.4, 0.8, 1.7, 1.0, 0.5, 1.2].forEach((height, i) => {
    for (const side of [-1, 1]) {
      part(parent, box, WOOD, [-1.9 + i * 0.76, height / 2, side * 0.62], [0.14, height, 0.1], [side * 0.35, 0, 0]);
    }
  });
  part(parent, box, WOOD, [-0.4, 0.55, -0.82], [3.2, 0.16, 0.06], [-0.35, 0, 0]);
  part(parent, tube, DARK_WOOD, [0.9, 1.7, 0], [0.07, 3.4, 0.07], [0, 0, 0.45]);
  part(parent, box, '#efe6cc', [1.4, 2.0, 0.1], [1.3, 1.1, 0.03], [0, 0.1, 0.45]);
}

function barrel(parent) {
  part(parent, tube, WOOD, [0, 0.45, 0], [0.4, 0.9, 0.4]);
  for (const y of [0.2, 0.7]) part(parent, tube, '#3a3a40', [0, y, 0], [0.42, 0.08, 0.42]);
}

function lifeRing(parent) {
  part(parent, ring, '#e8312f', [0, 0.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    part(parent, box, '#ffffff', [Math.cos(angle) * 0.4, 0.13, Math.sin(angle) * 0.4], [0.2, 0.2, 0.2], [0, -angle, 0]);
  }
}

function plank(parent) {
  part(parent, box, WOOD, [0, 0.06, 0], [rand(1.2, 2.4), 0.08, rand(0.18, 0.3)]);
}

// a surprise: a rubber duck survived the shipwreck
function duck(parent) {
  ball(parent, '#ffd21e', [0, 0.14, 0], [0.16, 0.12, 0.12]);
  ball(parent, '#ffd21e', [0.13, 0.28, 0], [0.08, 0.08, 0.08]);
  part(parent, cone, '#f58a1f', [0.22, 0.27, 0], [0.04, 0.09, 0.04], [0, 0, -Math.PI / 2]);
}

// `places` comes from createPlaces: beach(along, inland) is a spot on the beach
export function createWreck(scene, { beach, angle }) {
  const alongBeach = Math.atan2(-Math.cos(angle), -Math.sin(angle)); // so the hull lies parallel to the shore
  const pieces = [
    [hull, beach(6, 1.5), alongBeach + 0.15],
    [barrel, beach(1, 3), 0],
    [barrel, beach(-5, 1), 0],
    [lifeRing, beach(3, 1.5), 0],
    [duck, beach(-1, 3), 1],
    [plank, beach(-8, 0.5), alongBeach + 0.3],
    [plank, beach(4, 0), alongBeach - 0.4],
    [plank, beach(10, 2), alongBeach + 1],
  ];
  const wreck = new THREE.Group();
  for (const [build, spot, yaw] of pieces) build(placeOnBeach(wreck, spot, yaw));
  scene.add(glue(wreck));
}
