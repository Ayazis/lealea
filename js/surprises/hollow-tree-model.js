// The old hollow tree: a thick trunk with a hole in it, roots like fingers, and
// an owl that lives inside.
import * as THREE from 'three';
import { figure } from '../animals/figure.js';
import { shades } from '../animals/paint.js';
import { textSprite } from '../animals/text-sprite.js';
import { leafMaterials } from '../nature/leaf-material.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { COAT, clay, clayMesh, eyes } from '../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, hollowed, melted, mirrored, roundStick } from '../shaping/distance.js';
import { makeLeafy } from '../tree-models.js';

const CROWN_SEED = 9;
const CROWN_SIZE = 1.6;
const CROWN_HEIGHT = 5.4; // metres: the middle of the lowest bunch of leaves
export const HOLE = { x: 0.72, y: 1.5 }; // the hole looks towards +x

function trunk() {
  const [bark, dark, moss, inside] = shades('#7d6448', '#4a3826', '#6f8f3e', '#1c120b');
  const roots = Array.from({ length: 7 }, (_, i) => {
    const turn = (i / 7) * Math.PI * 2 + 0.45, long = 1.35 + (i % 3) * 0.25;
    return bendy([[Math.cos(turn) * 0.45, 0.75, Math.sin(turn) * 0.45], [Math.cos(turn) * 0.95, 0.16, Math.sin(turn) * 0.95], [Math.cos(turn) * long, -0.2, Math.sin(turn) * long]], [0.3, 0.22, 0.1]);
  });
  const branches = [[1.5, 5.4, 0.5], [-1.3, 5.5, 0.9], [0.1, 5.7, -1.6]].map((end) => chain([[0, 3.9, 0], end], [0.42, 0.14]));
  const ridges = (x, y, z) => Math.sin(Math.atan2(z, x) * 13 + simplex2(y * 0.8, 3) * 3) * 0.6 + simplex2(x * 5, y * 1.6 + z * 5) * 0.4;
  const wood = bumpy(0.05, ridges, melted(0.3, [chain([[0, -0.2, 0], [0.05, 2, 0], [0, 4.2, 0]], [0.98, 0.8, 0.56], 0.2), ...roots, ...branches]));
  const hole = melted(0.1, [egg([HOLE.x, HOLE.y, 0], [0.62, 0.44, 0.33]), egg([0.2, HOLE.y, 0], [0.42, 0.52, 0.42])]);
  const paint = (x, y, z, color, normal) => {
    color.lerpColors(bark, dark, smoothstep(-0.5, 0.9, ridges(x, y, z)));
    color.lerp(moss, smoothstep(0.1, 0.7, normal.y + simplex2(x * 2, z * 2 + y) * 0.4) * smoothstep(1.6, 0.4, y));
    color.lerp(inside, smoothstep(0.02, -0.06, hole(x, y, z) - 0.03));
  };
  return clayMesh(clay(hollowed(wood, hole), { step: 0.075, paint, coat: COAT.fur }));
}

const owl = figure(() => {
  const [brown, pale, dark] = shades('#9a7650', '#efe0c2', '#5c432c');
  const face = (y, z) => smoothstep(0.1, 0.075, Math.hypot(y - 0.29, Math.abs(z) - 0.06));
  const paint = (x, y, z, color) => {
    color.copy(brown).lerp(dark, smoothstep(0.2, 0.7, simplex2(x * 16, y * 22 + z * 12)) * 0.6);
    if (x > 0) color.lerp(pale, Math.max(face(y, z), smoothstep(0.17, 0.1, y) * 0.8));
  };
  const shape = melted(0.05, [egg([0, 0.13, 0], [0.13, 0.17, 0.14]), egg([0.02, 0.3, 0], [0.12, 0.11, 0.135]), mirrored(roundStick([0.02, 0.37, 0.08], [0, 0.45, 0.115], 0.03, 0.008))]);
  return {
    body: [
      clay(shape, { step: 0.022, paint }), clay(flattened(1, 0.8, 0.265, roundStick([0.12, 0.27, 0], [0.165, 0.245, 0], 0.018, 0.006)), { step: 0.009, paint: '#f0a830', coat: 0.3 }),
      ...eyes([0.115, 0.3, 0.058], 0.04, [1, 0, 0.2], { iris: '#ffc21e', white: '#fff4cf' }),
    ],
  };
});

export function createHollowTreeModel() {
  const group = new THREE.Group();
  const { material, shadow } = leafMaterials();
  const leaves = makeLeafy(mulberry32(CROWN_SEED), false, false);
  const crown = new THREE.Mesh(leaves, material);
  crown.scale.setScalar(CROWN_SIZE);
  crown.position.y = CROWN_HEIGHT - CROWN_SIZE * Math.min(...leaves.userData.bunches.map(({ middle }) => middle.y));
  crown.customDepthMaterial = shadow;
  crown.castShadow = crown.receiveShadow = true;

  const bird = owl().body;
  const paper = textSprite('📜', 0.26, false);
  paper.position.set(HOLE.x + 0.22, HOLE.y - 0.3, 0.24);
  group.add(trunk(), crown, bird, paper);
  return {
    group,
    // `out`: 0 = deep inside, 1 = looking out of the hole
    peek(out) { bird.position.set(0.25 + out * 0.42, HOLE.y - 0.4 + out * 0.1, -0.05); },
    set hasNote(yes) { paper.visible = yes; },
  };
}
