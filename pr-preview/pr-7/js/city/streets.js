// The ground of the city: streets, pavements, the railway, lamps, park trees,
// the school yard and the wall you may spray on.
import { SCHOOL_YARD, SPRAY_WALL, STREETS_X, STREETS_Z, TRACK_Z } from './layout.js';

const ASPHALT = '#4a4d52', PAVEMENT = '#b9b2a6', LINE = '#f2f2ee';
const HALF_LENGTH = 150, NORTH = -90, SOUTH = 62;

function roads(paint) {
  const middle = (NORTH + SOUTH) / 2, length = SOUTH - NORTH;
  // pavements first, a bit lower, so the asphalt covers them at the crossings
  for (const z of STREETS_X) paint.box(2 * HALF_LENGTH, 0.06, 16, PAVEMENT, 0, 0, z);
  for (const x of STREETS_Z) paint.box(16, 0.065, length, PAVEMENT, x, 0, middle);
  for (const z of STREETS_X) paint.box(2 * HALF_LENGTH, 0.08, 10, ASPHALT, 0, 0, z);
  for (const x of STREETS_Z) paint.box(10, 0.085, length, ASPHALT, x, 0, middle);
}

const nearCrossing = (value, streets) => streets.some((street) => Math.abs(value - street) < 9);

function stripes(paint) {
  for (const z of STREETS_X) for (let x = -HALF_LENGTH + 2; x < HALF_LENGTH; x += 5) {
    if (!nearCrossing(x, STREETS_Z)) paint.box(2, 0.1, 0.2, LINE, x, 0, z);
  }
  for (const x of STREETS_Z) for (let z = NORTH + 2; z < SOUTH; z += 5) {
    if (!nearCrossing(z, STREETS_X)) paint.box(0.2, 0.1, 2, LINE, x, 0, z);
  }
  // zebra crossings
  for (const x of STREETS_Z) for (const z of STREETS_X) {
    for (let i = -4; i <= 4; i += 1.6) {
      paint.box(2.6, 0.11, 0.8, LINE, x - 7, 0, z + i);
      paint.box(0.8, 0.11, 2.6, LINE, x + i, 0, z - 7);
    }
  }
}

function railway(paint) {
  paint.box(2 * HALF_LENGTH, 0.05, 4, '#8b8176', 0, 0, TRACK_Z);
  for (let x = -HALF_LENGTH; x <= HALF_LENGTH; x += 1.5) paint.box(0.5, 0.1, 3, '#6b4a32', x, 0, TRACK_Z);
  for (const side of [-0.9, 0.9]) paint.box(2 * HALF_LENGTH, 0.2, 0.15, '#a9adb3', 0, 0, TRACK_Z + side);
  paint.box(44, 0.35, 6, '#cfc8ba', 0, 0, TRACK_Z - 5); // the platform
}

function lamps({ paint, lit }) {
  for (const z of STREETS_X) for (let x = -HALF_LENGTH + 15; x < HALF_LENGTH; x += 30) {
    if (nearCrossing(x, STREETS_Z)) continue;
    paint.box(0.2, 4.5, 0.2, '#3c4046', x, 0, z + 7);
    lit.ball(0.4, '#ffeaa0', x, 4.7, z + 7);
  }
}

function parkTree(paint, x, z) {
  paint.box(0.5, 2, 0.5, '#7a5230', x, 0, z);
  paint.ball(1.8, '#4f8a35', x, 3.2, z);
}

function park({ paint }) {
  for (let x = -138; x <= -40; x += 14) for (const z of [68, 76]) parkTree(paint, x + (z % 3) * 2, z);
  for (let x = 40; x <= 138; x += 14) for (const z of [68, 75]) parkTree(paint, x - (z % 3) * 2, z);
}

function schoolYard({ paint }) {
  const { x1, x2, z1, z2 } = SCHOOL_YARD;
  paint.box(x2 - x1, 0.07, z2 - z1, '#d8a27a', (x1 + x2) / 2, 0, (z1 + z2) / 2);
  // hopscotch
  for (let i = 0; i < 6; i++) paint.box(0.9, 0.09, 0.9, i % 2 ? '#ffd21e' : '#30b8f0', x1 + 5 + i, 0, z2 - 2.5);
  // a slide
  paint.box(1, 2, 1, '#e0503c', x2 - 5, 0, z1 + 3);
  for (let i = 0; i < 6; i++) paint.box(0.8, 0.25, 0.8, '#ffd21e', x2 - 5, 1.7 - i * 0.3, z1 + 4 + i * 0.7);
}

function sprayWall({ paint }) {
  const { x, z, width, height } = SPRAY_WALL;
  paint.box(width, height, 0.4, '#e8e4dc', x, 0, z);
}

export function drawStreets(brush) {
  roads(brush.paint);
  stripes(brush.paint);
  railway(brush.paint);
  lamps(brush);
  park(brush);
  schoolYard(brush);
  sprayWall(brush);
}
