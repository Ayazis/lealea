// What feathers are made of: fine hairs on both sides of a shaft. They glow a
// little when the sun is behind them, and their tips bend while you flap.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';

const WIDTH = 512, HEIGHT = 128; // pixels; the shaft lies in the middle, the tip is on the right
const HAIRS = 260;

function drawFeather() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(23);
  const middle = HEIGHT / 2;
  ctx.fillStyle = '#f0f0f0';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < HAIRS; i++) {
    const x = (i / HAIRS) * (WIDTH + 70) - 70;
    for (const side of [-1, 1]) {
      const light = 218 + Math.floor(rng() * 37);
      ctx.strokeStyle = `rgba(${light}, ${light}, ${light}, 0.8)`;
      ctx.lineWidth = 1 + rng() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, middle);
      ctx.quadraticCurveTo(x + 32, middle + side * middle * 0.45, x + 72 + rng() * 6, middle + side * middle);
      ctx.stroke();
    }
  }
  const shade = ctx.createLinearGradient(0, 0, 0, HEIGHT); // darker along one edge, so feathers stand out from each other
  shade.addColorStop(0, 'rgba(70, 90, 130, 0.3)');
  shade.addColorStop(0.3, 'rgba(70, 90, 130, 0)');
  shade.addColorStop(0.9, 'rgba(70, 90, 130, 0)');
  shade.addColorStop(1, 'rgba(70, 90, 130, 0.12)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#d9cfbd'; // the shaft
  ctx.beginPath();
  ctx.moveTo(0, middle - 4);
  ctx.lineTo(WIDTH, middle - 0.5);
  ctx.lineTo(WIDTH, middle + 0.5);
  ctx.lineTo(0, middle + 4);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const SHINE_THROUGH = /* glsl */`
  #include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0
    float behind = max(dot(-normal, directionalLights[0].direction), 0.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * behind * 0.14;
  #endif`;

let picture = null; // drawn once, for you and all the birds

// `bend.value`: how many metres the tips are pushed up
export function createFeatherMaterial() {
  picture ??= drawFeather();
  const bend = { value: 0 };
  const material = new THREE.MeshStandardMaterial({ map: picture, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBend = bend;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float flex;\nuniform float uBend;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += flex * uBend;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', SHINE_THROUGH);
  };
  return { material, bend };
}
