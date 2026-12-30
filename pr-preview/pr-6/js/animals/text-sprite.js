// Text that floats in the world: speech bubbles, name tags and hearts.
import * as THREE from 'three';

export function textSprite(text, height, bubble = true) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = 'bold 64px system-ui, "Segoe UI", sans-serif';
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + 56;
  c.height = 100;
  if (bubble) {
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, c.height, 40);
    ctx.fill();
  }
  ctx.font = font;
  ctx.fillStyle = '#1d5a72';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false }));
  s.scale.set((height * c.width) / c.height, height, 1);
  s.renderOrder = 2;
  return s;
}
