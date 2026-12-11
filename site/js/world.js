// The island: a height function plus the terrain mesh built from it.
import * as THREE from 'three';
import { fbm, simplex2, smoothstep, lerp, clamp } from './noise.js';

export const WATER_LEVEL = 0;
export const SEA_FLOOR = -14;

export const ISLAND = {
  x: 0,
  z: 0,
  radius: 130,   // rough shoreline radius in metres
  hill: 22,      // highest hills above the beach
};

// Height of the ground (metres, sea level = 0) at world x/z.
export function heightAt(x, z) {
  const dx = x - ISLAND.x, dz = z - ISLAND.z;
  const d = Math.sqrt(dx * dx + dz * dz) / ISLAND.radius;

  // Wobble the coastline so it isn't a circle (bays and capes).
  const coast = fbm(x * 0.006 + 11.3, z * 0.006 - 4.1, 3) * 0.35;
  const t = 1 - (d - coast); // 1 = centre, 0 = shore, < 0 = sea

  // Seabed rising to a gentle sandy beach just above the water.
  let h = lerp(SEA_FLOOR, 1.0, smoothstep(-0.4, 0.06, t));

  // Hills inland, with a ridge-ish shape.
  // (ease-out ramp: a short beach, then the land rises straight away)
  const land = clamp((t - 0.09) / 0.7, 0, 1);
  const hills = land * (2 - land) * smoothstep(0.09, 0.14, t);
  const ridge = 1 - Math.abs(simplex2(x * 0.012, z * 0.012));
  h += hills * ISLAND.hill * (0.35 + 0.65 * ridge * ridge) * (0.7 + 0.3 * fbm(x * 0.02, z * 0.02, 2));

  // Small bumps everywhere on land, ripples in the sand underwater.
  h += fbm(x * 0.08, z * 0.08, 3) * 0.6 * smoothstep(-0.05, 0.2, t);
  h += simplex2(x * 0.3, z * 0.3) * 0.06;

  return h;
}

const C = {
  deepSand: new THREE.Color('#b9a477'),
  wetSand: new THREE.Color('#c2a571'),
  sand: new THREE.Color('#f2dcaa'),
  grassLight: new THREE.Color('#74963f'),
  grassDark: new THREE.Color('#46672a'),
  rock: new THREE.Color('#7c7468'),
};

function groundColor(x, y, z, slope, out) {
  if (y < -0.3) {
    out.copy(C.deepSand).lerp(C.wetSand, smoothstep(-6, -0.3, y));
  } else if (y < 1.6) {
    // beach: wet near the water line, dry higher up
    out.copy(C.wetSand).lerp(C.sand, smoothstep(-0.3, 0.6, y));
  } else {
    const n = fbm(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
    out.copy(C.grassDark).lerp(C.grassLight, n);
    // soft blend from sand into grass
    out.lerp(C.sand, 1 - smoothstep(1.6, 2.6, y));
  }
  // steep places show bare rock
  const rocky = smoothstep(0.35, 0.6, slope) * smoothstep(1.0, 3.0, y);
  out.lerp(C.rock, rocky);
  // tiny colour jitter so it doesn't look flat
  const j = 1 + simplex2(x * 0.9, z * 0.9) * 0.04;
  out.multiplyScalar(j);
  return out;
}

// Vertex colours only change every ~1.3 m; this adds patches and fine grain
// in the shader so sand and grass don't look like smooth plastic up close.
function addGroundDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWPos;
        float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), u.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), u.x), u.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 p = vWPos.xz;
          float n1 = gNoise(p * 0.3), n2 = gNoise(p * 2.7), n3 = gNoise(p * 19.0), n4 = gNoise(p * 61.0);
          float grassy = smoothstep(0.0, 0.06, diffuseColor.g - diffuseColor.r);
          // sand: soft wind ripples + grains
          float ripple = sin(p.x * 1.7 + p.y * 0.6 + n2 * 3.0) * 0.5 + 0.5;
          float sand = 0.93 + 0.07 * n1 + 0.05 * ripple + 0.06 * n3 + 0.05 * n4;
          // grass: patchy light/dark clumps + blades
          float grass = 0.8 + 0.14 * n1 + 0.12 * n2 + 0.12 * n3 + 0.1 * n4;
          diffuseColor.rgb *= mix(sand, grass, grassy);
          // some yellower dry patches in the grass
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 1.1, 0.7), grassy * smoothstep(0.6, 0.85, n1) * 0.6);
        }`);
  };
}

export function createIsland() {
  const size = ISLAND.radius * 3.2;
  const seg = 320;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(ISLAND.x, 0, ISLAND.z);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  }
  geo.computeVertexNormals();

  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const slope = 1 - nrm.getY(i);
    groundColor(pos.getX(i), pos.getY(i), pos.getZ(i), clamp(slope * 2.2, 0, 1), c);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  addGroundDetail(mat);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;

  // Endless sea floor beyond the island tile.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: C.deepSand, roughness: 1 })
  );
  floor.position.y = SEA_FLOOR - 0.05;

  const group = new THREE.Group();
  group.add(mesh, floor);
  return group;
}

// Terrain height baked into a texture, so the water shader knows how deep it is.
export function createDepthTexture(extent = 600, res = 512) {
  const data = new Uint8Array(res * res * 4);
  for (let j = 0; j < res; j++) {
    for (let i = 0; i < res; i++) {
      const x = (i / (res - 1) - 0.5) * extent;
      const z = (j / (res - 1) - 0.5) * extent;
      const h = heightAt(x, z);
      const v = clamp((h - SEA_FLOOR) / 40, 0, 1) * 255; // -14..26 m
      const k = (j * res + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return { texture: tex, extent };
}
