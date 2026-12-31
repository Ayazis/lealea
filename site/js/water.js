// The sea: one big plane with a shader that knows the depth under it
// (turquoise in the shallows, deep blue further out, foam on the beach).
import * as THREE from 'three';
import { clamp } from './noise.js';
import { VALUE_NOISE } from './shader-noise.js';
import { SKY_COLOR } from './sky/sky-shader.js';
import { SEA_GLOW, seaUniforms } from './underwater/sea-light.js';
import { SEA_SIZE } from './island.js';
import { heightAt, ISLANDS, MAINLAND, WATER_LEVEL, SEA_FLOOR } from './world.js';

const COAST_MAP = { width: SEA_SIZE, depth: 460, columns: 1024, rows: 256 }; // the mainland needs only a strip along its coast
const DEPTH_MAP_RANGE = 40; // metres of height that fit in one colour channel, from the sea floor up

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

// one depth map per island: a texture, and where it lies (x, z, width, depth)
const mapUniforms = ISLANDS.map((_, i) => `uniform sampler2D uDepthTex${i};\n  uniform vec4 uDepthMap${i};`).join('\n  ');
const groundFromMaps = ISLANDS.map((_, i) => `ground = max(ground, groundIn(uDepthTex${i}, uDepthMap${i}, p));`).join('\n    ');

const fragmentShader = /* glsl */`
  uniform float uTime;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  ${mapUniforms}
  uniform float uSeaFloor;
  varying vec3 vWorld;

  ${VALUE_NOISE}
  ${SKY_COLOR}
  ${SEA_GLOW}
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

  // little wind ripples that only show nearby: two layers of noise sliding over each other
  vec2 rippleSlope(vec2 p, float t) {
    const float e = 0.12;
    vec2 a = p * 1.3 + vec2(t * 0.55, t * 0.3), b = p * 2.9 - vec2(t * 0.4, -t * 0.62);
    float a0 = valueNoise(a), b0 = valueNoise(b);
    return vec2(valueNoise(a + vec2(e, 0.0)) - a0, valueNoise(a + vec2(0.0, e)) - a0) * 0.9
         + vec2(valueNoise(b + vec2(e, 0.0)) - b0, valueNoise(b + vec2(0.0, e)) - b0) * 0.6;
  }

  // height of the ground according to one island's depth map (the sea floor outside of it)
  float groundIn(sampler2D tex, vec4 map, vec2 p) {
    vec2 uv = (p - map.xy) / map.zw + 0.5;
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return uSeaFloor;
    return texture2D(tex, uv).r * ${DEPTH_MAP_RANGE.toFixed(1)} + uSeaFloor;
  }

  void main() {
    vec2 p = vWorld.xz;
    vec3 toCam = cameraPosition - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;

    // how deep is the water here?
    float ground = uSeaFloor;
    ${groundFromMaps}
    float depth = max(${WATER_LEVEL.toFixed(1)} - ground, 0.0);

    // wave normal; flatten it with distance to avoid shimmer far away
    float nearby = 1.0 - smoothstep(8.0, 90.0, dist);
    // (bent a little by noise, or the waves would be straight lines)
    vec2 bent = p + vec2(valueNoise(p * 0.08), valueNoise(p * 0.08 + 40.0)) * 9.0;
    vec2 s = waveSlope(bent, uTime) * mix(1.0, 0.35, smoothstep(30.0, 300.0, dist));
    if (nearby > 0.0) s += rippleSlope(p, uTime) * nearby;
    vec3 N = normalize(vec3(-s.x, 1.0, -s.y));

    // seen from below: straight up you look through a round window at the sky, around it the water mirrors the deep
    if (cameraPosition.y < ${WATER_LEVEL.toFixed(1)}) {
      vec3 way = -V;
      vec3 wave = normalize(vec3(-s.x * 2.6, 1.0, -s.y * 2.6));
      float up = dot(way, wave);
      vec3 mirrored = reflect(way, -wave);
      vec3 under = seaGlow(normalize(vec3(mirrored.x, -abs(mirrored.y), mirrored.z)), uFogColor) * 1.1;
      vec3 outside = normalize(vec3(way.x, 0.0, way.z) * 1.33 + vec3(0.0, sqrt(max(0.02, 1.0 - 1.77 * (1.0 - up * up))), 0.0) + vec3(-s.x, 0.0, -s.y) * 1.5);
      vec3 sky = skyColor(outside) * vec3(0.75, 1.05, 1.05) + uSunColor * pow(max(dot(outside, uSunDir), 0.0), 90.0) * 5.0 * uDaylight;
      under = mix(under, sky, smoothstep(0.62, 0.74, up));
      under += uSunColor * vec3(0.5, 0.9, 0.9) * pow(max(dot(normalize(way + vec3(s.x, 0.0, s.y) * 2.0), seaSun.xyz), 0.0), 24.0) * 0.9 * uDaylight; // glitter around the sun
      vec3 through = exp(-pow(vec3(dist * uFogDensity) * vec3(1.5, 1.0, 0.92), vec3(1.5)));
      gl_FragColor = vec4(under * through + seaGlow(way, uFogColor) * (1.0 - through), 1.0);
      return;
    }

    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
    vec3 R = reflect(-V, N);
    vec3 refl = skyColor(normalize(vec3(R.x, max(R.y, 0.02), R.z)));

    vec3 shallow = vec3(0.10, 0.72, 0.66);
    vec3 mid     = vec3(0.01, 0.38, 0.52);
    vec3 deep    = vec3(0.004, 0.10, 0.27);
    // darker and lighter patches, like reefs and sandbanks under the surface
    float patches = valueNoise(p * 0.035) * 0.65 + valueNoise(p * 0.11) * 0.35;
    float murky = depth * (0.7 + 0.6 * patches);
    vec3 body = mix(shallow, mid, smoothstep(0.4, 4.5, murky));
    body = mix(body, deep, smoothstep(4.0, 13.0, murky));
    // sunlit water is brighter, and the sun shines through the tops of the waves
    body *= mix(0.07, 0.6 + 0.5 * max(uSunDir.y, 0.0), uDaylight) * (1.0 - 0.4 * uGloom);
    body *= 1.0 + clamp(dot(s, -normalize(V.xz + 0.0001)), -0.3, 0.6) * 0.9;

    vec3 col = mix(body, refl, clamp(fres * 0.9, 0.0, 0.8));

    // sun glitter
    float mirror = max(dot(reflect(-uSunDir, N), V), 0.0);
    float spec = pow(mirror, 900.0) * 14.0 + pow(mirror, 120.0) * 0.5 + pow(mirror, 18.0) * 0.05;
    col += uSunColor * spec * uDaylight * (1.0 - uGloom);

    // foam where waves wash onto the beach: a rim at the edge, and lines rolling in
    float lace = valueNoise(p * 1.7 + uTime * 0.25) * 0.55 + valueNoise(p * 4.6 - uTime * 0.2) * 0.3 + valueNoise(p * 11.0) * 0.15;
    float roll = fract(uTime * 0.11 + depth * 0.62 + valueNoise(p * 0.09) * 1.6);
    float line = smoothstep(0.72, 0.97, roll) * (1.0 - smoothstep(0.97, 1.0, roll)) * smoothstep(1.7, 0.25, depth);
    float rim = 1.0 - smoothstep(0.02, 0.2 + 0.12 * sin(uTime * 0.9 + p.x * 0.2), depth);
    float foam = clamp(max(line * smoothstep(0.32, 0.62, lace) * 0.9, rim * smoothstep(0.2, 0.5, lace)), 0.0, 1.0);
    col = mix(col, vec3(0.93, 0.96, 0.97) * mix(0.16, 1.0, uDaylight), foam * 0.9);

    // see-through in the shallows, solid further out
    float alpha = mix(0.3, 0.96, smoothstep(0.0, 3.6, depth));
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

// The heights for the depth map of an island: { x, z, width, depth, columns, rows, heightOf(column, row) }.
// Most islands have them already, in the mesh of their ground.
function heightsFor(island, ground) {
  if (!island.mainland) return ground.heightGridOf(island);
  const { width, depth, columns, rows } = COAST_MAP, x = 0, z = MAINLAND.z + MAINLAND.radius;
  const toMetres = (pixel, pixels, middle, extent) => middle + ((pixel + 0.5) / pixels - 0.5) * extent;
  return { ...COAST_MAP, x, z, heightOf: (column, row) => heightAt(toMetres(column, columns, x, width), toMetres(row, rows, z, depth)) };
}

// Terrain height baked into a texture, so the shader knows how deep the water is.
function createDepthMap({ columns, rows, heightOf }) {
  const data = new Uint8Array(columns * rows * 4);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const value = clamp((heightOf(column, row) - SEA_FLOOR) / DEPTH_MAP_RANGE, 0, 1) * 255;
      const at = (row * columns + column) * 4;
      data[at] = data[at + 1] = data[at + 2] = value;
      data[at + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, columns, rows, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

// the water mirrors the sky, which changes all day; `ground`: see island.js
export function createWater(scene, sky, ground) {
  const uniforms = {
    ...sky.uniforms,
    ...seaUniforms,
    uTime: { value: 0 },
    uFogColor: { value: new THREE.Color() },
    uFogDensity: { value: 0 },
    uSeaFloor: { value: SEA_FLOOR },
  };
  ISLANDS.forEach((island, i) => {
    const heights = heightsFor(island, ground);
    uniforms[`uDepthTex${i}`] = { value: createDepthMap(heights) };
    uniforms[`uDepthMap${i}`] = { value: new THREE.Vector4(heights.x, heights.z, heights.width, heights.depth) };
  });
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE, 280, 280).rotateX(-Math.PI / 2), material);
  mesh.position.y = WATER_LEVEL;
  mesh.renderOrder = 1;
  scene.add(mesh);

  return {
    update(dt) {
      uniforms.uTime.value += dt;
      // our own shader does not get the scene's fog by itself
      uniforms.uFogColor.value.copy(scene.fog.color);
      uniforms.uFogDensity.value = scene.fog.density;
    },
  };
}
