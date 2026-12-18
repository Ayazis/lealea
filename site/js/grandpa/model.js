// What opa looks like. Like the animals, he looks towards +x.
// `legs` and `arms` are pivots that swing while he walks.
import * as THREE from 'three';
import { ball, cone, eyes, joint, part, tube } from '../animals/shapes.js';

const SKIN = '#e8b48a';
const SHIRT = '#ff7a59';
const SHORTS = '#2f6f8f';
const HAIR = '#f2f2f2';
const STRAW = '#e6c76a';

function limb(parent, x, y, z, length, radius, color) {
  const pivot = joint(parent, x, y, z);
  part(pivot, tube, color, [0, -length / 2, 0], [radius, length, radius]);
  return pivot;
}

function head(g) {
  ball(g, SKIN, [0.05, 1.62, 0], [0.16, 0.18, 0.15]);
  ball(g, SKIN, [0.2, 1.58, 0], [0.04, 0.04, 0.04]); // nose
  eyes(g, 0.17, 1.66, 0.07, 0.03);
  ball(g, HAIR, [0.12, 1.48, 0], [0.11, 0.14, 0.14]); // beard
  ball(g, HAIR, [-0.04, 1.7, 0], [0.12, 0.1, 0.17]); // hair round the back
  part(g, cone, HAIR, [0.19, 1.6, 0], [0.03, 0.14, 0.14], [0, 0, -Math.PI / 2]); // moustache
  part(g, cone, STRAW, [0.05, 1.86, 0], [0.34, 0.05, 0.34]); // hat brim
  part(g, new THREE.CylinderGeometry(0.6, 0.7, 1, 12), STRAW, [0.05, 1.93, 0], [0.2, 0.14, 0.2]);
}

export function grandpa() {
  const g = new THREE.Group();
  ball(g, SHIRT, [0, 1.2, 0], [0.2, 0.3, 0.25]); // flowery holiday shirt
  ball(g, '#ffe27a', [0.12, 1.25, 0.1], [0.05, 0.05, 0.05]);
  ball(g, '#ffffff', [0.14, 1.12, -0.12], [0.05, 0.05, 0.05]);
  head(g);
  const legs = [-1, 1].map((side) => {
    const leg = limb(g, 0, 0.82, side * 0.1, 0.8, 0.065, SKIN);
    part(leg, tube, SHORTS, [0, -0.17, 0], [0.085, 0.34, 0.085]);
    return leg;
  });
  const arms = [-1, 1].map((side) => limb(g, 0, 1.42, side * 0.27, 0.6, 0.055, SKIN));
  return { body: g, legs, arms };
}
