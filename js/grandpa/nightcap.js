// Opa's nightcap: striped, with a pompon. He wears it over his straw hat.
import * as THREE from 'three';
import { COAT, clay, clayMesh } from '../shaping/clay.js';
import { bendy, egg } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';

const STRIPES = 46;

export function createNightcap() {
  const cap = bendy([[0.012, 1.8, 0], [-0.01, 1.93, 0], [-0.09, 2.06, 0.03], [-0.22, 2.06, 0.08], [-0.31, 1.93, 0.11]], [0.15, 0.135, 0.09, 0.055, 0.025]);
  const nightcap = clayMesh(mergeShapes([
    clay(cap, { step: 0.018, paint: (x, y, z, color) => color.set(Math.sin((y - x) * STRIPES) > 0 ? '#5a7fd8' : '#f7f4ea'), coat: COAT.cloth }),
    clay(egg([-0.33, 1.88, 0.115], [0.055, 0.055, 0.055]), { step: 0.016, paint: '#ffffff', coat: COAT.fur }),
  ]));
  nightcap.visible = false;
  return nightcap;
}
