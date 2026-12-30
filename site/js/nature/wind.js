// The wind that moves every leaf and blade of grass, and the clock for
// everything in a shader that moves by itself.
import * as THREE from 'three';

// shared by all materials: change the value once and everything follows
export const windUniforms = {
  uTime: { value: 0 },
  uWalker: { value: new THREE.Vector3() }, // the player's feet: grass bends away from them
};

export const advanceWind = (dt, walker) => {
  windUniforms.uTime.value += dt;
  windUniforms.uWalker.value.copy(walker);
};

export const WIND = /* glsl */`
  uniform float uTime;
  uniform vec3 uWalker;
  // which way the wind pushes at a spot: slow gusts that travel over the island, with a flutter on top
  vec2 windAt(vec2 spot) {
    float gust = sin(spot.x * 0.05 + uTime * 0.9) + sin(spot.y * 0.07 - uTime * 0.6 + 1.7);
    float flutter = sin(uTime * 3.1 + spot.x * 1.3 + spot.y * 0.9);
    return vec2(0.8, 0.45) * (0.45 + 0.3 * gust) + vec2(0.18, -0.22) * flutter;
  }
`;
