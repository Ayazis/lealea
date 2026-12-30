// The colour of the sky in any direction, for every shader that shows or mirrors it.
import * as THREE from 'three';

// the values are shared: change them once and the sky and the sea both follow
export const createSkyUniforms = ({ sunDir, horizon, top, sunColor }) => ({
  uSunDir: { value: sunDir },
  uSkyHorizon: { value: horizon },
  uSkyTop: { value: top },
  uSunColor: { value: sunColor },
  uDaylight: { value: 1 },
  uGloom: { value: 0 }, // 0 = clear, 1 = rain clouds everywhere
});

export const RAIN_GREY = new THREE.Color('#93a3b0');

export const SKY_COLOR = /* glsl */`
  uniform vec3 uSunDir, uSkyHorizon, uSkyTop, uSunColor;
  uniform float uDaylight, uGloom;
  vec3 skyColor(vec3 dir) {
    float up = max(dir.y, 0.0);
    vec3 color = mix(uSkyHorizon, uSkyTop, 1.0 - exp(-up * 4.2));
    vec3 grey = vec3(${RAIN_GREY.toArray().map((v) => v.toFixed(3)).join(', ')}) * (1.0 - 0.45 * up);
    color = mix(color, grey * max(uDaylight, 0.05), uGloom * 0.85);
    // the air glows around the sun, most of all when it is low
    float near = max(dot(dir, uSunDir), 0.0);
    float low = 1.0 - smoothstep(0.0, 0.5, uSunDir.y);
    float glow = pow(near, 6.0) * mix(0.06, 0.4, low) + pow(near, 60.0) * 0.35;
    return color + uSunColor * glow * smoothstep(-0.12, 0.1, uSunDir.y) * (1.0 - uGloom);
  }
`;
