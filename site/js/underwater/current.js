// The current: what is soft on the bottom of the sea slowly sways to and fro.
import * as THREE from 'three';
import { windUniforms } from '../nature/wind.js';

const SWAY = /* glsl */`
  vec4 worldSpot = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float tall = max(worldSpot.y - root.y, 0.0);
  float swell = uTime * 0.8 + dot(root.xz, vec2(0.22, 0.17));
  vec2 push = vec2(sin(swell - tall * 0.55), cos(swell * 0.73 - tall * 0.5)) * 0.55
    + vec2(sin(uTime * 2.1 + root.x * 2.0 + tall * 2.0), cos(uTime * 1.8 + root.z * 2.0 + tall * 2.0)) * 0.1;
  float bend = tall * tall / (tall + 0.8); // stiff at the foot, loose at the tip
  worldSpot.xz += push * bend * 0.42;
  worldSpot.y -= dot(push, push) * bend * 0.12;
  // and it makes way for you
  vec3 fromYou = worldSpot.xyz - uWalker - vec3(0.0, 0.8, 0.0);
  worldSpot.xz += normalize(fromYou.xz + 0.001) * smoothstep(1.3, 0.2, length(fromYou)) * min(tall, 0.7);
`;

// leaves let the sunlight through
const SHINE_THROUGH = /* glsl */`
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    float behind = max(dot(-normal, directionalLights[0].direction), 0.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * behind * 0.22;
  #endif`;

// `reach`: plants shrink away at this many metres from your eyes (0 = never)
export function swayingMaterial({ reach = 0 } = {}) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, vertexColors: true });
  const edge = reach ? `
    float gone = smoothstep(${(reach * 0.65).toFixed(1)}, ${(reach * 0.96).toFixed(1)}, distance(root.xz, cameraPosition.xz));
    worldSpot.xyz = mix(worldSpot.xyz, root - vec3(0.0, 0.06, 0.0), gone);` : '';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uWalker;')
      .replace('#include <project_vertex>', `${SWAY}${edge}\nvec4 mvPosition = viewMatrix * worldSpot;\ngl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', SHINE_THROUGH);
  };
  material.customProgramCacheKey = () => `sway${reach}`;
  return material;
}
