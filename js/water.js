// The sea: one big plane with a shader that knows the depth under it
// (turquoise in the shallows, deep blue further out, foam on the beach).
import * as THREE from 'three';
import { WATER_LEVEL, SEA_FLOOR } from './world.js';

const vertexShader = /* glsl */`
  uniform float uTime;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    // a slow, gentle swell
    world.y += sin(world.x * 0.05 + uTime * 0.6) * 0.06 + sin(world.z * 0.07 - uTime * 0.5) * 0.05;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */`
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyTop;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform sampler2D uDepthTex;
  uniform float uDepthExtent;
  uniform float uSeaFloor;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  // slope of the wave surface (sum of travelling waves)
  vec2 waveSlope(vec2 p, float t) {
    vec2 g = vec2(0.0);
    const int N = 6;
    vec2 dirs[N] = vec2[N](vec2(1.0, 0.2), vec2(-0.4, 1.0), vec2(0.7, -0.7), vec2(-1.0, -0.3), vec2(0.2, 0.9), vec2(0.9, 0.5));
    float freqs[N] = float[N](0.35, 0.52, 0.9, 1.4, 2.3, 3.7);
    float amps[N]  = float[N](0.05, 0.035, 0.022, 0.014, 0.008, 0.005);
    for (int i = 0; i < N; i++) {
      vec2 d = normalize(dirs[i]);
      float ph = dot(d, p) * freqs[i] + t * sqrt(9.8 * freqs[i]) * 0.6;
      g += d * freqs[i] * amps[i] * cos(ph);
    }
    return g;
  }

  void main() {
    vec2 p = vWorld.xz;
    vec3 toCam = cameraPosition - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;

    // how deep is the water here?
    vec2 uv = p / uDepthExtent + 0.5;
    float ground = uSeaFloor;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      ground = texture2D(uDepthTex, uv).r * 40.0 + uSeaFloor;
    }
    float depth = max(${WATER_LEVEL.toFixed(1)} - ground, 0.0);

    // wave normal; flatten it with distance to avoid shimmer far away
    vec2 s = waveSlope(p, uTime) * mix(1.0, 0.3, smoothstep(30.0, 300.0, dist));
    vec3 N = normalize(vec3(-s.x, 1.0, -s.y));

    // seen from below: a bright, rippling ceiling
    if (cameraPosition.y < ${WATER_LEVEL.toFixed(1)}) {
      float up = clamp(-V.y + (s.x + s.y) * 1.5, 0.0, 1.0);
      vec3 under = mix(vec3(0.02, 0.3, 0.42), vec3(0.55, 0.92, 0.95), smoothstep(0.35, 0.95, up));
      float haze = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
      gl_FragColor = vec4(mix(under, uFogColor, haze), mix(0.8, 1.0, haze));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }

    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 R = reflect(-V, N);
    vec3 refl = mix(uSkyHorizon, uSkyTop, clamp(R.y * 2.5, 0.0, 1.0));

    vec3 shallow = vec3(0.16, 0.78, 0.72);
    vec3 mid     = vec3(0.04, 0.48, 0.60);
    vec3 deep    = vec3(0.01, 0.16, 0.32);
    vec3 body = mix(shallow, mid, smoothstep(0.3, 3.5, depth));
    body = mix(body, deep, smoothstep(3.5, 13.0, depth));
    // sunlit water is brighter
    body *= 0.55 + 0.45 * max(uSunDir.y, 0.0) + 0.15 * max(dot(N, uSunDir), 0.0);

    vec3 col = mix(body, refl, fres * 0.85);

    // sun glitter
    float spec = pow(max(dot(reflect(-uSunDir, N), V), 0.0), 400.0) * 6.0
               + pow(max(dot(reflect(-uSunDir, N), V), 0.0), 40.0) * 0.12;
    col += uSunColor * spec;

    // foam where waves wash onto the beach
    float wash = sin(uTime * 1.1 - depth * 3.0 + vnoise(p * 0.15) * 4.0) * 0.5 + 0.5;
    float foamBand = 1.0 - smoothstep(0.0, 0.25 + 0.45 * wash, depth);
    float foamTex = smoothstep(0.35, 0.75, vnoise(p * 1.6 + uTime * 0.3) * 0.6 + vnoise(p * 4.0 - uTime * 0.2) * 0.4);
    float foam = clamp(foamBand * (0.4 + 0.8 * foamTex), 0.0, 1.0) * step(0.001, depth);
    col = mix(col, vec3(0.95, 0.97, 0.97), foam * 0.85);

    // see-through in the shallows, solid further out
    float alpha = mix(0.35, 0.94, smoothstep(0.0, 4.0, depth));
    alpha = clamp(max(alpha, fres) + foam, 0.0, 1.0);
    alpha *= smoothstep(0.0, 0.04, depth); // fade at the waterline

    float fog = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
    col = mix(col, uFogColor, fog);
    alpha = mix(alpha, 1.0, fog);

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createWater(depth) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
    uSkyHorizon: { value: new THREE.Color('#bfdcef') },
    uSkyTop: { value: new THREE.Color('#4f8fd0') },
    uFogColor: { value: new THREE.Color('#bfdcef') },
    uFogDensity: { value: 0.002 },
    uDepthTex: { value: depth.texture },
    uDepthExtent: { value: depth.extent },
    uSeaFloor: { value: SEA_FLOOR },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const geo = new THREE.PlaneGeometry(6000, 6000, 200, 200).rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_LEVEL;
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}
