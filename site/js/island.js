// The island you see: the terrain mesh, its colours, and the sea floor around it.
import * as THREE from 'three';
import { fbm, simplex2, smoothstep, clamp } from './noise.js';
import { VALUE_NOISE } from './shader-noise.js';
import { heightAt, ISLANDS, SEA_FLOOR } from './world.js';

const TILE_REACH = 3.2; // the terrain tile is this many radii wide
const CELL = 1.3; // metres between two points of the terrain
const BIG_CELL = 3.2; // a huge island gets a coarser mesh, or it would be too heavy
const BIG_ISLAND = 200; // radius from which an island counts as huge

const COLORS = {
  deepSand: new THREE.Color('#b9a477'),
  wetSand: new THREE.Color('#c2a571'),
  sand: new THREE.Color('#f2dcaa'),
  grassLight: new THREE.Color('#74963f'),
  grassDark: new THREE.Color('#46672a'),
  rock: new THREE.Color('#7c7468'),
  dirt: new THREE.Color('#7a5332'),
};

function groundColor(x, y, z, slope, out) {
  if (y < -0.3) {
    out.copy(COLORS.deepSand).lerp(COLORS.wetSand, smoothstep(-6, -0.3, y));
  } else if (y < 1.6) {
    // beach: wet near the water line, dry higher up
    out.copy(COLORS.wetSand).lerp(COLORS.sand, smoothstep(-0.3, 0.6, y));
  } else {
    const n = fbm(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
    out.copy(COLORS.grassDark).lerp(COLORS.grassLight, n);
    // soft blend from sand into grass
    out.lerp(COLORS.sand, 1 - smoothstep(1.6, 2.6, y));
  }
  // steep places show bare rock
  const rocky = smoothstep(0.35, 0.6, slope) * smoothstep(1.0, 3.0, y);
  out.lerp(COLORS.rock, rocky);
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
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWorldPos;
        ${VALUE_NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 p = vWorldPos.xz;
          float n1 = valueNoise(p * 0.3), n2 = valueNoise(p * 2.7), n3 = valueNoise(p * 19.0), n4 = valueNoise(p * 61.0);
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

function terrainGeometry(island) {
  const size = island.radius * TILE_REACH;
  const segments = Math.ceil(size / (island.radius >= BIG_ISLAND ? BIG_CELL : CELL));
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  geo.translate(island.x, 0, island.z);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}

function paintGround(geo) {
  const pos = geo.attributes.position, normal = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const slope = 1 - normal.getY(i);
    groundColor(pos.getX(i), pos.getY(i), pos.getZ(i), clamp(slope * 2.2, 0, 1), color);
    color.toArray(colors, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function createTerrain(island, material) {
  const geo = terrainGeometry(island);
  paintGround(geo);
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

// Some ground was dug away: move the points of the mesh down and paint them brown.
function reshape(geo, x, z, radius) {
  const pos = geo.attributes.position, colors = geo.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const distance = Math.hypot(pos.getX(i) - x, pos.getZ(i) - z);
    if (distance > radius + CELL) continue;
    pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    if (distance < radius) COLORS.dirt.toArray(colors.array, i * 3);
  }
  pos.needsUpdate = true;
  colors.needsUpdate = true;
  geo.computeVertexNormals();
}

// Endless sea floor beyond the island tile.
function createSeaFloor() {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: COLORS.deepSand, roughness: 1 }),
  );
  floor.position.y = SEA_FLOOR - 0.05;
  return floor;
}

export function createIsland() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  addGroundDetail(material);
  const terrains = ISLANDS.map((island) => createTerrain(island, material));
  group.add(...terrains, createSeaFloor());
  // only the island where you start can be dug
  return { group, reshapeHome: (x, z, radius) => reshape(terrains[0].geometry, x, z, radius) };
}
