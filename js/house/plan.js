// The plan of the brick house, in metres from its middle; the front door is on
// the +z side. Two rooms: on the left (-x) you sleep, on the right is the reading room.

export const SIZE = { w: 8.4, d: 6 };
export const FLOOR = 0.12, WALL_TOP = 3.1, WALL = 0.28;
export const RIDGE = 5.3; // metres: the top of the roof
export const EAVES = 0.55; // metres that the roof sticks out
const DOOR = { w: 1.35, top: 2.3 }, WINDOW = { w: 1.3, bottom: 1, top: 2.15 };
const HALF = { x: SIZE.w / 2 - WALL / 2, z: SIZE.d / 2 - WALL / 2 };
export const DOOR_X = -1.9; // the front door opens into the bedroom
export const PARTITION_X = -0.35;
export const INNER_DOOR_Z = 1.45;
export const BOOKCASE = { x: 3.0, z: -HALF.z + 0.36, w: 2.1, d: 0.42, top: 2.45 };
export const CHAIR = { x: 1.5, z: -0.7 };
export const BED = { x: -3.1, z: -1.55, w: 1.35, d: 2.3, top: 0.68 };
export const CHIMNEY = { x: 2.6, z: -1.3 };

// openings in a wall: `at` along the wall
const door = (at) => ({ at, w: DOOR.w, bottom: 0, top: DOOR.top });
const pane = (at) => ({ at, w: WINDOW.w, bottom: WINDOW.bottom, top: WINDOW.top });

// `turned`: this wall runs along z instead of x
const WALLS = [
  { x: 0, z: HALF.z, length: SIZE.w, openings: [door(DOOR_X), pane(0.9), pane(2.9)] },
  { x: 0, z: -HALF.z, length: SIZE.w, openings: [pane(-1.6), pane(1.1)] },
  { x: -HALF.x, z: 0, length: SIZE.d - 2 * WALL, turned: true, openings: [pane(0.9)] },
  { x: HALF.x, z: 0, length: SIZE.d - 2 * WALL, turned: true, openings: [pane(0.9)] },
];
const PARTITION = { x: PARTITION_X, z: 0, length: SIZE.d - 2 * WALL, turned: true, openings: [door(INNER_DOOR_Z)] };

// one wall as blocks around its openings: { x, z, w, d, bottom, top }
function blocksOf({ x, z, length, turned = false, openings }, thick) {
  const blocks = [];
  const block = (from, to, bottom, top) => {
    if (to - from < 0.01 || top - bottom < 0.01) return;
    const middle = (from + to) / 2, long = to - from;
    blocks.push(turned ? { x, z: z + middle, w: thick, d: long, bottom, top } : { x: x + middle, z, w: long, d: thick, bottom, top });
  };
  let from = -length / 2;
  for (const { at, w, bottom, top } of [...openings].sort((a, b) => a.at - b.at)) {
    block(from, at - w / 2, 0, WALL_TOP);
    block(at - w / 2, at + w / 2, 0, bottom);
    block(at - w / 2, at + w / 2, top, WALL_TOP);
    from = at + w / 2;
  }
  block(from, length / 2, 0, WALL_TOP);
  return blocks;
}

export const outerBlocks = () => WALLS.flatMap((wall) => blocksOf(wall, WALL));
export const innerBlocks = () => blocksOf(PARTITION, 0.14);

// where the glass is
export const windowPlaces = () => WALLS.flatMap(({ x, z, turned = false, openings }) => openings
  .filter(({ bottom }) => bottom > 0)
  .map(({ at, w, bottom, top }) => ({ x: turned ? x : x + at, z: turned ? z + at : z, w, bottom, top, turned })));

const furniture = [
  { ...BOOKCASE, bottom: 0 }, { ...BED, bottom: 0 }, { x: CHAIR.x, z: CHAIR.z, w: 0.95, d: 0.95, bottom: 0, top: 0.55 },
];

// what you bump into and stand on, for each finished step of the building
export function solidsFor(step) {
  const solids = [{ x: 0, z: 0, w: SIZE.w + 0.5, d: SIZE.d + 0.5, top: FLOOR }];
  if (step >= 2) solids.push(...outerBlocks(), ...innerBlocks());
  if (step >= 3) { // the roof, in stairs that follow its slope
    const STRIPS = 6, half = SIZE.d / 2 + EAVES;
    for (let i = 0; i < STRIPS; i++) {
      const top = WALL_TOP + ((i + 0.5) / STRIPS) * (RIDGE - WALL_TOP), deep = half / STRIPS;
      for (const side of [-1, 1]) solids.push({ x: 0, z: side * (half - (i + 0.5) * deep), w: SIZE.w + 2 * EAVES, d: deep, top, onlyFloor: true });
    }
  }
  if (step >= 4) solids.push(...furniture);
  return solids;
}
