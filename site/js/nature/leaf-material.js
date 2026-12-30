// The material of trees and ferns: leaves cut out of flat cards, that sway in
// the wind and glow a little when the sun shines through them.
// The geometry says how with its attribute `leafy`:
//   x = how far it sways in the wind (0 = wood), y = bark: 0 none, 1 palm rings, 2 grooves
import * as THREE from 'three';
import { VALUE_NOISE } from '../shader-noise.js';
import { createLeafTextures } from './leaf-textures.js';
import { WIND, windUniforms } from './wind.js';

const CUT = 0.45; // leaf where the shape picture is lighter than this

function sway(shader) {
  Object.assign(shader.uniforms, windUniforms);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec2 leafy;
      varying vec2 vLeafy;
      varying vec3 vModel;
      ${WIND}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vLeafy = leafy;
      vModel = position;
      #ifdef USE_INSTANCING
        vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec2 push = windAt(root.xz + position.xz * 1.5) * leafy.x;
        // the wind blows in world directions, the tree may be turned
        transformed.xz += push * mat2(instanceMatrix[0].xz, instanceMatrix[2].xz) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
        transformed.y -= dot(push, push) * 0.25 + leafy.x * 0.25 * sin(uTime * 2.3 + root.x + position.z * 2.0 + position.x);
      #endif`);
}

// far away the thin leaves would fade to nothing: make them a bit fatter there
const cutLeaves = (textureSize) => `
  #ifdef USE_ALPHAMAP
    vec2 texelsPerPixel = fwidth(vAlphaMapUv) * ${textureSize.toFixed(1)};
    float blur = max(0.0, log2(max(texelsPerPixel.x, texelsPerPixel.y)));
    diffuseColor.a *= texture2D(alphaMap, vAlphaMapUv).g * (1.0 + blur * 0.3);
  #endif`;

const BARK = /* glsl */`
  #include <color_fragment>
  if (vLeafy.y > 1.5) {
    float around = atan(vModel.z, vModel.x);
    float groove = valueNoise(vec2(around * 7.0, vModel.y * 1.6)) * 0.6 + valueNoise(vec2(around * 17.0, vModel.y * 5.0)) * 0.4;
    diffuseColor.rgb *= 0.5 + 0.9 * groove;
  } else if (vLeafy.y > 0.5) {
    float bend = valueNoise(vec2(vModel.x * 5.0 + vModel.z * 5.0, vModel.y)) * 0.7;
    float ring = fract(vModel.y * 3.4 + bend);
    diffuseColor.rgb *= 0.62 + 0.5 * smoothstep(0.0, 0.25, ring) - 0.18 * ring + 0.2 * valueNoise(vec2(atan(vModel.z, vModel.x) * 9.0, vModel.y * 26.0)) - 0.1;
  }
`;

// the sun shines through a leaf from behind
const SHINE_THROUGH = /* glsl */`
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    float behind = max(dot(-normal, directionalLights[0].direction), 0.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.9, 1.0, 0.35) * directionalLights[0].color * behind * 0.13 * step(0.001, vLeafy.x);
  #endif`;

// (leaves keep the side of the crown they are on as their normal, whichever side of the card you see)
const NORMAL = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', 'if (vLeafy.x < 0.001) normal *= faceDirection;');

// made once: everything with leaves shares them
let shared = null;
export function leafMaterials() {
  shared ??= createLeafMaterials();
  return shared;
}

function createLeafMaterials() {
  const { map, alphaMap, size } = createLeafTextures();
  const material = new THREE.MeshStandardMaterial({
    map, alphaMap, alphaTest: CUT, alphaToCoverage: true, vertexColors: true, roughness: 0.75, side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    sway(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vLeafy;\nvarying vec3 vModel;\n${VALUE_NOISE}`)
      .replace('#include <alphamap_fragment>', cutLeaves(size))
      .replace('#include <color_fragment>', BARK)
      .replace('#include <normal_fragment_begin>', NORMAL)
      .replace('#include <lights_fragment_end>', SHINE_THROUGH);
  };

  // the shadows have the same holes and move along
  const shadow = new THREE.MeshDepthMaterial({ alphaMap, alphaTest: CUT, side: THREE.DoubleSide });
  shadow.onBeforeCompile = sway;
  return { material, shadow };
}
