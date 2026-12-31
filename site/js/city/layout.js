// What stands where in the city. All places are in metres from the middle of the
// city: x goes east, z goes south. `face`: 1 = the front looks south, -1 = north.

export const STREETS_X = [-55, 0, 55]; // z of the streets that run east-west
export const STREETS_Z = [-100, 0, 100]; // x of the streets that run north-south
export const TRACK_Z = 80;

const FLAT_COLORS = ['#d9b48f', '#b9c4cc', '#c9765a', '#e8d9a8', '#9fb8a0', '#d6a0a0'];
const HOUSE_COLORS = ['#b5553c', '#e9e0c9', '#c98a4b', '#8fa9b8', '#d9c07a', '#a86a6a'];

const flats = [[-126, 5], [-68, 8], [-32, 6], [32, 7], [68, 5], [126, 8]].map(([x, floors], i) => ({
  kind: 'flat', x, z: -76, w: 24, d: 14, floors, face: 1, color: FLAT_COLORS[i],
}));

const houseRow = (xs, z, face, first) => xs.map((x, i) => ({
  kind: 'house', x, z, w: 10, d: 9, floors: 2, face, color: HOUSE_COLORS[(first + i) % HOUSE_COLORS.length],
}));

const shop = (x, sign, color, treat) => ({ kind: 'shop', x, z: -16, w: 16, d: 12, floors: 2, face: 1, color, sign, treat });

// `treat`: what you can do at the door
export const BUILDINGS = [
  ...flats,
  { kind: 'burger', x: 126, z: 22, w: 26, d: 14, floors: 1, face: -1, color: '#f4ead8', sign: '🍔 Mc Smikkel', treat: 'burger' },
  ...houseRow([20, 40, 60, 80], -38, -1, 0),
  ...houseRow([-135, -117], 17, -1, 2), ...houseRow([-135, -117], 38, 1, 4),
  ...houseRow([-80, -62, -44, -26], 17, -1, 1), ...houseRow([-80, -62, -44, -26], 38, 1, 3),
  shop(17, '🥐 Bakker Bol', '#e9c88f', 'bakery'),
  shop(37, '🍦 IJssalon Smul', '#f4b6cf', 'icecream'),
  shop(59, '🧸 Speelgoed', '#9fd0ee', 'toys'),
  shop(81, '🛒 Supermarkt', '#f0e27a', 'market'),
  { kind: 'gym', x: -126, z: -22, w: 28, d: 18, floors: 2, face: 1, color: '#7d8a99', sign: '💪 Sportschool', treat: 'gym' },
  { kind: 'school', x: -52, z: -35, w: 50, d: 15, floors: 2, face: 1, color: '#c8694a', sign: '🌈 Basisschool De Regenboog', treat: 'school' },
  { kind: 'college', x: 50, z: 28, w: 60, d: 20, floors: 4, face: -1, color: '#e4ddcc', sign: '🎓 Hogeschool', treat: 'college' },
  { kind: 'spray', x: 126, z: -34, w: 26, d: 14, floors: 2, face: 1, color: '#8d6bc4', sign: '🎨 Spuitschool', treat: 'spray' },
  { kind: 'station', x: 0, z: 68, w: 30, d: 7, floors: 2, face: -1, color: '#b98a5a', sign: '🚆 Station', treat: null },
];

export const SCHOOL_YARD = { x1: -74, x2: -30, z1: -24, z2: -11 };
export const SPRAY_WALL = { x: 126, z: -16, width: 22, height: 3.2 };
