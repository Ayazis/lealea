// Two things worked out from the depth of the picture, at half size:
// soft shade in nooks and corners (red), and where the open sky is (green),
// which the sun rays need.
import * as THREE from 'three';
import { createScreenPass, createPictureBuffer } from './screen-pass.js';

const FRAGMENT = /* glsl */`
  uniform sampler2D uDepth;
  uniform mat4 uUnproject;
  uniform vec2 uTexel;
  uniform float uZoom;
  varying vec2 vUv;
  const float REACH = 0.7;      // metres: how far a corner throws its shade
  const float FADE_FROM = 25.0, FADE_TO = 60.0;
  const int SAMPLES = 12;

  vec3 placeAt(vec2 uv) {
    vec4 p = uUnproject * vec4(vec3(uv, texture2D(uDepth, uv).r) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  void main() {
    float depth = texture2D(uDepth, vUv).r;
    if (depth >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
    vec3 here = placeAt(vUv);
    float away = -here.z;
    if (away > FADE_TO) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }

    // the flattest of the two neighbours on each side, so edges stay clean
    vec3 right = placeAt(vUv + vec2(uTexel.x, 0.0)) - here, left = here - placeAt(vUv - vec2(uTexel.x, 0.0));
    vec3 up = placeAt(vUv + vec2(0.0, uTexel.y)) - here, down = here - placeAt(vUv - vec2(0.0, uTexel.y));
    vec3 dx = abs(right.z) < abs(left.z) ? right : left, dy = abs(up.z) < abs(down.z) ? up : down;
    vec3 N = normalize(cross(dx, dy));

    // each pixel of a 4x4 block looks in other directions; finish.js averages the block again
    ivec2 pixel = ivec2(gl_FragCoord.xy) % 4;
    float turn = float(((pixel.x + pixel.y * 4) * 7) % 16) / 16.0 * 6.2832;
    float radius = min(REACH * uZoom / away, 0.12);
    float shade = 0.0;
    for (int i = 0; i < SAMPLES; i++) {
      float share = (float(i) + 0.5) / float(SAMPLES);
      float angle = turn + float(i) * 2.39996;
      vec2 way = vec2(cos(angle), sin(angle) * uTexel.y / uTexel.x) * radius * sqrt(share);
      vec3 toOther = placeAt(vUv + way) - here;
      float distance2 = dot(toOther, toOther);
      float blocks = max(dot(toOther, N) - 0.02 - away * 0.002, 0.0) / (sqrt(distance2) + 0.0001);
      shade += blocks * max(0.0, 1.0 - distance2 / (REACH * REACH));
    }
    float open = clamp(1.0 - shade / float(SAMPLES) * 2.6, 0.0, 1.0);
    gl_FragColor = vec4(mix(open, 1.0, smoothstep(FADE_FROM, FADE_TO, away)), 0.0, 0.0, 1.0);
  }
`;

export function createShade(camera) {
  const target = createPictureBuffer();
  const pass = createScreenPass(FRAGMENT, {
    uDepth: { value: null }, uUnproject: { value: camera.projectionMatrixInverse },
    uTexel: { value: new THREE.Vector2() }, uZoom: { value: 1 },
  });
  return {
    texture: target.texture,
    set depth(texture) { pass.uniforms.uDepth.value = texture; },
    setSize(width, height) {
      target.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
      pass.uniforms.uTexel.value.set(1 / target.width, 1 / target.height);
    },
    render(renderer) {
      pass.uniforms.uZoom.value = camera.projectionMatrix.elements[0] * 0.5;
      pass.render(renderer, target);
    },
  };
}
