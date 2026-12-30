// The Earth as you see it from the moon: seas, land, clouds and a blue rim of air.
import * as THREE from 'three';
import { VALUE_NOISE } from '../shader-noise.js';

const VERTEX = /* glsl */`
  varying vec3 vPlace, vNormalWorld, vToEye;
  void main() {
    vPlace = normalize(position);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vToEye = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const FRAGMENT = /* glsl */`
  uniform vec3 uSunDir;
  varying vec3 vPlace, vNormalWorld, vToEye;
  ${VALUE_NOISE}
  float layers(vec3 p) { // noise all around the ball, without a seam
    float sum = 0.0, size = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += size * (valueNoise(p.xy + p.z * 1.7) + valueNoise(p.yz * 1.1 - p.x * 1.3 + 17.0)) * 0.5;
      p = p * 2.03 + 3.1;
      size *= 0.5;
    }
    return sum;
  }
  void main() {
    vec3 N = normalize(vNormalWorld);
    float land = smoothstep(0.5, 0.53, layers(vPlace * 2.2 + 4.0));
    float dry = smoothstep(0.42, 0.6, layers(vPlace * 5.0 + 11.0));
    vec3 sea = mix(vec3(0.01, 0.09, 0.32), vec3(0.02, 0.28, 0.5), smoothstep(0.4, 0.5, layers(vPlace * 2.2 + 4.0)));
    vec3 color = mix(sea, mix(vec3(0.07, 0.27, 0.06), vec3(0.45, 0.36, 0.17), dry), land);
    color = mix(color, vec3(0.92), smoothstep(0.82, 0.9, abs(vPlace.y) + layers(vPlace * 6.0) * 0.12)); // ice
    float clouds = smoothstep(0.5, 0.68, layers(vPlace * vec3(3.0, 5.5, 3.0) + 30.0));
    color = mix(color, vec3(1.0), clouds * 0.85);
    float day = smoothstep(-0.15, 0.55, dot(N, uSunDir));
    float rim = pow(1.0 - max(dot(N, normalize(vToEye)), 0.0), 2.5);
    color = color * (0.04 + 1.05 * day) + vec3(0.25, 0.6, 1.3) * rim * (0.15 + day);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createEarth(radius, sunDir) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 40),
    new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uSunDir: { value: sunDir.clone().normalize() } } }),
  );
}
