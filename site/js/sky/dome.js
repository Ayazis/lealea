// The sky around you: blue air, the sun and drifting fluffy clouds.
import * as THREE from 'three';
import { IS_TOUCH } from '../device.js';
import { VALUE_NOISE } from '../shader-noise.js';
import { SKY_COLOR } from './sky-shader.js';

const SIZE = 4500; // metres across
const CLOUD_LAYERS = IS_TOUCH ? 4 : 6; // finer and finer noise

const VERTEX = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w; // behind everything
  }
`;
const FRAGMENT = /* glsl */`
  uniform float uTime;
  varying vec3 vDir;
  ${VALUE_NOISE}
  ${SKY_COLOR}

  float cloudAt(vec2 p) {
    float sum = 0.0, size = 0.5;
    mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < ${CLOUD_LAYERS}; i++) {
      sum += size * valueNoise(p);
      p = turn * p + uTime * 0.012;
      size *= 0.5;
    }
    return sum;
  }

  void main() {
    vec3 dir = normalize(vDir);
    vec3 color = skyColor(dir);
    float sun = smoothstep(0.99955, 0.9998, dot(dir, uSunDir));
    color += uSunColor * sun * 14.0 * (1.0 - uGloom);

    if (dir.y > 0.01) {
      vec2 p = dir.xz / (dir.y + 0.12) * 1.25 + uTime * 0.006;
      float groups = valueNoise(p * 0.45 + 3.0); // open patches between groups of clouds
      float edge = mix(0.66 - 0.22 * groups, 0.2, uGloom);
      float here = cloudAt(p);
      float cloud = smoothstep(edge, edge + 0.16, here);
      if (cloud > 0.0) {
        // less cloud on the side of the sun: that side is lit
        vec2 toSun = normalize(uSunDir.xz + 0.001) * 0.16;
        float lit = clamp(0.62 + (here - cloudAt(p + toSun)) * 3.2, 0.0, 1.0);
        float thick = smoothstep(edge, edge + 0.4, here);
        vec3 bright = mix(uSunColor, vec3(1.0), 0.45 * uDaylight) * 1.12 * max(uDaylight, 0.03);
        vec3 shadow = mix(uSkyHorizon, uSkyTop, 0.35) * 0.82 + 0.06 * uDaylight;
        vec3 fluff = mix(shadow, bright, lit * (1.0 - 0.35 * thick));
        fluff = mix(fluff, fluff * vec3(0.62, 0.66, 0.72), uGloom);
        // a silver edge in front of the sun
        fluff += uSunColor * pow(max(dot(dir, uSunDir), 0.0), 12.0) * (1.0 - cloud) * 0.8 * uDaylight;
        color = mix(color, fluff, cloud * 0.95 * smoothstep(0.01, 0.16, dir.y));
      }
    }
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createDome(skyUniforms) {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { ...skyUniforms, uTime: { value: 0 } },
  });
  // (small pieces: a huge triangle with a corner right beside the camera cannot be drawn precisely)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), material);
  dome.scale.setScalar(SIZE);
  dome.frustumCulled = false;
  return { dome, drift(dt) { material.uniforms.uTime.value += dt; } };
}
