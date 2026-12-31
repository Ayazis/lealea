// The last touch on every picture: soft shade in corners, sun rays between the
// leaves, glow around bright things, and slightly richer colours.
import * as THREE from 'three';
import { createBloom } from './bloom.js';
import { createShade } from './shade.js';
import { createScreenPass } from './screen-pass.js';

const FRAGMENT = /* glsl */`
  uniform sampler2D uPicture, uBloom, uShade;
  uniform vec2 uShadeTexel;
  uniform vec2 uSunSpot;     // where the sun is in the picture
  uniform vec3 uRayColor;    // black: no rays
  varying vec2 vUv;
  const float BLOOM = 0.16;
  const float RICHER = 0.06;

  #ifdef DETAILED
    // the shade is grainy: average a small block of it
    float softShade() {
      float sum = 0.0;
      for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) sum += texture2D(uShade, vUv + (vec2(x, y) - 1.5) * uShadeTexel).r;
      return sum / 16.0;
    }
    // walk from here to the sun: the more open sky on the way, the more light
    vec3 sunRays() {
      if (uRayColor.r + uRayColor.g + uRayColor.b <= 0.001) return vec3(0.0);
      vec2 stepTo = (uSunSpot - vUv) / 28.0;
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      float light = 0.0, fade = 1.0;
      vec2 spot = vUv + stepTo * grain;
      for (int i = 0; i < 28; i++) {
        float inside = step(0.0, spot.x) * step(spot.x, 1.0) * step(0.0, spot.y) * step(spot.y, 1.0);
        light += texture2D(uShade, spot).g * inside * smoothstep(0.7, 0.0, distance(spot, uSunSpot)) * fade;
        fade *= 0.97;
        spot += stepTo;
      }
      return uRayColor * light / 28.0 * smoothstep(1.3, 0.0, distance(vUv, uSunSpot));
    }
  #endif

  void main() {
    vec3 color = texture2D(uPicture, vUv).rgb;
    #ifdef DETAILED
      color *= mix(vec3(0.34, 0.36, 0.46), vec3(1.0), softShade());
      color += sunRays();
    #endif
    color += texture2D(uBloom, vUv).rgb * BLOOM;
    float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = max(mix(vec3(grey), color, 1.0 + RICHER), 0.0);
    gl_FragColor = vec4(color, 1.0);
  }
`;

// `detailed`: also the shade and the sun rays, which ask more of the graphics card.
// The result is an effect for renderer.setEffects().
export function createFinish(camera, { detailed }) {
  const bloom = createBloom();
  const shade = createShade(camera);
  const uniforms = {
    uPicture: { value: null }, uBloom: { value: bloom.texture }, uShade: { value: shade.texture },
    uShadeTexel: { value: new THREE.Vector2() }, uSunSpot: { value: new THREE.Vector2() }, uRayColor: { value: new THREE.Color(0, 0, 0) },
  };
  const rich = createScreenPass(FRAGMENT, uniforms, { defines: { DETAILED: '' } });
  const simple = createScreenPass(FRAGMENT, uniforms);
  const sunSpot = new THREE.Vector3(), ahead = new THREE.Vector3();

  return {
    needsDepthTexture: detailed,
    detailed,
    setDepthTexture(texture) { shade.depth = texture; },
    setSize(width, height) {
      bloom.setSize(width, height);
      shade.setSize(width, height);
      uniforms.uShadeTexel.value.set(2 / width, 2 / height);
    },
    // light shafts from the sun, as strong as `power`; only when you look that way
    aimRays(sunDir, color, power) {
      const facing = camera.getWorldDirection(ahead).dot(sunDir);
      sunSpot.copy(camera.position).addScaledVector(sunDir, 1000).project(camera);
      uniforms.uSunSpot.value.set(sunSpot.x * 0.5 + 0.5, sunSpot.y * 0.5 + 0.5);
      uniforms.uRayColor.value.copy(color).multiplyScalar(power * THREE.MathUtils.smoothstep(facing, 0.15, 0.6));
    },
    noRays() { uniforms.uRayColor.value.set(0, 0, 0); },
    render(renderer, target, picture) {
      bloom.render(renderer, picture);
      if (this.detailed) shade.render(renderer);
      uniforms.uPicture.value = picture.texture;
      (this.detailed ? rich : simple).render(renderer, target);
    },
  };
}
