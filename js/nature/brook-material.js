// The water of the little streams: clear at the sides, with streaks and bits of
// foam that flow down. The ribbon's uv: x = across (0..1), y = along the stream.
import * as THREE from 'three';
import { VALUE_NOISE } from '../shader-noise.js';
import { windUniforms } from './wind.js';

const FLOW = /* glsl */`
  #include <color_fragment>
  {
    float side = abs(vFlow.x - 0.5) * 2.0;
    vec2 p = vec2(vFlow.x * 1.3, vFlow.y * 2.0 - uTime * 1.5);
    float ragged = side + (valueNoise(vec2(vFlow.x * 2.0, vFlow.y * 3.0)) - 0.5) * 0.5;
    float streaks = valueNoise(vec2(p.x * 7.0, p.y * 0.8)) * 0.6 + valueNoise(vec2(p.x * 15.0, p.y * 1.9)) * 0.4;
    float foam = smoothstep(0.66, 0.85, streaks) * 0.55 + smoothstep(0.55, 0.95, ragged) * smoothstep(0.4, 0.7, valueNoise(p * vec2(6.0, 3.0))) * 0.6;
    diffuseColor.rgb = mix(vec3(0.02, 0.25, 0.32), vec3(0.09, 0.5, 0.52), smoothstep(0.1, 0.9, side) * 0.7 + streaks * 0.3);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.97, 1.0), foam);
    diffuseColor.a = mix(0.72, 0.95, foam) * (1.0 - smoothstep(0.72, 1.0, ragged));
    ripple = streaks * 0.05;
  }
`;
const RIPPLES = /* glsl */`
  #include <normal_fragment_maps>
  normal = normalize(normal + (viewMatrix * vec4(dFdx(ripple) * 9.0, 0.0, dFdy(ripple) * 9.0, 0.0)).xyz);
`;

export function createBrookMaterial() {
  const material = new THREE.MeshStandardMaterial({
    transparent: true, roughness: 0.12, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlow = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vFlow;\nuniform float uTime;\nfloat ripple;\n${VALUE_NOISE}`)
      .replace('#include <color_fragment>', FLOW)
      .replace('#include <normal_fragment_maps>', RIPPLES);
  };
  return material;
}
