// Handy spots around the stretch of beach where the player starts.
import { rand } from './noise.js';
import { distanceToHeight, heightAt, ISLAND, pointAt, WATER_LEVEL } from './world.js';

const LAND_TRIES = 300;

export function createPlaces({ pos, yaw }) {
  const spawnAngle = Math.atan2(pos.z, pos.x);
  const spawnDistance = Math.hypot(pos.x, pos.z);
  // `inland` metres from the shore in direction `angle` (negative = out at sea)
  const shore = (angle, inland) => pointAt(angle, distanceToHeight(angle, WATER_LEVEL) - inland);
  // `ahead` metres in front of the player, `right` metres to the side
  function start(ahead, right) {
    let x = pos.x - Math.sin(yaw) * ahead + Math.cos(yaw) * right;
    let z = pos.z - Math.cos(yaw) * ahead - Math.sin(yaw) * right;
    // in the sea? move back towards the player until it is dry
    while (heightAt(x, z) < 0.4) { x += (pos.x - x) * 0.1; z += (pos.z - z) * 0.1; }
    return { x, z };
  }
  return {
    angle: spawnAngle, // direction of the start, seen from the middle of the island
    shore,
    start,
    // `along` metres along the beach where the player starts
    beach: (along, inland) => shore(spawnAngle + along / spawnDistance, inland),
    // a random dry spot anywhere on the island, between these two heights
    land(lowest, highest) {
      for (let tries = 0; tries < LAND_TRIES; tries++) {
        const spot = pointAt(rand(0, Math.PI * 2), Math.sqrt(Math.random()) * ISLAND.radius);
        const height = heightAt(spot.x, spot.z);
        if (height >= lowest && height <= highest) return spot;
      }
      return start(10, 0); // no such place: stay close to the player
    },
  };
}

