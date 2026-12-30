// How the cars, the bus and the train look. All of them drive towards +x. The
// bus and the train have open windows, so you can look out while you ride.
import * as THREE from 'three';
import { createPainter } from './painter.js';

const TYRE = '#22242a', GLASS = '#9fd4ef';
export const SEAT_HEIGHT = 0.7; // floor of the bus and the train

export function carModel(color) {
  const paint = createPainter();
  paint.box(4.2, 0.8, 2, color, 0, 0.35, 0);
  paint.box(2.3, 0.75, 1.9, GLASS, -0.2, 1.15, 0);
  paint.box(2.4, 0.15, 2, color, -0.2, 1.9, 0);
  for (const x of [-1.4, 1.4]) for (const z of [-1, 1]) paint.wheel(0.42, 0.3, TYRE, x, z);
  for (const z of [-0.6, 0.6]) paint.box(0.1, 0.25, 0.4, '#fff6c0', 2.11, 0.7, z);
  return paint.mesh();
}

// floor, low walls, posts and a roof: a room on wheels
function cabin(paint, { x, length, width, color }) {
  paint.box(length, 0.25, width, '#555a63', x, SEAT_HEIGHT - 0.25, 0);
  for (const z of [-width / 2, width / 2]) {
    paint.box(length, 1.1, 0.12, color, x, SEAT_HEIGHT, z);
    for (let post = -length / 2; post <= length / 2; post += length / 4) paint.box(0.18, 1.2, 0.14, color, x + post, SEAT_HEIGHT + 1.1, z);
  }
  for (const end of [-length / 2, length / 2]) paint.box(0.12, 1.1, width, color, x + end, SEAT_HEIGHT, 0);
  paint.box(length + 0.2, 0.3, width + 0.2, '#f2f2f2', x, SEAT_HEIGHT + 2.3, 0);
}

function wheelsUnder(paint, x, length, width) {
  for (const along of [-length / 2 + 1.2, length / 2 - 1.2]) for (const z of [-width / 2, width / 2]) paint.wheel(0.45, 0.3, TYRE, x + along, z);
}

export function busModel() {
  const paint = createPainter();
  cabin(paint, { x: 0, length: 8, width: 2.6, color: '#e8402f' });
  wheelsUnder(paint, 0, 8, 2.6);
  return paint.mesh();
}

export function trainModel() {
  const paint = createPainter();
  for (const x of [-11, 0, 11]) {
    cabin(paint, { x, length: 10, width: 3, color: x === 11 ? '#f2c230' : '#2b6fd6' });
    wheelsUnder(paint, x, 10, 2.2);
  }
  for (const x of [-5.5, 5.5]) paint.box(1, 0.3, 0.5, TYRE, x, SEAT_HEIGHT - 0.2, 0);
  return paint.mesh();
}

export function stopSign() {
  const paint = createPainter();
  paint.box(0.15, 2.6, 0.15, '#3c4046', 0, 0, 0);
  paint.box(0.9, 0.9, 0.15, '#1f5fd0', 0, 2.4, 0);
  paint.box(0.5, 0.25, 0.2, '#ffffff', 0, 2.75, 0);
  return paint.mesh(new THREE.MeshStandardMaterial({ vertexColors: true }));
}
