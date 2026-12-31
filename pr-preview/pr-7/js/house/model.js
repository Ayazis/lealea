// What the brick house looks like, in four building steps: the floor, the walls,
// the roof with its tiles, and everything inside. See plan.js for what is where.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { createPainter } from '../city/painter.js';
import { matte } from '../materials.js';
import { mulberry32 } from '../noise.js';
import { mergeShapes } from '../shaping/merge.js';
import { boardMaterial, brickMaterial, scaleTexture } from './materials.js';
import { BED, BOOKCASE, CHAIR, CHIMNEY, DOOR_X, EAVES, FLOOR, innerBlocks, outerBlocks, RIDGE, SIZE, WALL, WALL_TOP, windowPlaces } from './plan.js';

const FOUNDATION = 1.6; // metres down into the ground, for on a slope
const TILE = { wide: 0.25, long: 0.36, row: 0.31 };
const TILE_COLORS = ['#b5482c', '#c2553a', '#a83f28', '#cc6244', '#9c3a26'];
const FRAME = '#f6f1e4', DOOR_COLOR = '#2f7d5b';
const BOOK_COLORS = ['#c0392b', '#2b6fd6', '#2f9e5f', '#e8b52a', '#8a55c4', '#e8742c', '#2aa5a0', '#d84a8a', '#5a4634', '#f0ead8'];
const SHELVES = 6;
const PLANT_COLORS = ['#ff5f8f', '#ffd23e', '#ffffff', '#ff8a3c'];

function solid(geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const blockShape = ({ x, z, w, d, bottom, top }) => scaleTexture(new THREE.BoxGeometry(w, top - bottom, d).translate(x, (top + bottom) / 2, z));

// ---- step 1: the floor -----------------------------------------------------

function createFloor() {
  const group = new THREE.Group();
  group.add(
    solid(blockShape({ x: 0, z: 0, w: SIZE.w + 0.5, d: SIZE.d + 0.5, bottom: -FOUNDATION, top: FLOOR - 0.02 }), brickMaterial()),
    solid(blockShape({ x: 0, z: 0, w: SIZE.w - 0.1, d: SIZE.d - 0.1, bottom: 0, top: FLOOR }), boardMaterial()),
  );
  return group;
}

// ---- step 2: the walls -----------------------------------------------------

function drawWindow(paint, { x, z, w, bottom, top, turned }) {
  const bar = (along, up, long, high, thick = WALL + 0.06) => (turned
    ? paint.box(thick, high, long, FRAME, x, up, z + along) : paint.box(long, high, thick, FRAME, x + along, up, z));
  bar(0, bottom - 0.06, w + 0.12, 0.09, WALL + 0.22);
  bar(0, top - 0.04, w, 0.08);
  for (const side of [-1, 1]) bar(side * (w / 2 - 0.035), bottom, 0.07, top - bottom);
  bar(0, bottom, 0.045, top - bottom, 0.07);
  bar(0, (bottom + top) / 2, w, 0.045, 0.07);
}

// flowers under the windows at the front
function drawFlowerBox(paint, { x, z, w, bottom }) {
  const front = z + WALL / 2 + 0.2;
  paint.box(w, 0.22, 0.26, '#8a5a34', x, bottom - 0.32, front);
  for (let i = 0; i < 9; i++) {
    const at = x + ((i + 0.5) / 9 - 0.5) * (w - 0.1), up = bottom - 0.04 + (i % 3) * 0.05;
    paint.ball(0.09, '#4f8a35', at, up - 0.05, front);
    paint.ball(0.055, PLANT_COLORS[i % PLANT_COLORS.length], at, up + 0.06, front + 0.05);
  }
}

function createWalls() {
  const group = new THREE.Group();
  group.add(solid(mergeShapes(outerBlocks().map(blockShape)), brickMaterial()));
  const paint = createPainter();
  for (const { x, z, w, d, bottom, top } of innerBlocks()) paint.box(w, top - bottom, d, '#f3e7cd', x, bottom, z);
  const windows = windowPlaces();
  for (const each of windows) {
    drawWindow(paint, each);
    if (!each.turned && each.z > 0) drawFlowerBox(paint, each);
  }
  // the front door stands wide open
  const doorway = SIZE.d / 2, hinge = DOOR_X - 0.68;
  paint.box(0.08, 2.2, 1.3, DOOR_COLOR, hinge, FLOOR, doorway + 0.66);
  paint.box(0.1, 0.55, 0.8, '#286c4e', hinge, FLOOR + 0.35, doorway + 0.66);
  paint.box(0.09, 0.5, 0.5, '#bfe4f4', hinge, FLOOR + 1.4, doorway + 0.66);
  paint.ball(0.05, '#e8c23c', hinge + 0.08, FLOOR + 1.05, doorway + 1.15);
  paint.box(1.7, 0.1, 0.8, '#b9b2a6', DOOR_X, 0, doorway + 0.5);
  paint.box(1.1, 0.03, 0.55, '#7a5a3a', DOOR_X, 0.1, doorway + 0.5); // the doormat
  const glass = mergeShapes(windows.map(({ x, z, w, bottom, top, turned }) => new THREE.BoxGeometry(turned ? 0.03 : w, top - bottom, turned ? w : 0.03).translate(x, (top + bottom) / 2, z)));
  group.add(paint.mesh(), new THREE.Mesh(glass, new THREE.MeshStandardMaterial({ color: '#cfeefa', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false })));
  return group;
}

// ---- step 3: the roof ------------------------------------------------------

function gableGeometry(x) {
  const half = SIZE.d / 2, shape = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, RIDGE - WALL_TOP - 0.12)]);
  return scaleTexture(new THREE.ExtrudeGeometry(shape, { depth: WALL, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + WALL / 2, WALL_TOP, 0));
}

function createTiles(slope, long) {
  const half = new THREE.CylinderGeometry(TILE.wide * 0.52, TILE.wide * 0.46, TILE.long, 7, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  const width = SIZE.w + 2 * EAVES;
  const columns = Math.round(width / TILE.wide), rows = Math.ceil(long / TILE.row);
  const tiles = new THREE.InstancedMesh(half, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), columns * rows * 2);
  const rng = mulberry32(21), dummy = new THREE.Object3D(), color = new THREE.Color();
  let i = 0;
  for (const side of [-1, 1]) for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const up = (row + 0.5) * TILE.row;
    dummy.position.set(-width / 2 + (column + 0.5) * TILE.wide, WALL_TOP - EAVES * Math.tan(slope) + up * Math.sin(slope) + 0.1, side * (SIZE.d / 2 + EAVES - up * Math.cos(slope)));
    dummy.rotation.set(side * (slope - 0.09), 0, (rng() - 0.5) * 0.05); // the lower end lies on the next tile
    dummy.scale.z = side;
    dummy.updateMatrix();
    tiles.setMatrixAt(i, dummy.matrix);
    tiles.setColorAt(i++, color.set(TILE_COLORS[Math.floor(rng() * TILE_COLORS.length)]));
  }
  tiles.castShadow = tiles.receiveShadow = true;
  tiles.computeBoundingSphere();
  return tiles;
}

function createRoof() {
  const group = new THREE.Group();
  const slope = Math.atan2(RIDGE - WALL_TOP, SIZE.d / 2), long = (SIZE.d / 2 + EAVES) / Math.cos(slope);
  const paint = createPainter();
  const width = SIZE.w + 2 * EAVES;
  for (const side of [-1, 1]) {
    // a sheet of wood under the tiles
    const middle = (SIZE.d / 2 + EAVES) / 2;
    paint.add(new THREE.BoxGeometry(width, 0.07, long).rotateX(side * slope).translate(0, RIDGE - middle * Math.tan(slope), side * middle), '#7d4a35');
    for (const end of [-1, 1]) paint.add(new THREE.BoxGeometry(0.07, 0.24, long + 0.06).rotateX(side * slope).translate(end * (width / 2 + 0.02), RIDGE - middle * Math.tan(slope) + 0.02, side * middle), FRAME);
  }
  paint.box(SIZE.w - 0.1, 0.05, SIZE.d - 0.1, '#f3ead6', 0, WALL_TOP - 0.02, 0); // the ceiling
  for (let x = -width / 2 + 0.2; x < width / 2; x += 0.42) paint.add(new THREE.CylinderGeometry(0.15, 0.13, 0.46, 8).rotateZ(Math.PI / 2).translate(x, RIDGE + 0.12, 0), '#a4432b');
  const chimneyTop = RIDGE + 0.75;
  paint.box(0.95, 0.12, 0.95, '#8f8a82', CHIMNEY.x, chimneyTop, CHIMNEY.z);
  paint.add(new THREE.CylinderGeometry(0.17, 0.2, 0.35, 12).translate(CHIMNEY.x, chimneyTop + 0.28, CHIMNEY.z), '#b5482c');
  const bricks = [-SIZE.w / 2 + WALL / 2, SIZE.w / 2 - WALL / 2].map(gableGeometry).map((geometry) => {
    geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    return geometry;
  });
  bricks.push(blockShape({ ...CHIMNEY, w: 0.8, d: 0.8, bottom: WALL_TOP + 0.4, top: chimneyTop }));
  group.add(paint.mesh(), solid(mergeShapes(bricks), brickMaterial()), createTiles(slope, long));
  return group;
}

// ---- step 4: everything inside ---------------------------------------------

// full of books in all colours, and one golden one
function drawBookcase(paint) {
  const { x, z, w, d, top } = BOOKCASE, WOOD = '#7a4e2c';
  const rng = mulberry32(14);
  const inner = w - 0.12, step = (top - FLOOR - 0.06) / SHELVES;
  paint.box(w, top - FLOOR, 0.04, '#5e3b20', x, FLOOR, z - d / 2 + 0.02);
  for (const side of [-1, 1]) paint.box(0.06, top - FLOOR, d, WOOD, x + side * (w / 2 - 0.03), FLOOR, z);
  for (let shelf = 0; shelf <= SHELVES; shelf++) paint.box(w, 0.05, d, WOOD, x, FLOOR + shelf * step, z);
  for (let shelf = 0; shelf < SHELVES; shelf++) {
    const floor = FLOOR + shelf * step + 0.05;
    let along = -inner / 2 + 0.03;
    while (along < inner / 2 - 0.09) {
      const thick = 0.035 + rng() * 0.05, high = (step - 0.07) * (0.62 + rng() * 0.33);
      const golden = shelf === 3 && along > 0 && along < 0.08;
      if (rng() > 0.05) paint.box(thick - 0.005, high, 0.27, golden ? '#ffd23e' : BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)], x + along + thick / 2, floor, z + 0.03 + rng() * 0.05 + (golden ? 0.08 : 0));
      along += thick;
    }
  }
}

function drawChair(paint) {
  const { x, z } = CHAIR, RED = '#c0453a';
  paint.box(0.9, 0.3, 0.9, RED, x, FLOOR + 0.12, z);
  paint.box(0.7, 0.14, 0.72, '#d8604f', x, FLOOR + 0.42, z + 0.05);
  paint.box(0.9, 0.95, 0.22, RED, x, FLOOR + 0.2, z - 0.4);
  for (const side of [-1, 1]) {
    paint.box(0.2, 0.55, 0.9, RED, x + side * 0.43, FLOOR + 0.12, z);
    for (const end of [-1, 1]) paint.box(0.07, 0.13, 0.07, '#5e3b20', x + side * 0.38, FLOOR, z + end * 0.36);
  }
  // a pile of books for later
  ['#2b6fd6', '#e8b52a', '#2f9e5f'].forEach((color, i) => paint.box(0.34 - i * 0.03, 0.06, 0.25, color, x - 0.85, FLOOR + 0.02 + i * 0.06, z + 0.1));
}

function drawBed(paint) {
  const { x, z, w, d, top } = BED, WOOD = '#8a5a34';
  paint.box(w, 0.25, d, WOOD, x, FLOOR + 0.12, z);
  paint.box(w - 0.08, top - 0.4, d - 0.1, '#fbf7ee', x, FLOOR + 0.3, z);
  paint.box(w, 0.75, 0.09, WOOD, x, FLOOR + 0.2, z - d / 2);
  paint.box(w, 0.4, 0.09, WOOD, x, FLOOR + 0.12, z + d / 2);
  paint.box(w + 0.02, 0.09, d * 0.62, '#5a8ad8', x, top - 0.03, z + d * 0.17);
  for (let i = 0; i < 6; i++) paint.box(0.18, 0.012, 0.18, '#ffd23e', x - 0.4 + (i % 3) * 0.4, top + 0.06, z - 0.05 + Math.floor(i / 3) * 0.7);
  paint.add(new THREE.SphereGeometry(0.5, 14, 8).scale(0.9, 0.22, 0.42).translate(x, top + 0.02, z - d / 2 + 0.36), '#ffffff');
  // a teddy bear
  const bear = { x: x + 0.4, y: top + 0.12, z: z - 0.35 };
  paint.ball(0.12, '#b9814a', bear.x, bear.y, bear.z);
  paint.ball(0.09, '#b9814a', bear.x, bear.y + 0.17, bear.z);
  for (const side of [-1, 1]) paint.ball(0.035, '#8f5f33', bear.x + side * 0.07, bear.y + 0.25, bear.z);
  for (const side of [-1, 1]) paint.ball(0.013, '#1c1210', bear.x + side * 0.035, bear.y + 0.19, bear.z + 0.085);
}

function drawRugAndPictures(paint) {
  [['#d8604f', 1.15], ['#f3e2b3', 0.95], ['#2aa5a0', 0.7], ['#f3e2b3', 0.4]].forEach(([color, radius], i) => {
    paint.add(new THREE.CylinderGeometry(radius, radius, 0.015, 30).translate(1.9, FLOOR + 0.01 + i * 0.006, 0.7), color);
  });
  // a painting of the island, above the bed
  const wall = -SIZE.d / 2 + WALL;
  paint.box(0.9, 0.65, 0.05, '#8a5a34', -3.1, 1.55, wall + 0.02);
  paint.box(0.78, 0.3, 0.06, '#8fd0ee', -3.1, 1.85, wall + 0.025);
  paint.box(0.78, 0.23, 0.06, '#2f8fc0', -3.1, 1.61, wall + 0.025);
  paint.box(0.4, 0.07, 0.07, '#ead5ab', -3.1, 1.8, wall + 0.03);
  paint.box(0.03, 0.17, 0.08, '#7a5230', -3.08, 1.86, wall + 0.03);
  paint.box(0.2, 0.05, 0.08, '#3f8a35', -3.08, 2.02, wall + 0.03);
}

// a standing lamp next to the chair; its shade glows in the dark
function createLamp() {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.6, 8).translate(0, 0.8, 0), matte('#4a3a2a'));
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.05, 16), matte('#4a3a2a'));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.27, 0.32, 18, 1, true).translate(0, 1.68, 0), matte('#ffe2a0', { side: THREE.DoubleSide, emissive: '#ffb84a', emissiveIntensity: 0 }));
  lamp.add(pole, foot, shade);
  lamp.position.set(CHAIR.x + 0.8, FLOOR, CHAIR.z - 0.3);
  return { lamp, glow(strength) { shade.material.emissiveIntensity = strength; } };
}

function createInside() {
  const group = new THREE.Group();
  const paint = createPainter();
  drawBookcase(paint);
  drawChair(paint);
  drawBed(paint);
  drawRugAndPictures(paint);
  const { lamp, glow } = createLamp();
  const cat = textSprite('🐈', 0.4, false); // Surprise: nobody knows where this cat came from
  cat.position.set(2.7, FLOOR + 0.2, 0.75);
  group.add(paint.mesh(), lamp, cat);
  return { group, glow };
}

export function createHouseModel() {
  const inside = createInside();
  const steps = [createFloor(), createWalls(), createRoof(), inside.group];
  const group = new THREE.Group();
  group.add(...steps);
  return {
    group,
    show(count) { steps.forEach((step, i) => { step.visible = i < count; }); },
    glow: inside.glow,
  };
}
