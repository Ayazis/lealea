// The ground of the moon (and of Mars): fine dust, little pits with bright rims, and pebbles.
import * as THREE from 'three';
import { VALUE_NOISE } from '../shader-noise.js';

const PARS = /* glsl */`
  #include <common>
  varying vec3 vSpot;
  ${VALUE_NOISE}
  // one round pit in every cell of a grid, each with its own size and place
  float pits(vec2 p) {
    vec2 cell = floor(p), inside = fract(p);
    float size = 0.08 + 0.2 * valueHash(cell + 3.0); // small enough to fit in its cell
    vec2 middle = 0.4 + 0.2 * vec2(valueHash(cell), valueHash(cell + 9.0));
    float d = distance(inside, middle) / size;
    return (smoothstep(0.55, 0.95, d) - 1.0) + 0.45 * smoothstep(0.7, 0.98, d) * (1.0 - smoothstep(1.0, 1.35, d));
  }
  float dustHeight(vec2 p) {
    return pits(p * 0.22) * 0.32 + pits(p * 0.61 + 5.3) * 0.13 + pits(p * 1.9 + 1.7) * 0.035
         + valueNoise(p * 1.4) * 0.09 + valueNoise(p * 7.0) * 0.02 + valueNoise(p * 24.0) * 0.006;
  }
`;
const COLOR = /* glsl */`
  #include <color_fragment>
  float dust = dustHeight(vSpot.xz);
  diffuseColor.rgb *= 0.78 + 0.35 * valueNoise(vSpot.xz * 0.05) + 0.12 * valueNoise(vSpot.xz * 31.0) + dust * 0.35;
`;
const BUMPS = /* glsl */`
  #include <normal_fragment_maps>
  {
    vec3 alongX = dFdx(vViewPosition), alongY = dFdy(vViewPosition);
    vec3 r1 = cross(alongY, normal), r2 = cross(normal, alongX);
    float area = dot(alongX, r1);
    float strength = 1.0 - smoothstep(30.0, 110.0, length(vViewPosition));
    normal = normalize(abs(area) * normal + sign(area) * (dFdx(dust) * r1 + dFdy(dust) * r2) * strength);
  }
`;

export function createDustMaterial(color = '#b9b6b2') {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', PARS)
      .replace('#include <color_fragment>', COLOR)
      .replace('#include <normal_fragment_maps>', BUMPS);
  };
  return material;
}
