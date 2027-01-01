// What grows between the trees: grass that bends when you walk through it,
// flowers, ferns, and shells and pebbles on the beach.
import * as THREE from 'three';
import { IS_TOUCH } from '../device.js';
import { grassColorAt } from '../island.js';
import { fbm, smoothstep } from '../noise.js';
import { frond } from '../tree-models.js';
import { isBare } from '../farms/layout.js';
import { heightAt, inCity, isDug, MOUNTAIN } from '../world.js';
import { createCarpet } from './carpet.js';
import { leafMaterials } from './leaf-material.js';
import { SHEET } from './leaf-textures.js';
import { ShapeCollector } from './shape-collector.js';
import { WIND, windUniforms } from './wind.js';

const REACH = IS_TOUCH ? 22 : 42; // metres around you that have grass
const GRASS_PER_SQUARE = IS_TOUCH ? 260 : 820;
const GRASS_FROM = 1.9; // metres above the sea: lower is beach
const FULL_GRASS = 3;
const MAX_SLOPE = 0.7; // steeper is bare rock
const FLOWER_COLORS = ['#ff5f8f', '#ffd23e', '#ffffff', '#ff8a3c', '#b48cff'];
const PEBBLE_COLORS = ['#cfc4b2', '#a79c8d', '#fff3e4', '#f0c4b4', '#8f8a86'];

// ---- shapes ----------------------------------------------------------------

function coloredGeometry(positions, colors, indices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  // lit like the flat ground, so the grass melts into it
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(indices);
  return geometry;
}

// a handful of blades that lean outwards, dark at the root and light at the tip
function tuftGeometry() {
  const positions = [], colors = [], indices = [];
  const BLADES = 7;
  for (let i = 0; i < BLADES; i++) {
    const around = i * 2.39996, out = 0.03 + 0.17 * Math.sqrt(i / BLADES);
    const height = 0.2 + 0.13 * ((i * 0.618) % 1), lean = 0.05 + 0.1 * ((i * 0.37) % 1);
    const dx = Math.cos(around), dz = Math.sin(around), wide = 0.013;
    const base = positions.length / 3;
    for (const [up, share] of [[0, 1], [0.55, 0.8], [1, 0]]) {
      const away = out + lean * up * up;
      const light = 0.62 + 0.75 * up;
      for (const side of share ? [-1, 1] : [0]) {
        positions.push(dx * away - dz * wide * share * side, height * up, dz * away + dx * wide * share * side);
        colors.push(light, light, light * (1 - 0.2 * up));
      }
    }
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4);
  }
  return coloredGeometry(positions, colors, indices);
}

// three little flowers on stalks; the petals take the colour of the instance
function flowerGeometry() {
  const positions = [], colors = [], indices = [];
  const PETALS = 5, SIZE = 0.055;
  const point = (x, y, z, r, g, b) => { positions.push(x, y, z); colors.push(r, g, b); return positions.length / 3 - 1; };
  for (const [x, z, height] of [[0, 0, 0.42], [0.12, 0.05, 0.33], [-0.06, 0.12, 0.28]]) {
    const a = point(x - 0.006, 0, z, 0.15, 0.35, 0.08), b = point(x + 0.006, 0, z, 0.15, 0.35, 0.08), tip = point(x, height, z, 0.2, 0.45, 0.1);
    indices.push(a, b, tip);
    const heart = point(x, height + 0.012, z, 1, 0.75, 0.2);
    for (let i = 0; i < PETALS; i++) {
      const angle = (i / PETALS) * Math.PI * 2;
      const corner = (turn, far, up) => point(x + Math.cos(angle + turn) * far, height + up, z + Math.sin(angle + turn) * far, 1, 1, 1);
      const left = corner(-0.5, SIZE * 0.75, 0.012), end = corner(0, SIZE * 1.15, 0.02), right = corner(0.5, SIZE * 0.75, 0.012);
      indices.push(heart, left, end, heart, end, right);
    }
  }
  return coloredGeometry(positions, colors, indices);
}

function fernGeometry() {
  const shape = new ShapeCollector();
  const LEAVES = 9;
  const dark = new THREE.Color('#3d6f30'), light = new THREE.Color('#93bb55');
  for (let i = 0; i < LEAVES; i++) {
    const inner = i % 3 === 0;
    const leaf = frond({ length: inner ? 0.75 : 1.05, width: 0.24, rise: inner ? 1.15 : 0.75, droop: 0.75, parts: 4 });
    leaf.rotateY((i / LEAVES) * Math.PI * 2 + (i % 2) * 0.25);
    shape.add(leaf, {
      sheet: SHEET.frond, sway: (x, y, z) => 0.1 * (x * x + z * z),
      color: (x, y, z, out) => out.copy(dark).lerp(light, Math.min(1, Math.hypot(x, z))),
    });
  }
  return shape.build();
}

// ---- materials -------------------------------------------------------------

// sways in the wind, bends away from your feet, and shrinks away at the edge of the reach
function grassMaterial(extra) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, ...extra });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, windUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WIND}`)
      .replace('#include <project_vertex>', `
        vec4 worldSpot = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float tall = worldSpot.y - root.y;
        worldSpot.xz += windAt(root.xz) * tall * 0.42;
        vec2 fromFeet = root.xz - uWalker.xz;
        float trodden = smoothstep(0.95, 0.2, length(fromFeet)) * step(abs(root.y - uWalker.y), 1.0);
        worldSpot.xz += normalize(fromFeet + 0.001) * trodden * tall * 1.1;
        worldSpot.y -= trodden * tall * 0.6;
        float edge = smoothstep(${(REACH * 0.62).toFixed(1)}, ${(REACH * 0.95).toFixed(1)}, distance(root.xz, cameraPosition.xz));
        worldSpot.xyz = mix(worldSpot.xyz, root - vec3(0.0, 0.05, 0.0), edge);
        vec4 mvPosition = viewMatrix * worldSpot;
        gl_Position = projectionMatrix * mvPosition;`);
    // both sides of a blade are lit the same
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  return material;
}

// ---- where everything grows ------------------------------------------------

const slopeAt = ({ x, y, z }) => Math.hypot(heightAt(x + 0.7, z) - y, heightAt(x, z + 0.7) - y) / 0.7;

function isGrassland(spot, rng) {
  if (spot.y < GRASS_FROM || rng() > smoothstep(GRASS_FROM, FULL_GRASS, spot.y) + 0.12) return false;
  if (inCity(spot.x, spot.z, 1) || isBare(spot.x, spot.z) || isDug(spot.x, spot.z) || Math.hypot(spot.x - MOUNTAIN.x, spot.z - MOUNTAIN.z) < MOUNTAIN.radius) return false;
  return slopeAt(spot) < MAX_SLOPE;
}

// 0..1: some places have more of a plant than others; `shift` makes each kind of plant differ
const lushness = ({ x, z }, shift) => fbm(x * 0.06 + shift, z * 0.06 - shift, 2) * 0.5 + 0.5;

function growGrass(spot, rng, plant, color) {
  if (!isGrassland(spot, rng)) return false;
  const lush = lushness(spot, 31);
  const size = (0.65 + 0.75 * lush) * (0.8 + rng() * 0.5);
  plant.scale.set(size * 1.15, size * smoothstep(GRASS_FROM - 1.5, FULL_GRASS + 1, spot.y), size * 1.15);
  plant.position.y -= 0.02;
  grassColorAt(spot.x, spot.z, color).multiplyScalar(0.88 + rng() * 0.28);
  return true;
}

function growFlower(spot, rng, plant, color) {
  if (lushness(spot, 77) < 0.56 || !isGrassland(spot, rng)) return false;
  // one colour in a patch, with now and then another
  const patch = Math.floor(lushness(spot, 200) * 12 + (rng() < 0.15 ? 1 : 0));
  color.set(FLOWER_COLORS[patch % FLOWER_COLORS.length]);
  plant.scale.setScalar(0.8 + rng() * 0.6);
  return true;
}

function growFern(spot, rng, plant, color) {
  if (lushness(spot, 140) < 0.52 || !isGrassland(spot, rng)) return false;
  plant.scale.setScalar(0.55 + rng() * 0.75);
  plant.rotation.x = (rng() - 0.5) * 0.2;
  color.setScalar(0.85 + rng() * 0.3);
  return true;
}

function growPebble(spot, rng, plant, color) {
  if (spot.y < 0.15 || spot.y > 2.3 || rng() > 0.25 + 0.75 * smoothstep(1.2, 0.3, spot.y)) return false;
  const size = 0.02 + 0.06 * rng() ** 3;
  plant.scale.set(size * (1 + rng() * 0.6), size * 0.55, size);
  color.set(PEBBLE_COLORS[Math.floor(rng() * PEBBLE_COLORS.length)]);
  return true;
}

export function createUndergrowth(scene, keepClear) {
  return createCarpet(scene, [
    { geometry: tuftGeometry(), material: grassMaterial(), perSquare: GRASS_PER_SQUARE, reach: REACH, grow: growGrass },
    { geometry: flowerGeometry(), material: grassMaterial(), perSquare: 26, reach: REACH, grow: growFlower },
    { geometry: fernGeometry(), material: leafMaterials().material, perSquare: 7, reach: REACH, grow: growFern },
    { geometry: new THREE.IcosahedronGeometry(1, 1), material: new THREE.MeshStandardMaterial({ roughness: 0.6 }), perSquare: 40, reach: REACH, grow: growPebble },
  ], keepClear);
}
