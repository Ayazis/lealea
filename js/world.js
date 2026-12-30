// The shape of the world: how high is the ground at any spot?
import { fbm, simplex2, smoothstep, lerp, clamp } from './noise.js';

export const WATER_LEVEL = 0;
export const SEA_FLOOR = -14;

// All the land: the island where you start, two small islands and the mainland far away.
// `seed` makes every coast and every hill different.
export const ISLANDS = [
  { name: 'Het Verlaten Eiland', x: 0, z: 0, radius: 130, hill: 22, seed: 0 },
  { name: 'Koraaleiland', x: 560, z: -190, radius: 95, hill: 15, seed: 1 },
  { name: 'Bosland', x: -430, z: 520, radius: 110, hill: 26, seed: 2 },
  { name: 'Het Vasteland', x: -120, z: -1180, radius: 380, hill: 50, seed: 3 },
];
export const ISLAND = ISLANDS[0]; // where you start

// The giant mountain in the middle of the mainland: where it stands and how wide its foot is.
export const MOUNTAIN = { x: -120, z: -1180, radius: 80 };

// The city on the mainland, south of the mountain: a flat rectangle of ground.
export const CITY = { x: -110, z: -985, halfWidth: 150, halfDepth: 90, height: 6 };
const CITY_SLOPE = 25; // metres in which the land around the city comes down to it

export const inCity = (x, z, margin = 0) => Math.abs(x - CITY.x) <= CITY.halfWidth + margin && Math.abs(z - CITY.z) <= CITY.halfDepth + margin;

// 1 = on the flat ground of the city, 0 = untouched land
function cityWeight(x, z) {
  const dx = Math.max(Math.abs(x - CITY.x) - CITY.halfWidth, 0), dz = Math.max(Math.abs(z - CITY.z) - CITY.halfDepth, 0);
  return 1 - smoothstep(0, CITY_SLOPE, Math.hypot(dx, dz));
}

const holes = []; // dug by the player: { x, z, radius, depth }
export function dig(x, z, radius, depth) { holes.push({ x, z, radius, depth }); }
export const isDug = (x, z) => holes.some((hole) => Math.hypot(x - hole.x, z - hole.z) < hole.radius);

function holeDepthAt(x, z) {
  let depth = 0;
  for (const hole of holes) {
    const distance = Math.hypot(x - hole.x, z - hole.z);
    if (distance < hole.radius) depth += hole.depth * smoothstep(hole.radius, hole.radius * 0.4, distance);
  }
  return depth;
}

const SEED_SHIFT = 977; // metres that the noise is shifted for each island, so they look different
const FAR = 1.7; // beyond this many radii the sea floor is flat

// Height of one island's ground at world x/z (the sea floor if the island is far away).
function islandHeight(island, x, z) {
  const dx = x - island.x, dz = z - island.z;
  const d = Math.sqrt(dx * dx + dz * dz) / island.radius;
  if (d > FAR) return SEA_FLOOR;
  const nx = dx + island.seed * SEED_SHIFT, nz = dz + island.seed * SEED_SHIFT;

  // Wobble the coastline so it isn't a circle (bays and capes).
  const coast = fbm(nx * 0.006 + 11.3, nz * 0.006 - 4.1, 3) * 0.35;
  const t = 1 - (d - coast); // 1 = centre, 0 = shore, < 0 = sea

  // Seabed rising to a gentle sandy beach just above the water.
  let h = lerp(SEA_FLOOR, 1.0, smoothstep(-0.4, 0.06, t));

  // Hills inland, with a ridge-ish shape.
  // (ease-out ramp: a short beach, then the land rises straight away)
  const land = clamp((t - 0.09) / 0.7, 0, 1);
  const hills = land * (2 - land) * smoothstep(0.09, 0.14, t);
  const ridge = 1 - Math.abs(simplex2(nx * 0.012, nz * 0.012));
  h += hills * island.hill * (0.35 + 0.65 * ridge * ridge) * (0.7 + 0.3 * fbm(nx * 0.02, nz * 0.02, 2));

  // Small bumps everywhere on land.
  h += fbm(nx * 0.08, nz * 0.08, 3) * 0.6 * smoothstep(-0.05, 0.2, t);
  return h;
}

// Height of the ground (metres, sea level = 0) at world x/z.
export function heightAt(x, z) {
  let h = SEA_FLOOR;
  for (const island of ISLANDS) h = Math.max(h, islandHeight(island, x, z));
  // ripples in the sand under water, little bumps on land
  return lerp(h + simplex2(x * 0.3, z * 0.3) * 0.06, CITY.height, cityWeight(x, z)) - holeDepthAt(x, z);
}

// The island whose middle is closest to this spot.
export function islandAt(x, z) {
  return ISLANDS.reduce((best, island) => (Math.hypot(x - island.x, z - island.z) < Math.hypot(x - best.x, z - best.z) ? island : best));
}

// The spot `distance` metres from the middle of an island, in direction `angle`.
export const pointAt = (angle, distance, island = ISLAND) => ({ x: island.x + Math.cos(angle) * distance, z: island.z + Math.sin(angle) * distance });

// Walk out to sea in direction `angle` until the ground drops to `height`.
// Returns how far from the middle of the island that is.
export function distanceToHeight(angle, height, { from = 0, step = 0.5, max = 400, island = ISLAND } = {}) {
  let distance = from;
  while (distance < max) {
    const { x, z } = pointAt(angle, distance, island);
    if (heightAt(x, z) <= height) break;
    distance += step;
  }
  return distance;
}
