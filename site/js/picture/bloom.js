// Bright things glow: the picture is made smaller and smaller, and the blurry
// little pictures are added together again.
import * as THREE from 'three';
import { createPictureBuffer, createScreenPass } from './screen-pass.js';

const LEVELS = 5;
const GLOWS_FROM = 1.05; // brighter than white paper in the sun

const SHRINK = /* glsl */`
  uniform sampler2D uPicture;
  uniform vec2 uTexel;
  uniform float uThreshold;
  varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
      vec3 c = min(texture2D(uPicture, vUv + (vec2(x, y) * 2.0 - 1.0) * uTexel).rgb, vec3(12.0));
      float brightest = max(c.r, max(c.g, c.b));
      sum += c * max(brightest - uThreshold, 0.0) / max(brightest, 0.0001);
    }
    gl_FragColor = vec4(sum * 0.25, 1.0);
  }
`;
const SPREAD = /* glsl */`
  uniform sampler2D uPicture;
  uniform vec2 uTexel;
  varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      float weight = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
      sum += texture2D(uPicture, vUv + vec2(x, y) * uTexel).rgb * weight;
    }
    gl_FragColor = vec4(sum / 16.0, 1.0);
  }
`;

export function createBloom() {
  const levels = Array.from({ length: LEVELS }, createPictureBuffer);
  const shrink = createScreenPass(SHRINK, { uPicture: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 } });
  const spread = createScreenPass(SPREAD, { uPicture: { value: null }, uTexel: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });

  function run(pass, renderer, from, to) {
    pass.uniforms.uPicture.value = from.texture;
    pass.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
    pass.render(renderer, to);
  }

  return {
    texture: levels[0].texture,
    setSize(width, height) {
      levels.forEach((level, i) => level.setSize(Math.max(1, width >> (i + 1)), Math.max(1, height >> (i + 1))));
    },
    render(renderer, picture) {
      levels.forEach((level, i) => {
        shrink.uniforms.uThreshold.value = i === 0 ? GLOWS_FROM : 0;
        run(shrink, renderer, i === 0 ? picture : levels[i - 1], level);
      });
      const { autoClear } = renderer;
      renderer.autoClear = false; // each level is added to the one above it
      for (let i = LEVELS - 1; i > 0; i--) run(spread, renderer, levels[i], levels[i - 1]);
      renderer.autoClear = autoClear;
    },
  };
}
