// The shape of the world: how high is the ground at any spot?
import { fbm, simplex2, smoothstep, lerp, clamp } from './noise.js';

export const WATER_LEVEL = 0;
export const SEA_FLOOR = -14;

// All the land: the island where you start, three other islands and the mainland far away.
// `seed` makes every coast and every hill different.
// (New land goes at the end: saved games know the trees on it by their number.)
export const ISLANDS = [
  { name: 'Het Verlaten Eiland', x: 0, z: 0, radius: 130, hill: 22, seed: 0 },
  { name: 'Koraaleiland', x: 560, z: -190, radius: 95, hill: 15, seed: 1 },
  { name: 'Bosland', x: -430, z: 520, radius: 110, hill: 26, seed: 2 },
  // no island: the land goes on and on to the north. (x, z) lies `radius` metres inland, in the middle of the part where things live
  { name: 'Het Vasteland', x: -110, z: -1100, radius: 300, hill: 9, seed: 3, mainland: true },
  { name: 'Bergeiland', x: 640, z: 520, radius: 150, hill: 14, seed: 4 },
];
export const ISLAND = ISLANDS[0]; // where you start
export const MAINLAND = ISLANDS.find((island) => island.mainland);
export const COAST_LENGTH = 2 * Math.PI * MAINLAND.radius; // metres of its coast where things live
export const MAINLAND_DEPTH = 420; // metres that trees and animals go further inland than (x, z)

// The giant mountain on its own island: where it stands and how wide its foot is.
export const MOUNTAIN = { x: 640, z: 520, radius: 80 };

// Flat rectangles of ground on the mainland, all just as high: the city, two farms and the road between them.
const LEVEL = 6;
export const CITY = { x: -110, z: -985, halfWidth: 150, halfDepth: 90, height: LEVEL };
export const FARMS = [
  { x: 150, z: -985, halfWidth: 70, halfDepth: 75, height: LEVEL },
  { x: -375, z: -985, halfWidth: 70, halfDepth: 75, height: LEVEL },
];
export const ROAD = { x: -112, z: -985, halfWidth: 335, halfDepth: 6, height: LEVEL };
const FLATS = [CITY, ...FARMS, ROAD];
const FLAT_SLOPE = 25; // metres in which the land around them comes down to it
const FLATS_END = Math.max(...FLATS.map(({ z, halfDepth }) => z + halfDepth)) + FLAT_SLOPE;

const inside = (flat, x, z, margin = 0) => Math.abs(x - flat.x) <= flat.halfWidth + margin && Math.abs(z - flat.z) <= flat.halfDepth + margin;
export const inCity = (x, z, margin = 0) => inside(CITY, x, z, margin);
export const onRoad = (x, z, margin = 0) => inside(ROAD, x, z, margin);
// people live here: no wild trees, brooks or animals
export const isBuiltUp = (x, z, margin = 0) => FLATS.some((flat) => inside(flat, x, z, margin));

// 1 = on the flat ground of the city or a farm, 0 = untouched land
function flatWeight(x, z) {
  if (z > FLATS_END) return 0; // (all other islands: saves a lot of work)
  let away = FLAT_SLOPE;
  for (const flat of FLATS) {
    const dx = Math.max(Math.abs(x - flat.x) - flat.halfWidth, 0), dz = Math.max(Math.abs(z - flat.z) - flat.halfDepth, 0);
    away = Math.min(away, Math.hypot(dx, dz));
  }
  return 1 - smoothstep(0, FLAT_SLOPE, away);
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

// The coast of the mainland runs from west to east as far as you can see: bays
// and capes, and far away from the city even bigger ones.
function findCoastZ(x) {
  const bays = fbm(x * 0.006 + 11.3, 4.7, 3) * 45;
  const capes = simplex2(x * 0.0017, 7.3) * 110 * smoothstep(350, 900, Math.abs(x - CITY.x));
  return MAINLAND.z + MAINLAND.radius + bays + capes;
}

// it is asked for so often that it is worked out once, for every metre
const COAST_FROM = -4500, COAST_UNTIL = 4500;
let coastTable = null;
function coastZ(x) {
  coastTable ??= Float32Array.from({ length: COAST_UNTIL - COAST_FROM + 2 }, (_, i) => findCoastZ(COAST_FROM + i));
  const at = clamp(x, COAST_FROM, COAST_UNTIL) - COAST_FROM, i = Math.floor(at);
  return lerp(coastTable[i], coastTable[i + 1], at - i);
}

// The part of the mainland with trees and animals. Outside of it the ground has no
// small bumps, so its mesh can be coarse (see island.js).
export const LIVELY = { x1: MAINLAND.x - COAST_LENGTH / 2, x2: MAINLAND.x + COAST_LENGTH / 2, z1: MAINLAND.z - MAINLAND_DEPTH };
const metresInsideLively = (x, z) => Math.min(x - LIVELY.x1, LIVELY.x2 - x, z - LIVELY.z1);

function mainlandHeight({ radius, hill }, x, z) {
  if (z > MAINLAND.z + radius * FAR + 100) return SEA_FLOOR;
  const t = (coastZ(x) - z) / radius; // 0 = shore, < 0 = sea
  let h = lerp(SEA_FLOOR, 1.0, smoothstep(-0.4, 0.06, t));
  // then long, low hills: good land for farmers
  h += smoothstep(0.09, 0.42, t) * (3 + hill * (fbm(x * 0.0045 + 3.1, z * 0.0045 + 8.4, 2) * 0.5 + 0.5));
  h += fbm(x * 0.08, z * 0.08, 3) * 0.6 * smoothstep(-0.05, 0.2, t) * smoothstep(0, 60, metresInsideLively(x, z));
  return h;
}

// Height of one island's ground at world x/z (the sea floor if the island is far away).
function islandHeight(island, x, z) {
  if (island.mainland) return mainlandHeight(island, x, z);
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

const plots = []; // made level to build on: { x, z, yaw, w, d, height }
const BANK = 4; // metres in which the ground around a plot goes back to its own height
export function levelGround(plot) { plots.push(plot); }

function onPlots(height, x, z) {
  for (const plot of plots) {
    const dx = x - plot.x, dz = z - plot.z, cos = Math.cos(plot.yaw), sin = Math.sin(plot.yaw);
    const away = Math.hypot(Math.max(Math.abs(dx * cos - dz * sin) - plot.w / 2, 0), Math.max(Math.abs(dx * sin + dz * cos) - plot.d / 2, 0));
    if (away < BANK) height = lerp(plot.height, height, smoothstep(0, BANK, away));
  }
  return height;
}

// Height of the ground (metres, sea level = 0) at world x/z.
export function heightAt(x, z) {
  let h = SEA_FLOOR;
  for (const island of ISLANDS) h = Math.max(h, islandHeight(island, x, z));
  // ripples in the sand under water, little bumps on land
  const ground = lerp(h + simplex2(x * 0.3, z * 0.3) * 0.06, LEVEL, flatWeight(x, z));
  return onPlots(ground, x, z) - holeDepthAt(x, z);
}

// how far you are from the middle of an island (or from the line that is the middle of the mainland)
const distanceFrom = (island, x, z) => (island.mainland ? Math.max(0, z - island.z) : Math.hypot(x - island.x, z - island.z));

// The island whose middle is closest to this spot.
export function islandAt(x, z) {
  return ISLANDS.reduce((best, island) => (distanceFrom(island, x, z) < distanceFrom(best, x, z) ? island : best));
}

const FULL_TURN = Math.PI * 2;
const shareOfTurn = (angle) => ((angle / FULL_TURN) % 1 + 1) % 1;

// The spot `distance` metres from the middle of an island, in direction `angle`.
// The mainland has no middle: there `angle` goes along the coast (0 = west, a full
// turn = east) and `distance` towards the sea. So everything that works all around
// an island works all along that coast too.
export function pointAt(angle, distance, island = ISLAND) {
  if (island.mainland) return { x: island.x + (shareOfTurn(angle) - 0.5) * COAST_LENGTH, z: island.z + distance };
  return { x: island.x + Math.cos(angle) * distance, z: island.z + Math.sin(angle) * distance };
}

// the other way around: the angle and distance of a spot
export function polarOf(x, z, island = ISLAND) {
  if (!island.mainland) return { angle: Math.atan2(z - island.z, x - island.x), distance: Math.hypot(x - island.x, z - island.z) };
  return { angle: clamp((x - island.x) / COAST_LENGTH + 0.5, 0, 0.9999) * FULL_TURN, distance: z - island.z };
}

// A random spot on an island; `reach`: how far it may be from the middle, in radii.
export function randomSpotOn(island, rng, reach = 1) {
  const angle = rng() * FULL_TURN, out = rng();
  return pointAt(angle, island.mainland ? lerp(-MAINLAND_DEPTH, island.radius * reach, out) : Math.sqrt(out) * island.radius * reach, island);
}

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
