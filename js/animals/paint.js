// Little helpers to paint animals: patches of colour with soft edges.
import * as THREE from 'three';
import { smoothstep } from '../noise.js';

export const shades = (...values) => values.map((value) => new THREE.Color(value));

// 1 within `radius` of the spot, fading to 0 over `soft` metres; the same left and right
export const spot = ([sx, sy, sz], radius, soft = 0.02) => (x, y, z) =>
  1 - smoothstep(radius, radius + soft, Math.hypot(x - sx, y - sy, Math.abs(z) - sz));

export const anyOf = (...spots) => (x, y, z) => Math.max(...spots.map((each) => each(x, y, z)));
