// Things you cannot walk through, but can stand on: walls, roofs, steps, rocks.
// A solid is { x, z, top } with { w, d, yaw? } for a box or { radius } for
// something round. `bottom`: you can walk under it (a diving board); `onlyFloor`: it
// never pushes you away, you can only stand on it (the roof over your head).

const STEP_UP = 1.5; // metres: something lower than this you just step onto
const HEAD = 1.8;

// the spot as seen from the middle of a box, along its own sides
function toBox({ x, z, yaw = 0 }, px, pz) {
  const dx = px - x, dz = pz - z, cos = Math.cos(yaw), sin = Math.sin(yaw);
  return { along: dx * cos - dz * sin, across: dx * sin + dz * cos };
}

function isInside(solid, x, z, margin) {
  if (solid.radius) return Math.hypot(x - solid.x, z - solid.z) < solid.radius + margin;
  const { along, across } = toBox(solid, x, z);
  return Math.abs(along) < solid.w / 2 + margin && Math.abs(across) < solid.d / 2 + margin;
}

function pushOutOfRound(solid, pos, margin) {
  const dx = pos.x - solid.x, dz = pos.z - solid.z;
  const distance = Math.hypot(dx, dz) || 1;
  pos.x = solid.x + (dx / distance) * (solid.radius + margin);
  pos.z = solid.z + (dz / distance) * (solid.radius + margin);
}

// out through the side that is closest
function pushOutOfBox(solid, pos, margin) {
  const { along, across } = toBox(solid, pos.x, pos.z);
  const toX = (Math.sign(along) || 1) * (solid.w / 2 + margin) - along, toZ = (Math.sign(across) || 1) * (solid.d / 2 + margin) - across;
  const [moveX, moveZ] = Math.abs(toX) < Math.abs(toZ) ? [toX, 0] : [0, toZ];
  const cos = Math.cos(solid.yaw ?? 0), sin = Math.sin(solid.yaw ?? 0);
  pos.x += moveX * cos + moveZ * sin;
  pos.z += -moveX * sin + moveZ * cos;
}

// a circle around all solids: outside of it there is nothing to check
function circleAround(solids) {
  if (!solids.length) return { x: 0, z: 0, reach: -Infinity };
  const middle = { x: solids.reduce((sum, { x }) => sum + x, 0) / solids.length, z: solids.reduce((sum, { z }) => sum + z, 0) / solids.length };
  const size = ({ w = 0, d = 0, radius = 0 }) => Math.max(radius, Math.hypot(w, d) / 2) + 1;
  return { ...middle, reach: Math.max(...solids.map((solid) => Math.hypot(solid.x - middle.x, solid.z - middle.z) + size(solid))) };
}

// a landform for the player (see player.js)
export function createSolids(solids) {
  const around = circleAround(solids);
  const nothingHere = (x, z) => Math.hypot(x - around.x, z - around.z) > around.reach;
  return {
    floorAt(x, z, y) {
      if (nothingHere(x, z)) return -Infinity;
      return solids.reduce((floor, solid) => (y > solid.top - STEP_UP && solid.top > floor && isInside(solid, x, z, 0) ? solid.top : floor), -Infinity);
    },
    pushOut(pos, margin) {
      if (nothingHere(pos.x, pos.z)) return;
      for (const solid of solids) {
        if (solid.onlyFloor || pos.y > solid.top - STEP_UP || pos.y + HEAD < (solid.bottom ?? -Infinity) || !isInside(solid, pos.x, pos.z, margin)) continue;
        if (solid.radius) pushOutOfRound(solid, pos, margin); else pushOutOfBox(solid, pos, margin);
      }
    },
  };
}
