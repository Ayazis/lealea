// What a farm looks like, painted into the shared meshes of its brush (see
// city/painter.js). Every function draws one thing around its own place.
import * as THREE from 'three';
import { signBoard } from '../city/buildings.js';

const RED = '#a8382c', TRIM = '#f4efe2', ROOF = '#4d4a4c', WOOD = '#8a6a48', EARTH = '#a58a62', STEEL = '#c3cad0', HAY = '#dcb84e';
const RAIL_HEIGHTS = [0.45, 0.9];
const POST_STEP = 3;
const GATE = 4; // metres of a fence that stay open

// a prism: the outline [[z, y], ...] stretched along x
function prism(paint, outline, length, color, x, y, z) {
  const shape = new THREE.Shape(outline.map(([across, up]) => new THREE.Vector2(across, up)));
  paint.add(new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - length / 2, y, z), color);
}

export function drawBarn({ paint }, { x, z, w, d }) {
  const half = d / 2, wall = 4;
  const gable = (extra, lift) => [[-half - extra, wall - 0.3 * extra], [-half * 0.62 - extra, wall + 2.5 + lift], [0, wall + 4 + lift], [half * 0.62 + extra, wall + 2.5 + lift], [half + extra, wall - 0.3 * extra]];
  paint.box(w, wall, d, RED, x, 0, z);
  prism(paint, gable(0, 0), w, RED, x, 0, z);
  prism(paint, gable(0.45, 0.35), w - 0.8, ROOF, x, 0.05, z);
  // big doors to the yard, with white crosses on them
  for (const side of [-1, 1]) {
    const door = x + side * 1.75, front = z + half;
    paint.box(3.3, 3.6, 0.16, '#8f2d23', door, 0, front);
    for (const y of [0, 3.35]) paint.box(3.3, 0.25, 0.26, TRIM, door, y, front);
    for (const edge of [-1.55, 1.55]) paint.box(0.22, 3.6, 0.26, TRIM, door + edge, 0, front);
    for (const lean of [-1, 1]) paint.add(new THREE.BoxGeometry(0.2, 4.6, 0.22).rotateZ(lean * 0.72).translate(door, 1.8, front), TRIM);
  }
  for (const side of [-1, 1]) paint.box(1.5, 1.4, 0.2, '#ffe9a8', x + side * 5.6, 1.6, z + half);
}

export function drawSilo({ paint }, { x, z, radius, height }) {
  paint.add(new THREE.CylinderGeometry(radius, radius, height, 20).translate(x, height / 2, z), STEEL);
  for (let y = 1.5; y < height; y += 1.5) paint.add(new THREE.CylinderGeometry(radius + 0.06, radius + 0.06, 0.14, 20).translate(x, y, z), '#9aa3ab');
  paint.add(new THREE.SphereGeometry(radius, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, height, z), '#d8453a');
}

// a rail fence around a meadow, with an opening on the side of the road
export function drawFence({ paint }, { x, z, w, d }) {
  const gateSide = Math.sign(-z);
  const rail = (length, alongX, px, pz) => {
    for (const y of RAIL_HEIGHTS) paint.box(alongX ? length : 0.08, 0.13, alongX ? 0.08 : length, WOOD, px, y, pz);
    const posts = Math.max(1, Math.round(length / POST_STEP));
    for (let i = 0; i <= posts; i++) {
      const along = -length / 2 + (i / posts) * length;
      paint.box(0.16, 1.15, 0.16, WOOD, px + (alongX ? along : 0), 0, pz + (alongX ? 0 : along));
    }
  };
  for (const side of [-1, 1]) {
    rail(d, false, x + (side * w) / 2, z);
    if (side !== gateSide) { rail(w, true, x, z + (side * d) / 2); continue; }
    for (const half of [-1, 1]) rail((w - GATE) / 2, true, x + (half * (w + GATE)) / 4, z + (side * d) / 2);
  }
}

export function drawTrough({ paint }, { x, z, w }) {
  paint.box(3, 0.6, 1, STEEL, x + w / 4, 0, z);
  paint.box(2.8, 0.05, 0.8, '#4ab3d8', x + w / 4, 0.57, z);
}

export function drawYard({ paint }, { x, z, w, d }) {
  paint.box(w, 0.05, d, EARTH, x, 0, z);
}

export function drawHay({ paint }, bales) {
  for (const { x, z, radius, top } of bales) {
    paint.add(new THREE.CylinderGeometry(radius, radius, top, 18).translate(x, top / 2, z), HAY);
    for (const share of [0.3, 0.6]) paint.add(new THREE.TorusGeometry(radius * share, 0.05, 5, 16).rotateX(Math.PI / 2).translate(x, top + 0.01, z), '#b8923a');
  }
}

export function drawTractor({ paint }, { x, z }) {
  const wheel = (radius, width, px, pz) => {
    paint.add(new THREE.CylinderGeometry(radius, radius, width, 16).rotateX(Math.PI / 2).translate(px, radius, pz), '#25262a');
    paint.add(new THREE.CylinderGeometry(radius * 0.5, radius * 0.5, width + 0.06, 12).rotateX(Math.PI / 2).translate(px, radius, pz), '#ffd21e');
  };
  for (const side of [-1, 1]) { wheel(0.95, 0.5, x - 0.9, z + side * 1); wheel(0.55, 0.35, x + 1.5, z + side * 0.8); }
  paint.box(2.3, 0.9, 1, '#2f8f3f', x + 1.0, 0.8, z);
  paint.box(1.3, 0.7, 1.5, '#2f8f3f', x - 0.9, 0.9, z);
  paint.box(0.5, 0.6, 0.7, '#2a2a2e', x - 0.9, 1.6, z);
  for (const px of [-1.5, -0.3]) for (const side of [-1, 1]) paint.box(0.09, 1.4, 0.09, '#2a2a2e', x + px, 1.6, z + side * 0.68);
  paint.box(1.6, 0.12, 1.6, '#2f8f3f', x - 0.9, 3, z);
  paint.box(0.13, 1, 0.13, '#3c4046', x + 1.5, 1.7, z + 0.2);
  for (const side of [-1, 1]) paint.box(0.1, 0.22, 0.22, '#fff6c0', x + 2.16, 1.3, z + side * 0.3);
}

// the scarecrow in the middle of the maze: more funny than scary
export function drawScarecrow({ paint }, { x, z }) {
  paint.box(0.12, 2.2, 0.12, WOOD, x, 0, z);
  paint.box(2, 0.1, 0.1, WOOD, x, 1.5, z);
  paint.box(0.75, 0.85, 0.35, '#3f78c4', x, 0.85, z);
  for (const side of [-1, 1]) {
    paint.box(0.65, 0.26, 0.28, '#3f78c4', x + side * 0.66, 1.4, z);
    for (const lean of [-0.4, 0, 0.4]) paint.add(new THREE.CylinderGeometry(0.02, 0.01, 0.3, 4).rotateZ(Math.PI / 2 + lean).translate(x + side * 1.12, 1.52 + lean * 0.2, z), HAY);
    paint.ball(0.045, '#26201c', x + side * 0.1, 2.05, z + 0.24);
    paint.ball(0.05, '#f08a7a', x + side * 0.17, 1.94, z + 0.2);
  }
  paint.box(0.2, 0.2, 0.05, '#e8c23c', x - 0.12, 1.1, z + 0.18); // a patch on its coat
  paint.add(new THREE.SphereGeometry(0.28, 14, 10).translate(x, 2, z), '#ecd3a0');
  paint.add(new THREE.ConeGeometry(0.05, 0.22, 6).rotateX(Math.PI / 2).translate(x, 1.98, z + 0.36), '#f58a1f');
  paint.box(0.2, 0.03, 0.03, '#a5402c', x, 1.87, z + 0.25);
  paint.add(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 16).translate(x, 2.2, z), '#b98a3a');
  paint.add(new THREE.CylinderGeometry(0.2, 0.29, 0.34, 14).translate(x, 2.4, z), '#b98a3a');
}

// the name of the farm on two posts, next to the road
export function drawFarmSign({ paint }, group, { x, z, text, color = '#5a7a2c' }) {
  for (const side of [-1, 1]) paint.box(0.16, 2.6, 0.16, WOOD, x + side * 3.7, 0, z);
  const y = 2.15;
  for (const face of [1, -1]) {
    const board = signBoard(text, 7.4, color);
    board.position.set(x, y, z + face * 0.1);
    board.rotation.y = face > 0 ? 0 : Math.PI;
    group.add(board);
  }
  paint.box(7.4, 0.93, 0.12, WOOD, x, y - 0.465, z);
}

export function drawRoad({ paint }, { length, width }) {
  paint.box(length, 0.05, width, '#6b665f', 0, 0, 0);
  for (const side of [-1, 1]) paint.box(length, 0.06, 0.18, '#d9d4c6', 0, 0, side * (width / 2 - 0.25));
}
