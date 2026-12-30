// The big rocks of a reef: an arch to swim through, towers, a stone mushroom and
// a heap of boulders. `holds` are the places on them where coral can grow.
import * as THREE from 'three';
import { shades } from '../animals/paint.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { remember } from '../remember.js';
import { COAT, clay } from '../shaping/clay.js';
import { bendy, bumpy, chain, egg, melted } from '../shaping/distance.js';

export const ROCK_HEIGHT = 4; // about; they stand on y = 0
const HOLDS = 150;

const FORMATIONS = [
  () => [ // the arch
    bendy([[-2.9, -0.8, 0], [-2.5, 1.5, 0.2], [-1.1, 3.1, 0.1], [0.9, 3.0, -0.2], [2.3, 1.5, -0.1], [2.8, -0.8, 0.1]], [1.25, 0.85, 0.72, 0.68, 0.8, 1.3]),
    egg([-3.6, 0.2, 1.1], [1.1, 0.9, 1.0]), egg([3.5, 0.1, -1.1], [1.2, 0.8, 1.1]),
  ],
  () => [ // towers
    chain([[-0.9, -0.6, 0.2], [-0.7, 1.8, 0.1], [-1.0, 3.6, 0.3]], [1.35, 0.9, 0.62], 0.4),
    chain([[1.2, -0.6, -0.6], [1.35, 1.4, -0.7], [1.1, 2.5, -0.5]], [1.15, 0.75, 0.5], 0.4),
    chain([[0.2, -0.6, 1.7], [0.3, 0.9, 1.8]], [0.95, 0.55], 0.4), egg([-2.4, 0, -0.9], [1.0, 0.7, 0.9]),
  ],
  () => [ // the mushroom
    chain([[0, -0.6, 0], [0.1, 1.2, 0], [0.0, 2.2, 0.1]], [1.4, 0.72, 0.9], 0.4), egg([0.1, 2.75, 0], [2.3, 0.72, 1.9]), egg([-0.6, 3.25, 0.4], [1.1, 0.5, 0.9]), egg([2.2, 0, 1.2], [1.0, 0.75, 0.8]),
  ],
  () => [ // boulders
    egg([0, 0.5, 0], [2.1, 1.5, 1.6]), egg([2.1, 0.2, 1.0], [1.3, 1.0, 1.2]), egg([-1.8, 0.1, 1.2], [1.4, 0.9, 1.1]), egg([-0.7, 1.7, -0.3], [1.1, 0.9, 1.0], 0.3), egg([0.9, 0, -1.7], [1.3, 0.8, 1.0]),
  ],
];

const lumps = (x, y, z) => simplex2(x * 0.75 + y * 0.5, z * 0.75 - y * 0.6) * 0.6 + simplex2(x * 1.9 - z, y * 1.9 + z * 0.8) * 0.28 + simplex2(x * 4.5 + z * 2, y * 4.5 - z * 3) * 0.12;

function paintRock(x, y, z, color, normal) {
  const [dark, light, pink, green] = PAINTS;
  color.lerpColors(dark, light, 0.5 + 0.5 * simplex2(x * 2.2 + y, z * 2.2 + y * 2.4));
  color.lerp(pink, smoothstep(0.1, 0.6, simplex2(x * 0.9 + 9, y * 0.9 + z * 0.8)) * 0.75);
  color.lerp(green, smoothstep(0.35, 0.95, normal.y + simplex2(x * 1.6, z * 1.6) * 0.4) * 0.6);
}
const PAINTS = shades('#8a7c84', '#dccabe', '#d880a8', '#94bc68');

// places spread over the rock, not on the ground and not under an overhang
function findHolds(geometry, seed) {
  const rng = mulberry32(seed);
  const { position, normal } = geometry.attributes;
  const holds = [];
  for (let tries = 0; tries < 4000 && holds.length < HOLDS; tries++) {
    const i = Math.floor(rng() * position.count);
    if (position.getY(i) < 0.12 || normal.getY(i) < -0.15) continue;
    holds.push({ at: new THREE.Vector3().fromBufferAttribute(position, i), out: new THREE.Vector3().fromBufferAttribute(normal, i) });
  }
  return holds;
}

export const reefRocks = remember(() => FORMATIONS.map((parts, i) => {
  const geometry = clay(bumpy(0.3, lumps, melted(0.55, parts())), { step: 0.2, paint: paintRock, coat: COAT.stone });
  return { geometry, holds: findHolds(geometry, i + 1) };
}));
