// What a hand looks like: a right hand, flat with the fingers pointing to -z and
// the back of the hand up. (A left hand is the same one in the mirror.)
import * as THREE from 'three';
import { remember } from '../remember.js';
import { mergeShapes } from '../shaping/merge.js';
import { chain, melted, roundStick, together } from '../shaping/distance.js';
import { surfaceOf } from '../shaping/surface.js';

const STEP = 0.0032; // metres between the points of the mesh
const FINGER_RADII = [0.0098, 0.0092, 0.0085, 0.0074]; // from the knuckle to the tip
const THUMB_RADII = [0.0155, 0.0108, 0.0088];
const SKIN = new THREE.Color('#e9b08c');
const BLUSH = new THREE.Color('#e58e74');
const NAIL = new THREE.Color('#f3b9a4');

const KNUCKLES = [[-0.03, 0.001, -0.043], [-0.0102, 0.003, -0.048], [0.0098, 0.002, -0.045], [0.0285, -0.001, -0.036]];
const FINGER_LENGTHS = [0.06, 0.067, 0.061, 0.047];
const JOINTS = [0.45, 0.3, 0.25]; // how a finger is divided

// Each pose says how far every joint of a finger bends down, and where the thumb goes.
const POSES = {
  open: {
    bends: [0.12, 0.3, 0.2], spread: 0.09,
    thumb: [[-0.02, -0.007, 0.016], [-0.046, -0.012, -0.008], [-0.058, -0.013, -0.036]],
    thumbNail: [-0.45, 0.9, 0],
  },
  // around a stick that lies across the palm (see GRIP)
  fist: {
    bends: [0.62, 1.45, 1.15], spread: 0,
    thumb: [[-0.022, -0.012, 0.012], [-0.043, -0.032, -0.006], [-0.041, -0.052, -0.034]],
    thumbNail: [-0.5, -0.8, 0],
  },
};
export const GRIP = new THREE.Vector3(0, -0.026, -0.043); // the middle of the stick in a fist

function fingerPoints(finger, { bends, spread }) {
  const points = [KNUCKLES[finger]];
  const aside = (finger - 1.4) * spread;
  let bend = 0;
  JOINTS.forEach((share, i) => {
    const [x, y, z] = points[i];
    const length = FINGER_LENGTHS[finger] * share;
    bend += bends[i];
    points.push([x + Math.sin(aside) * Math.cos(bend) * length, y - Math.sin(bend) * length, z - Math.cos(aside) * Math.cos(bend) * length]);
  });
  return points;
}

function palmShape() {
  const wrist = [-0.012, 0, 0.012].map((x) => [x, -0.004, 0.036]);
  return melted(0.014, [
    ...KNUCKLES.map(([x, y, z], i) => roundStick(wrist[Math.min(2, i)], [x, y - 0.003, z + 0.004], 0.0165, 0.0118)),
    roundStick([0.024, -0.008, 0.02], [0.027, -0.007, -0.02], 0.013), // the soft side under the little finger
  ]);
}

const ONLY_ARM = 0.08; // from here on the fingers and the palm are too far away to matter
const WRIST_HALF = 0.0095; // the wrist is wider than it is thick
export const ELBOW = [0.05, -0.075, 0.36];
export function armShape() {
  return melted(0.02, [-1, 1].map((side) => roundStick([side * WRIST_HALF, -0.004, 0.045], [ELBOW[0] + side * 0.006, ELBOW[1], ELBOW[2]], 0.0185, 0.043)));
}

// a bit redder at the knuckles and the finger tips
function skinPainter(redSpots) {
  return (x, y, z, color) => {
    let red = 0;
    for (const [sx, sy, sz, strength] of redSpots) {
      const away = Math.hypot(x - sx, y - sy, z - sz) / 0.0135;
      if (away < 1) red = Math.max(red, strength * (1 - away * away));
    }
    color.lerpColors(SKIN, BLUSH, red);
  };
}

// a nail on top of the last bone of a finger
function nail(from, to, radius, topside) {
  const ROWS = 8, COLUMNS = 8, WIDEST = 0.92; // radians to each side
  const start = new THREE.Vector3(...from), along = new THREE.Vector3(...to).sub(start);
  const length = along.length();
  along.normalize();
  const up = topside.clone().addScaledVector(along, -topside.dot(along)).normalize();
  const aside = new THREE.Vector3().crossVectors(along, up);
  const positions = [], normals = [], indices = [];
  for (let row = 0; row <= ROWS; row++) for (let column = 0; column <= COLUMNS; column++) {
    const v = (row / ROWS) * 2 - 1, u = (column / COLUMNS) * 2 - 1;
    const angle = u * WIDEST * (1 - Math.abs(v) ** 4) ** 0.5;
    const middle = length + 0.0005 + v * 0.0058;
    const out = up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(aside, Math.sin(angle));
    const edge = Math.max(Math.abs(u), Math.abs(v)) ** 6;
    const point = start.clone().addScaledVector(along, middle).addScaledVector(out, radius + 0.0011 - edge * 0.0009);
    positions.push(point.x, point.y, point.z);
    normals.push(out.x, out.y, out.z);
    if (row === ROWS || column === COLUMNS) continue;
    const a = row * (COLUMNS + 1) + column, b = a + COLUMNS + 1;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(positions.map((_, i) => NAIL.toArray()[i % 3]), 3));
  geometry.setIndex(indices);
  return geometry;
}

const ACROSS = new THREE.Vector3(1, 0, 0);
function fingerNail(points) {
  const [from, to] = points.slice(-2);
  const along = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  return nail(from, to, FINGER_RADII[3], ACROSS.clone().cross(along));
}

// `name`: 'open' or 'fist'
export const handGeometry = remember((name) => {
  const pose = POSES[name];
  const fingers = KNUCKLES.map((_, finger) => fingerPoints(finger, pose));
  const fingerShapes = fingers.map((points) => chain(points, FINGER_RADII, 0.003));
  const thumb = chain(pose.thumb, THUMB_RADII, 0.008);
  const base = melted(0.012, [palmShape(), armShape()]);
  const whole = melted(0.01, [base, together(fingerShapes), thumb]);
  const onlyArm = armShape();
  const hand = (x, y, z) => (z > ONLY_ARM ? onlyArm(x, y, z) : whole(x, y, z)); // (saves a lot of work)

  const redSpots = [
    ...fingers.flatMap(([knuckle, middle, , tip]) => [[...knuckle, 0.45], [...middle, 0.4], [...tip, 0.6]]),
    [...pose.thumb[1], 0.4], [...pose.thumb[2], 0.6],
  ];
  const skin = surfaceOf(hand, {
    min: [-0.08, -0.13, -0.13], max: [0.11, 0.03, 0.34], step: STEP, colorAt: skinPainter(redSpots),
  });
  const thumbNail = nail(pose.thumb[1], pose.thumb[2], THUMB_RADII[2], new THREE.Vector3(...pose.thumbNail));
  return mergeShapes([skin, ...fingers.map(fingerNail), thumbNail]);
});

// Light goes a little way into skin: the edge of the shade is warm, not grey.
const WARM_SHADE = /* glsl */`
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    float facing = dot(normal, directionalLights[0].direction);
    float edge = smoothstep(-0.35, 0.05, facing) * (1.0 - smoothstep(0.05, 0.5, facing));
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * vec3(0.075, 0.022, 0.012) * edge;
  #endif`;

export const skinMaterial = remember(() => {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', WARM_SHADE);
  };
  return material;
});
