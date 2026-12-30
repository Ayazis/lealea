// What opa looks like. Like the animals, he looks towards +x.
// `legs` and `arms` are pivots that swing while he walks.
import * as THREE from 'three';
import { joint } from '../animals/shapes.js';
import { ELBOW, handGeometry, skinMaterial } from '../hunting/hand-model.js';
import { simplex2 } from '../noise.js';
import { COAT, clay, clayMesh, painted } from '../shaping/clay.js';
import { bumpy, chain, egg, melted } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';
import { SHORTS, clothesParts, paintShirt } from './clothes.js';
import { SKIN, headGeometry } from './head.js';

const HIP = { y: 0.82, z: 0.095 };
const SHOULDER = { y: 1.385, z: 0.19 };
const HAND_SIZE = 1.42; // a grown-up's hands are bigger than yours
const SOCK = ['#f4f1e8', '#d8402f'];

// one arm hangs from its shoulder: the sleeve, and out of it your own hand model, but bigger
function addArm(body, side) {
  const arm = joint(body, 0, SHOULDER.y, side * SHOULDER.z);
  const sleeve = bumpy(0.004, (x, y, z) => simplex2(y * 20, x * 12 + z * 12), chain([[0, 0, 0], [-0.004, -0.1, side * 0.035], [-0.004, -0.2, side * 0.06]], [0.068, 0.078, 0.092], 0.03));
  arm.add(clayMesh(clay(sleeve, { step: 0.013, paint: paintShirt, coat: COAT.cloth })));

  const hand = new THREE.Mesh(handGeometry('open'), skinMaterial());
  // fingers down, thumb to the front and the back of the hand outside; the left one is a mirror image
  hand.scale.set(side * HAND_SIZE, HAND_SIZE, HAND_SIZE);
  hand.rotation.set(-Math.PI / 2, 0, side > 0 ? Math.PI : 0);
  const [x, y, z] = ELBOW.map((v) => v * HAND_SIZE);
  hand.position.set(x - 0.005, -z - 0.09, side * (0.05 - y));
  hand.castShadow = true;
  arm.add(hand);
  return arm;
}

function paintSock(x, y, z, color) {
  if (x > 0.115 && y < -0.775 && z > 0.02) return color.set(SKIN); // a hole, and his big toe
  return color.set(SOCK[Math.floor((y + 1) * 34) % 2]);
}

// Surprise: the sea took his slippers, and one sock.
function addLeg(body, side) {
  const leg = joint(body, 0, HIP.y, side * HIP.z);
  const shin = melted(0.03, [
    chain([[0.005, -0.3, 0], [0.018, -0.41, 0], [-0.012, -0.55, 0], [-0.012, -0.74, 0]], [0.062, 0.054, 0.056, 0.036], 0.03),
    egg([-0.035, -0.785, 0], [0.042, 0.035, 0.036]),
    chain([[-0.01, -0.775, 0], [0.08, -0.79, 0.004 * side], [0.12, -0.796, 0.004 * side]], [0.034, 0.032, 0.026], 0.03),
    ...[0, 1, 2, 3, 4].map((toe) => egg([0.148 - toe * 0.008, -0.8, side * (toe * 0.0145 - 0.026)], [0.018, 0.014 - toe * 0.001, 0.0085])),
  ]);
  const withSock = side > 0;
  const paintLeg = (x, y, z, color) => (withSock && y < -0.6 ? paintSock(x, y, z, color) : color.set(SKIN));
  const trouser = bumpy(0.004, (x, y, z) => simplex2(y * 14, x * 14 + z * 9), chain([[0, -0.02, 0], [0.006, -0.33, 0.004 * side]], [0.098, 0.092]));
  const hem = new THREE.TorusGeometry(0.089, 0.0085, 6, 28).rotateX(Math.PI / 2).translate(0.006, -0.372, 0.004 * side);
  leg.add(clayMesh(mergeShapes([
    clay(shin, { step: 0.01, paint: paintLeg, coat: (x, y) => (withSock && y < -0.6 ? COAT.fur : COAT.skin) }),
    clay(trouser, { step: 0.02, paint: SHORTS, coat: COAT.cloth }),
    painted(hem, '#245572', COAT.cloth),
  ])));
  return leg;
}

export function grandpa() {
  const body = new THREE.Group();
  body.add(clayMesh(mergeShapes([...clothesParts(), headGeometry()])));
  return { body, legs: [-1, 1].map((side) => addLeg(body, side)), arms: [-1, 1].map((side) => addArm(body, side)) };
}
