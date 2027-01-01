// Bricks, roof tiles and floor boards, drawn on a canvas. One picture is
// METRES wide and high, so they are just as big on every wall.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';
import { remember } from '../remember.js';

const PIXELS = 512;
export const METRES = 2;
const COURSES = 16, BRICKS = 5; // rows of bricks in one picture, and bricks in a row
const JOINT = 5; // pixels of mortar

// one canvas for the colours and one for the bumps
function canvasPair(gaps) {
  return [gaps, '#404040'].map((background) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PIXELS;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, PIXELS, PIXELS);
    return ctx;
  });
}

function texture(ctx, isColor) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  if (isColor) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export const brickMaterial = remember(() => {
  const rng = mulberry32(3);
  const [colors, bumps] = canvasPair('#cfc6b8');
  const height = PIXELS / COURSES, width = PIXELS / BRICKS;
  for (let row = 0; row < COURSES; row++) {
    const heads = row % 2 ? 0.5 : 0; // every other row starts half a brick further
    for (let i = -1; i < BRICKS; i++) {
      const x = (i + heads) * width + JOINT / 2, y = row * height + JOINT / 2;
      const hue = 10 + ((row * 7 + ((i + BRICKS) % BRICKS) * 13) % 9), light = 36 + ((row * 5 + ((i + BRICKS) % BRICKS) * 11) % 13);
      colors.fillStyle = `hsl(${hue} 52% ${light}%)`;
      bumps.fillStyle = '#d0d0d0';
      for (const ctx of [colors, bumps]) { ctx.beginPath(); ctx.roundRect(x, y, width - JOINT, height - JOINT, 3); ctx.fill(); }
    }
  }
  for (let i = 0; i < 2600; i++) { // little pits
    colors.fillStyle = `rgba(${rng() < 0.5 ? '40,15,8' : '255,220,190'},${rng() * 0.16})`;
    colors.fillRect(rng() * PIXELS, rng() * PIXELS, 1 + rng() * 4, 1 + rng() * 3);
  }
  return new THREE.MeshStandardMaterial({ map: texture(colors, true), bumpMap: texture(bumps), bumpScale: 2.5, roughness: 0.92 });
});

export const boardMaterial = remember(() => {
  const rng = mulberry32(5);
  const [colors] = canvasPair('#3a2412');
  for (let i = 0; i < 8; i++) {
    colors.fillStyle = `hsl(28 ${38 + rng() * 10}% ${40 + rng() * 10}%)`;
    colors.fillRect(0, i * 64 + 1, PIXELS, 62);
    colors.strokeStyle = 'rgba(60,30,10,.25)';
    for (let k = 0; k < 7; k++) {
      const y = i * 64 + 6 + rng() * 52;
      colors.beginPath();
      colors.moveTo(0, y);
      colors.bezierCurveTo(170, y + rng() * 10 - 5, 340, y + rng() * 10 - 5, PIXELS, y);
      colors.stroke();
    }
  }
  return new THREE.MeshStandardMaterial({ map: texture(colors, true), roughness: 0.7 });
});

// gives a box the right size of bricks (or boards) on all its sides
export function scaleTexture(geometry) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const [nx, ny] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i))];
    if (ny > 0.7) uv.setXY(i, x / METRES, z / METRES);
    else if (nx > 0.7) uv.setXY(i, z / METRES, y / METRES);
    else uv.setXY(i, x / METRES, y / METRES);
  }
  return geometry;
}
