// Sparks and smoke that rise from a fire.
import * as THREE from 'three';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';

function dotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

export function createPuffs(scene) {
  const map = dotTexture();
  const particles = createParticles(scene, (puff, dt) => {
    puff.object.position.y += puff.up * dt;
    puff.object.position.x += puff.drift * dt;
    puff.object.material.opacity = Math.min(1, puff.life / puff.total) * puff.strength;
    puff.object.scale.addScalar(puff.grow * dt);
  });

  function add(at, { color, size, life, up, grow, strength }) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false }));
    sprite.position.copy(at);
    sprite.scale.setScalar(size);
    particles.add(sprite, life, { up, drift: rand(-0.2, 0.2), grow, strength, total: life });
  }
  return {
    spark(at) { add(at, { color: '#ffb23e', size: 0.09, life: rand(0.8, 1.6), up: rand(0.8, 1.8), grow: 0, strength: 1 }); },
    smoke(at) { add(at, { color: '#9a9a9a', size: 0.4, life: rand(1.5, 2.5), up: rand(0.6, 1.1), grow: 0.5, strength: 0.55 }); },
    update: particles.update,
  };
}
