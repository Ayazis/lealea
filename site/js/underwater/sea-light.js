// How water changes the light on everything in it. This replaces three.js' own
// fog, so every material gets it by itself: deep things turn blue, sunlight
// dances over them, and far away everything melts into the blue around you.
import * as THREE from 'three';

// Shared by all materials. (Plain objects on purpose: three.js copies vectors for
// every material, but it keeps pointing at these.)
const light = { x: 0, y: 0, z: 1, w: 0 }; // time, eye under water (0 or 1), daylight, not used
const sun = { x: 0, y: 1, z: 0, w: 0 }; // the way to the sun, as seen from under water
export const seaUniforms = { seaLight: { value: light }, seaSun: { value: sun } };

const WATER_BENDS = 1.33; // light goes steeper once it is in the water
const LOWEST_SUN = 0.35;

// `sunDir`: the way to the sun above the water
export function advanceSeaLight(dt, { under, daylight, sunDir }) {
  light.x += dt;
  light.y = under ? 1 : 0;
  light.z = daylight;
  const x = sunDir.x / WATER_BENDS, z = sunDir.z / WATER_BENDS;
  const y = Math.max(LOWEST_SUN, Math.sqrt(Math.max(0, 1 - x * x - z * z)));
  const length = Math.hypot(x, y, z);
  Object.assign(sun, { x: x / length, y: y / length, z: z / length });
}

// the blue you see when you look `way`: light above, dark below, bright towards the sun
export const SEA_GLOW = /* glsl */`
  uniform vec4 seaLight, seaSun;
  vec3 seaGlow(vec3 way, vec3 haze) {
    vec3 color = haze * mix(vec3(0.16, 0.34, 0.55), vec3(1.0), smoothstep(-0.95, 0.08, way.y));
    color *= mix(vec3(1.0), vec3(3.2, 1.9, 1.5), smoothstep(0.02, 1.0, way.y));
    float near = max(dot(way, seaSun.xyz), 0.0);
    return color + haze * vec3(1.6, 1.25, 1.0) * (pow(near, 4.0) * 0.55 + pow(near, 18.0) * 0.7);
  }
`;

const DANCING_LIGHT = /* glsl */`
  // bright lines that fold over each other, like on the bottom of a swimming pool
  float dancingLight(vec2 spot, float time) {
    vec2 p = mod(spot * 6.28318, 6.28318) - 250.0;
    vec2 i = p;
    float sum = 1.0;
    for (int n = 0; n < 4; n++) {
      float t = time * (1.0 - 3.5 / float(n + 1));
      i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
      sum += 1.0 / length(vec2(p.x / (sin(i.x + t) * 200.0), p.y / (cos(i.y + t) * 200.0)));
    }
    return min(pow(abs(1.17 - pow(sum / 4.0, 1.4)), 8.0), 1.2);
  }
`;

const SPOT_VERTEX = /* glsl */`
  #ifdef USE_FOG
    vFogDepth = -mvPosition.z;
    vSeaSpot = cameraPosition + (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
  #endif`;

const FOG_FRAGMENT = /* glsl */`
  #if defined(USE_FOG) && defined(FOG_EXP2)
    vec3 seaNormal = cross(dFdx(vSeaSpot), dFdy(vSeaSpot));
    if (vSeaSpot.y < 0.0) {
      float depth = -vSeaSpot.y;
      // water swallows red first: the deeper, the bluer
      gl_FragColor.rgb *= exp(-depth * vec3(0.06, 0.02, 0.01));
      // follow the slanting light down, so it also runs over walls
      vec2 lit = vSeaSpot.xz + seaSun.xz / seaSun.y * depth;
      float dance = dancingLight(lit * 0.31, seaLight.x * 0.6) * 0.7 + dancingLight(lit * 0.19 + 0.37, seaLight.x * 0.4) * 0.6;
      float upward = 0.25 + 0.75 * abs(seaNormal.y) / max(length(seaNormal), 1e-9);
      gl_FragColor.rgb *= 1.0 + vec3(1.15, 1.2, 1.0) * (dance * 3.2 - 0.22) * upward * seaLight.z * smoothstep(0.0, 0.7, depth) * exp(-depth * 0.055);
    }
    if (seaLight.y > 0.5) {
      vec3 way = vSeaSpot - cameraPosition;
      float far = length(way);
      vec3 through = exp(-pow(vec3(far * fogDensity) * vec3(1.5, 1.0, 0.92), vec3(1.5)));
      gl_FragColor.rgb = gl_FragColor.rgb * through + seaGlow(way / far, fogColor) * (1.0 - through);
    } else {
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
    }
  #endif`;

// has to happen before anything is drawn
export function letWaterChangeTheLight() {
  const chunks = THREE.ShaderChunk;
  chunks.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;\nvarying vec3 vSeaSpot;\n#endif';
  chunks.fog_vertex = SPOT_VERTEX;
  chunks.fog_pars_fragment = `
    #ifdef USE_FOG
      uniform vec3 fogColor;
      uniform float fogDensity;
      varying float vFogDepth;
      varying vec3 vSeaSpot;
      ${SEA_GLOW}
      ${DANCING_LIGHT}
    #endif`;
  chunks.fog_fragment = FOG_FRAGMENT;
  for (const { uniforms } of Object.values(THREE.ShaderLib)) if (uniforms.fogColor) Object.assign(uniforms, seaUniforms);
}
