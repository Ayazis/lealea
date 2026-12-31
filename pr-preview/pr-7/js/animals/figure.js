// Turns a sculpted animal into something that can be put in the scene many
// times: the clay is made once, every copy only gets its own joints.
import * as THREE from 'three';
import { clayMesh, coarser } from '../shaping/clay.js';
import { mergeShapes } from '../shaping/merge.js';
import { joint } from './shapes.js';

const FAR = 13; // metres: from here on a simpler version will do (further for something huge)
const SIMPLER = 2.4; // times coarser

// `sculpt()` gives { body: [shapes], legs: [{ at, shapes }], ... }: the body, and every
// other name is a list of parts that hang on a joint at `at`
export function figure(sculpt, { far = FAR } = {}) {
  let parts = null;
  return () => {
    parts ??= merged(sculpt(), coarser(SIMPLER, sculpt));
    const animal = { body: new THREE.Group() };
    for (const [name, joints] of parts) {
      if (name === 'body') { animal.body.add(nearAndFar(joints[0], far)); continue; }
      animal[name] = joints.map((part) => {
        const pivot = joint(animal.body, ...part.at);
        pivot.add(nearAndFar(part, far));
        return pivot;
      });
    }
    return animal;
  };
}

// one geometry for each joint, both to see from close by and from far away
function merged(fine, simple) {
  return Object.entries(fine).map(([name, value]) => {
    if (name === 'body') return [name, [{ near: mergeShapes(value), far: mergeShapes(simple.body) }]];
    return [name, value.map(({ at, shapes }, i) => ({ at, near: mergeShapes(shapes), far: mergeShapes(simple[name][i].shapes) }))];
  });
}

function nearAndFar({ near, far }, distance) {
  const both = new THREE.LOD();
  return both.addLevel(clayMesh(near), 0).addLevel(clayMesh(far), distance);
}

// four legs: front right, front left, back right, back left. `leg(side, front)` gives its shapes
export const fourLegs = ({ front, back, y, z }, leg) => [front, back].flatMap((x) => [1, -1].map((side) => ({ at: [x, y, z * side], shapes: leg(side, x === front) })));
