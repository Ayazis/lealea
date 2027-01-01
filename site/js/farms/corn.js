// The corn field: taller than you, in rows, with a maze cut through it. `corn`
// is the field on the farm; all places are in metres from the middle of the farm.
import * as THREE from 'three';
import { shades } from '../animals/paint.js';
import { leafMaterials } from '../nature/leaf-material.js';
import { SHEET } from '../nature/leaf-textures.js';
import { ShapeCollector } from '../nature/shape-collector.js';
import { mulberry32 } from '../noise.js';
import { frond } from '../tree-models.js';
import { MAZE, MAZE_SQUARE } from './layout.js';

const ROWS = 4, IN_A_ROW = 5; // stalks in one square
const TALL = 2.6;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const isPath = (row, column) => Boolean(MAZE[row]?.[column]);

// the field lies next to the road, so its way in is on that side
const placeOf = ({ x, z, w, d }, row, column) => ({ x: x - w / 2 + (column + 0.5) * MAZE_SQUARE, z: z + d / 2 - (row + 0.5) * MAZE_SQUARE });

// the path square that is the longest walk from the way in
function deepestSquare() {
  const row = MAZE.length - 1, column = MAZE[row].indexOf(true);
  const seen = new Set([`${row},${column}`]);
  const queue = [{ row, column }];
  let last = queue[0];
  for (const square of queue) { // (grows while we walk through it)
    last = square;
    for (const [down, right] of SIDES) {
      const next = { row: square.row + down, column: square.column + right }, key = `${next.row},${next.column}`;
      if (!isPath(next.row, next.column) || seen.has(key)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return last;
}
const HEART = deepestSquare();
export const mazeHeart = (corn) => placeOf(corn, HEART.row, HEART.column);

function stalkGeometry() {
  const shape = new ShapeCollector();
  const [stem, dark, light, cob, silk] = shades('#8fa04a', '#4f8a32', '#a9c65a', '#f2c53a', '#c98a4a');
  shape.add(new THREE.CylinderGeometry(0.018, 0.03, TALL, 5, 3, true).translate(0, TALL / 2, 0), { color: stem, sway: (x, y) => 0.01 * y });
  for (let i = 0; i < 8; i++) {
    const y = 0.35 + i * 0.27;
    const leaf = frond({ length: 0.85, width: 0.11, rise: 0.8, droop: 0.95, parts: 3 }).rotateY(i * Math.PI + i * 0.35).translate(0, y, 0);
    shape.add(leaf, { sway: 0.05, color: (px, py, pz, out) => out.copy(dark).lerp(light, Math.min(1, Math.hypot(px, pz) * 1.3)) });
  }
  shape.add(new THREE.CylinderGeometry(0.02, 0.05, 0.26, 7).rotateZ(-0.45).translate(0.09, 1.3, 0), { color: cob, sway: 0.02 });
  shape.add(new THREE.ConeGeometry(0.03, 0.12, 5).rotateZ(-0.45).translate(0.17, 1.47, 0), { color: silk, sway: 0.02 });
  for (const lean of [-0.4, 0, 0.4]) shape.add(new THREE.ConeGeometry(0.014, 0.42, 4).translate(0, 0.2, 0).rotateZ(lean).translate(0, TALL - 0.05, 0), { color: silk, sheet: SHEET.solid, sway: 0.05 });
  return shape.build();
}

export function createCorn(corn, geometry = stalkGeometry()) {
  const rng = mulberry32(17);
  const dummy = new THREE.Object3D();
  const matrices = [];
  const solids = [];
  MAZE.forEach((row, r) => row.forEach((path, c) => {
    if (path) return;
    const { x, z } = placeOf(corn, r, c);
    solids.push({ x, z, w: MAZE_SQUARE, d: MAZE_SQUARE, top: TALL });
    for (let i = 0; i < ROWS * IN_A_ROW; i++) {
      dummy.position.set(x + ((i % IN_A_ROW) - 2) * 0.8 + (rng() - 0.5) * 0.3, 0, z + (Math.floor(i / IN_A_ROW) - 1.5) * 1 + (rng() - 0.5) * 0.3);
      dummy.rotation.y = rng() * Math.PI * 2;
      dummy.scale.setScalar(0.85 + rng() * 0.3);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }
  }));
  const { material, shadow } = leafMaterials();
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  mesh.customDepthMaterial = shadow;
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, solids };
}
