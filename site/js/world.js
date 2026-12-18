// The shape of the world: how high is the ground at any spot?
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

// The spot `distance` metres from the middle of the island, in direction `angle`.
export const pointAt = (angle, distance) => ({ x: Math.cos(angle) * distance, z: Math.sin(angle) * distance });

// Walk out to sea in direction `angle` until the ground drops to `height`.
// Returns how far from the middle of the island that is.
export function distanceToHeight(angle, height, { from = 0, step = 0.5, max = 400 } = {}) {
  let distance = from;
  while (distance < max) {
    const { x, z } = pointAt(angle, distance);
    if (heightAt(x, z) <= height) break;
    distance += step;
  }
  return distance;
}

export const ISLANDS = [ISLAND];

// The island whose middle is closest to this spot.
export function nearestIsland({ x, z }) {
  return ISLANDS.reduce((best, island) =>
    (Math.hypot(x - island.x, z - island.z) < Math.hypot(x - best.x, z - best.z) ? island : best));
}
