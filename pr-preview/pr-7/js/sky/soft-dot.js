// A round, soft light: what a star or a firefly looks like (points are square by themselves).
import * as THREE from 'three';

const PIXELS = 64;

export function createSoftDot() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const ctx = canvas.getContext('2d');
  const light = ctx.createRadialGradient(PIXELS / 2, PIXELS / 2, 0, PIXELS / 2, PIXELS / 2, PIXELS / 2);
  light.addColorStop(0, 'rgba(255,255,255,1)');
  light.addColorStop(0.25, 'rgba(255,255,255,.85)');
  light.addColorStop(0.5, 'rgba(255,255,255,.18)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, PIXELS, PIXELS);
  return new THREE.CanvasTexture(canvas);
}
