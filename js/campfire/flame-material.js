// Living fire: tongues of flame that lick upwards, yellow inside and red at the tips.
import * as THREE from 'three';
import { VALUE_NOISE } from '../shader-noise.js';
import { windUniforms } from '../nature/wind.js';

const VERTEX = /* glsl */`
  varying vec2 vUv;
  varying float vEdge;
  void main() {
    vUv = uv;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    // thin at the sides of the cone, so it has no hard edge
    vEdge = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
    gl_Position = projectionMatrix * view;
  }
`;
const FRAGMENT = /* glsl */`
  uniform float uTime, uLayer;
  varying vec2 vUv;
  varying float vEdge;
  ${VALUE_NOISE}
  void main() {
    float around = abs(vUv.x - 0.5) * 2.0; // mirrored: no seam at the back
    float lick = valueNoise(vec2(around * 5.0 + uLayer * 9.0, vUv.y * 2.6 - uTime * 2.6)) * 0.65
               + valueNoise(vec2(around * 11.0, vUv.y * 6.0 - uTime * 4.4)) * 0.35;
    float heat = (1.0 - vUv.y) * 0.95 + lick * 0.75 - 0.42 + uLayer * 0.12;
    vec3 color = mix(vec3(0.85, 0.05, 0.0), vec3(1.1, 0.27, 0.01), smoothstep(0.2, 0.5, heat));
    color = mix(color, vec3(1.35, 0.8, 0.12), smoothstep(0.5, 0.95, heat));
    float alpha = smoothstep(0.14, 0.36, heat) * smoothstep(0.1, 0.6, vEdge);
    gl_FragColor = vec4(color, alpha * 0.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// `layer`: 0 = the outer flame, higher = further inside and hotter
export const createFlameMaterial = (layer) => new THREE.ShaderMaterial({
  vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
  uniforms: { uTime: windUniforms.uTime, uLayer: { value: layer } },
});
