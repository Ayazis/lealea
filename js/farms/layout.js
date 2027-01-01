// What lies where on a farm. All places are in metres from the middle of the
// farm: x goes east, z goes south. The road runs through the middle (z = 0).
// Rectangles are { x, z, w, d }: their middle, width and depth.
import { FARMS, onRoad } from '../world.js';

const EVERY_FARM = {
  barn: { x: -30, z: -28, w: 16, d: 12 },
  house: { x: 4, z: -26, w: 11, d: 8 },
  silo: { x: -43, z: -29, radius: 2.6, height: 11 },
  yard: { x: -14, z: -19, w: 62, d: 26 },
  orchard: { x: 42, z: -34, w: 40, d: 44 }, // apple trees
};

export const FARM_PLANS = [
  { ...FARMS[0], name: '🐮 Boerderij De Blije Koe', ...EVERY_FARM, corn: { x: 34, z: 40, w: 52, d: 52 }, meadows: [{ x: -32, z: 40, w: 60, d: 54, animals: 'cow' }, { x: -18, z: -56, w: 66, d: 26, animals: 'sheep' }] },
  { ...FARMS[1], name: '🌽 Boerderij Het Maïsdoolhof', ...EVERY_FARM, corn: { x: -34, z: 40, w: 52, d: 52 }, meadows: [{ x: 32, z: 40, w: 60, d: 54, animals: 'sheep' }, { x: -18, z: -56, w: 66, d: 26, animals: 'cow' }] },
];

const within = (rect, x, z) => Math.abs(x - rect.x) < rect.w / 2 && Math.abs(z - rect.z) < rect.d / 2;

// earth or stones here, so no grass
export const isBare = (x, z) => onRoad(x, z)
  || FARM_PLANS.some((farm) => within(farm.yard, x - farm.x, z - farm.z) || within(farm.corn, x - farm.x, z - farm.z) || within(farm.barn, x - farm.x, z - farm.z));

// the corn grows in rows on squares of this many metres; these squares are the paths of the maze
export const MAZE = [
  '#############',
  '#...#.......#',
  '#.#.#.#####.#',
  '#.#...#...#.#',
  '#.#####.#.#.#',
  '#.....#.#...#',
  '#####.#.#####',
  '#...#.#.....#',
  '#.#.#.#####.#',
  '#.#...#.....#',
  '#.#####.###.#',
  '#.......#...#',
  '######.######',
].map((row) => [...row].map((square) => square !== '#'));
export const MAZE_SQUARE = 4;
