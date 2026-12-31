// Draws the leaves: one picture with the colours and one with the shape
// (white = leaf, black = see through). The geometry only has big flat cards;
// these pictures turn them into hundreds of little leaves.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';

const SIZE = 1024;

// Where everything lies in the picture, as shares of its width and height (y goes up).
export const SHEET = {
  frond: { x: 0, y: 0.625, width: 1, height: 0.375 }, // a palm leaf, from stalk (left) to tip
  clump: { x: 0, y: 0, width: 0.6, height: 0.6 }, // a bunch of broad leaves
  solid: { x: 0.8, y: 0.3, width: 0, height: 0 }, // one spot without holes: trunks
};

function createSheet(background) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return ctx;
}

// a pointed leaf from (x, y) in direction `angle`
function leafPath(ctx, x, y, angle, length, width) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const middle = { x: x + dx * length * 0.4, y: y + dy * length * 0.4 };
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(middle.x - dy * width, middle.y + dx * width, x + dx * length, y + dy * length);
  ctx.quadraticCurveTo(middle.x + dy * width, middle.y - dx * width, x, y);
}

const grey = (light) => `rgb(${light}, ${light}, ${Math.round(light * 0.92)})`;

export function createLeafTextures() {
  const rng = mulberry32(88);
  const colors = createSheet('#d8d8c8'), shape = createSheet('#000');

  function leaf(x, y, angle, length, width, light) {
    leafPath(shape, x, y, angle, length, width);
    shape.fillStyle = '#fff';
    shape.fill();
    leafPath(colors, x, y, angle, length, width + 1.5);
    colors.fillStyle = grey(light);
    colors.fill();
    colors.strokeStyle = 'rgba(255,255,225,.35)'; // the vein in the middle
    colors.lineWidth = Math.max(1, width * 0.12);
    colors.beginPath();
    colors.moveTo(x, y);
    colors.lineTo(x + Math.cos(angle) * length * 0.9, y + Math.sin(angle) * length * 0.9);
    colors.stroke();
  }

  function drawFrond() {
    const { height } = SHEET.frond;
    const middle = (height * SIZE) / 2; // (the canvas counts from the top)
    const LEAFLETS = 46;
    for (let i = 0; i < LEAFLETS; i++) {
      const along = i / (LEAFLETS - 1);
      for (const side of [-1, 1]) {
        const length = middle * 1.12 * Math.sin(Math.PI * (0.16 + 0.8 * along)) ** 0.8 * (0.88 + rng() * 0.16);
        const angle = side * (1.15 - 0.75 * along + (rng() - 0.5) * 0.14);
        leaf(30 + along * (SIZE - 110), middle, angle, length, 13 - 4 * along, 165 + Math.floor(rng() * 75));
      }
    }
    for (const [ctx, style] of [[shape, '#fff'], [colors, '#f2ecc0']]) {
      ctx.fillStyle = style; // the stalk, thinner towards the tip
      ctx.beginPath();
      ctx.moveTo(0, middle - 8);
      ctx.lineTo(SIZE - 40, middle - 1);
      ctx.lineTo(SIZE - 40, middle + 1);
      ctx.lineTo(0, middle + 8);
      ctx.fill();
    }
  }

  function drawClump() {
    const size = SHEET.clump.width * SIZE;
    const middle = { x: size / 2, y: SIZE - size / 2 };
    const LEAVES = 120;
    for (let i = 0; i < LEAVES; i++) {
      const outward = 1 - i / LEAVES; // the outer leaves first, the inner ones on top
      const angle = i * 2.39996 + rng() * 0.5;
      const from = outward ** 0.6 * size * 0.33;
      const length = size * (0.13 + rng() * 0.05);
      leaf(middle.x + Math.cos(angle) * from, middle.y + Math.sin(angle) * from, angle + (rng() - 0.5) * 1.3,
        length, length * 0.42, Math.floor(135 + rng() * 85 + (1 - outward) * 30));
    }
  }

  drawFrond();
  drawClump();
  for (const ctx of [colors, shape]) { // the spot for trunks
    ctx.fillStyle = '#fff';
    ctx.fillRect(SIZE * 0.7, SIZE * 0.6, SIZE * 0.2, SIZE * 0.2);
  }

  const texture = (ctx) => Object.assign(new THREE.CanvasTexture(ctx.canvas), { anisotropy: 4 });
  const map = texture(colors);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, alphaMap: texture(shape), size: SIZE };
}
