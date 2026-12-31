// Light under water: beams that come down through the waves, and the blue all around you.
import * as THREE from 'three';
import { rand } from '../noise.js';
import { WATER_LEVEL } from '../world.js';
import { SEA_GLOW, seaUniforms } from './sea-light.js';

const BEAMS = 70;
const BUNDLES = 14; // beams come in bundles, where the waves let the light through
const FIELD = 52; // metres: the beams stand in a square of this size around you
const LENGTH = 16;

const beamVertex = /* glsl */`
  attribute vec4 spot; // where it stands, how wide it is, and its own moment
  uniform vec3 uEye;
  uniform vec4 seaLight, seaSun;
  varying vec2 vUv;
  varying float vStrength;
  void main() {
    vUv = uv;
    vec2 top = uEye.xz + mod(spot.xy - uEye.xz, ${FIELD.toFixed(1)}) - ${(FIELD / 2).toFixed(1)};
    float down = (1.0 - uv.y) * ${LENGTH.toFixed(1)};
    vec3 world = vec3(top.x, ${WATER_LEVEL.toFixed(1)} - down, top.y);
    world.xz -= seaSun.xz / seaSun.y * down;
    vec2 away = world.xz - uEye.xz;
    vec2 aside = normalize(vec2(-away.y, away.x) + 0.0001);
    world.xz += aside * (uv.x - 0.5) * spot.z * (1.0 + down * 0.12);
    float distance = length(away);
    float flicker = 0.5 + 0.5 * sin(seaLight.x * 0.6 + spot.w) * sin(seaLight.x * 0.23 + spot.w * 2.7);
    vStrength = smoothstep(1.0, 7.0, distance) * (1.0 - smoothstep(13.0, ${(FIELD / 2).toFixed(1)}, distance)) * flicker * flicker;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }`;
const beamFragment = /* glsl */`
  uniform vec3 uLight;
  varying vec2 vUv;
  varying float vStrength;
  void main() {
    float across = sin(vUv.x * 3.14159);
    float fine = 0.65 + 0.35 * sin(vUv.x * 21.0 + vStrength * 5.0);
    gl_FragColor = vec4(uLight * across * across * fine * pow(vUv.y, 1.2) * smoothstep(1.0, 0.94, vUv.y) * vStrength, 1.0);
  }`;

function createBeams() {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 1, 6));
  geometry.instanceCount = BEAMS;
  const bundles = Array.from({ length: BUNDLES }, () => [rand(0, FIELD), rand(0, FIELD), rand(0, 7)]);
  const spots = Array.from({ length: BEAMS }, (_, i) => {
    const [x, z, moment] = bundles[i % BUNDLES];
    return [x + rand(-2.5, 2.5), z + rand(-2.5, 2.5), rand(0.25, 1.9), moment + rand(-0.8, 0.8)];
  }).flat();
  geometry.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots), 4));
  const uniforms = { ...seaUniforms, uEye: { value: new THREE.Vector3() }, uLight: { value: new THREE.Color() } };
  const beams = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms, vertexShader: beamVertex, fragmentShader: beamFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  beams.frustumCulled = false;
  beams.renderOrder = 2; // after the water surface
  return { beams, uniforms };
}

// the far-away blue, behind everything
function createDeepBlue() {
  const uniforms = { ...seaUniforms, uHaze: { value: new THREE.Color() } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uHaze; varying vec3 vWay; ${SEA_GLOW}
      void main() { gl_FragColor = vec4(seaGlow(normalize(vWay), uHaze), 1.0); }`,
  }));
  dome.renderOrder = -10;
  return { dome, uniforms };
}

export function createUnderwaterLight() {
  const { beams, uniforms } = createBeams();
  const deep = createDeepBlue();
  const group = new THREE.Group();
  group.add(deep.dome, beams);
  return {
    group,
    // `daylight`: 0 (night) to 1
    update(eye, haze, daylight) {
      uniforms.uEye.value.copy(eye);
      uniforms.uLight.value.setRGB(0.34, 0.62, 0.6).multiplyScalar(0.42 * daylight);
      deep.dome.position.copy(eye);
      deep.uniforms.uHaze.value.copy(haze);
    },
  };
}
