// The small things that cover the bottom of the sea around you: meadows of
// seagrass, gardens of coral, shells and stones... and in the deep, plants that glow.
import * as THREE from 'three';
import { IS_TOUCH } from '../device.js';
import { createCarpet } from '../nature/carpet.js';
import { fbm, smoothstep } from '../noise.js';
import { clayMaterial } from '../shaping/clay.js';
import { swayingMaterial } from './current.js';
import {
  algaeGeometry, anemoneGeometry, coralGeometry, fanGeometry, glowPlantGeometry, rockGeometry, scallopGeometry, seagrassGeometry, spongeGeometry, starfishGeometry, urchinGeometry,
} from './plant-shapes.js';

const REACH = IS_TOUCH ? 17 : 28; // metres
const GRASS_PER_SQUARE = IS_TOUCH ? 130 : 420;
const SHALLOWEST = -0.9; // metres
const GLOW_BELOW = -8;

const GRASS_COLORS = ['#8fd05a', '#6cbc62', '#b4d85c'];
const ALGAE_COLORS = ['#e0607a', '#c88a3a', '#b45ac0', '#e8a04a'];
const CORAL_COLORS = ['#ff7a86', '#ffb05a', '#c88af4', '#ffe47a', '#8accff', '#ff9ad0'];
const SHELL_COLORS = ['#fff4ec', '#ffd4c8', '#fff0c0', '#e8d8ff'];
const STAR_COLORS = ['#ff8a3a', '#f0503c', '#b080f0', '#ffc24a'];
const STONE_COLORS = ['#c8c4bc', '#a8a49e', '#d8ccc0', '#9aa4a8'];
const GLOW_COLORS = ['#5affe0', '#7ab0ff', '#d88aff'];

// -1..1: what kind of ground it is here; meadows where it is high, coral gardens where it is low
const ground = ({ x, z }) => fbm(x * 0.04 + 60, z * 0.04 - 25, 3);
const anyOf = (colors, rng) => colors[Math.floor(rng() * colors.length)];
const isSea = ({ y }) => y < SHALLOWEST;
// nothing may stick out of the water
const fits = ({ y }, size, height) => Math.min(size, (-y - 0.3) / height);

function growGrass(spot, rng, plant, color) {
  if (!isSea(spot) || rng() > smoothstep(-0.02, 0.16, ground(spot)) + 0.05) return false;
  const size = fits(spot, (0.75 + smoothstep(0, 0.5, ground(spot)) * 0.9) * (0.7 + rng() * 0.6), 0.85);
  plant.scale.set(size * 1.2, size, size * 1.2);
  plant.position.y -= 0.02;
  color.set(anyOf(GRASS_COLORS, rng)).multiplyScalar(0.8 + rng() * 0.4);
  return true;
}

// things for the coral gardens, on the bare sand between the meadows
const inGarden = ({ colors, size: [low, high], height, sink = 0.03, edge = -0.02 }) => (spot, rng, plant, color) => {
  if (!isSea(spot) || rng() > smoothstep(edge, edge - 0.22, ground(spot)) + 0.06) return false;
  plant.scale.setScalar(fits(spot, low + rng() * (high - low), height));
  plant.rotation.x = (rng() - 0.5) * 0.3;
  plant.position.y -= sink;
  color.set(anyOf(colors, rng));
  return true;
};

// shells, stars and stones can lie anywhere
const lying = ({ colors, size: [low, high], chance = 1, flat = 1 }) => (spot, rng, plant, color) => {
  if (!isSea(spot) || rng() > chance) return false;
  const size = low + (high - low) * rng() ** 2;
  plant.scale.set(size, size * flat, size * (0.8 + rng() * 0.4));
  color.set(anyOf(colors, rng));
  return true;
};

function growGlow(spot, rng, plant, color) {
  if (spot.y > GLOW_BELOW || fbm(spot.x * 0.07 - 9, spot.z * 0.07, 2) < 0.02) return false;
  plant.scale.setScalar(0.8 + rng() * 1.1);
  color.set(anyOf(GLOW_COLORS, rng));
  return true;
}

// bright enough to glow by itself, most of all at night
function glowMaterial() {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(2.6, 1.3, seaLight.z);');
  };
  return material;
}

// returns { group, update(dt, pos), thinOut(share) }
export function createSeabedCarpet() {
  const group = new THREE.Group();
  const soft = swayingMaterial({ reach: REACH }), hard = clayMaterial();
  const layer = (geometry, material, perSquare, grow) => ({ geometry, material, perSquare, reach: REACH, grow });
  const carpet = createCarpet(group, [
    layer(seagrassGeometry(), soft, GRASS_PER_SQUARE, growGrass),
    layer(algaeGeometry(), soft, 20, inGarden({ colors: ALGAE_COLORS, size: [0.7, 1.7], height: 0.5, edge: 0.12 })),
    layer(anemoneGeometry(), soft, 4, inGarden({ colors: CORAL_COLORS, size: [0.5, 1.1], height: 0.5 })),
    layer(coralGeometry(), hard, 6, inGarden({ colors: CORAL_COLORS, size: [0.35, 0.95], height: 0.95 })),
    layer(fanGeometry(), hard, 4, inGarden({ colors: CORAL_COLORS, size: [0.4, 1.0], height: 1.2 })),
    layer(spongeGeometry(), hard, 3, inGarden({ colors: CORAL_COLORS, size: [0.4, 0.9], height: 1 })),
    layer(rockGeometry(), hard, 5, inGarden({ colors: STONE_COLORS, size: [0.25, 1.1], height: 0.65, sink: 0.08 })),
    layer(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 34, lying({ colors: STONE_COLORS, size: [0.02, 0.12], flat: 0.55 })),
    layer(scallopGeometry(), hard, 4, lying({ colors: SHELL_COLORS, size: [0.4, 1], chance: 0.8 })),
    layer(starfishGeometry(), hard, 2, lying({ colors: STAR_COLORS, size: [0.6, 1.1], chance: 0.6 })),
    layer(urchinGeometry(), hard, 2, lying({ colors: ['#7a4a9a', '#4a4058', '#a04a6a'], size: [0.6, 1.1], chance: 0.35 })),
    layer(glowPlantGeometry(), glowMaterial(), 12, growGlow),
  ], () => []);
  return { group, update: carpet.update, thinOut: carpet.thinOut };
}
