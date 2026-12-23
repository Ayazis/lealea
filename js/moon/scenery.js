// What the moon looks like: grey dust and craters, a black sky full of stars,
// the Earth far away, and your new friend Zoep.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { fbm, mulberry32, smoothstep } from '../noise.js';

export const MOON_RADIUS = 90; // metres you can walk from the middle
const CRATERS = 26;

const random = mulberry32(1969);
const craters = Array.from({ length: CRATERS }, () => ({ x: (random() - 0.5) * 200, z: (random() - 0.5) * 200, radius: 4 + random() * 10 }))
  .filter(({ x, z, radius }) => Math.hypot(x, z) > radius + 8); // flat where you land

export function moonHeight(x, z) {
  let height = fbm(x * 0.03, z * 0.03, 3) * 1.6;
  for (const crater of craters) {
    const d = Math.hypot(x - crater.x, z - crater.z) / crater.radius;
    if (d >= 1.4) continue;
    const rim = smoothstep(0.6, 1, d) * (1 - smoothstep(1, 1.4, d));
    const bowl = 1 - smoothstep(0.2, 1, d);
    height += crater.radius * 0.16 * (rim * 1.6 - bowl);
  }
  return height;
}

function createGround() {
  const geometry = new THREE.PlaneGeometry(260, 260, 200, 200).rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, moonHeight(pos.getX(i), pos.getZ(i)));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, matte('#a9a9ad', { roughness: 1 }));
}

function createStarSky() {
  const positions = [];
  for (let i = 0; i < 2500; i++) {
    const spot = new THREE.Vector3().randomDirection().multiplyScalar(700);
    positions.push(spot.x, Math.abs(spot.y), spot.z);
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false }));
}

function earthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1f6fc4';
  ctx.fillRect(0, 0, 512, 256);
  const blobs = (color, count, size) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.ellipse(random() * 512, 30 + random() * 196, size * (0.4 + random()), size * 0.5 * (0.4 + random()), random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  blobs('#4f9a45', 40, 30);
  blobs('rgba(255,255,255,.55)', 60, 22);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createAlien() {
  const alien = new THREE.Group();
  const add = (geometry, color, x, y, z, extra) => {
    const mesh = new THREE.Mesh(geometry, matte(color, extra));
    mesh.position.set(x, y, z);
    alien.add(mesh);
    return mesh;
  };
  const green = '#7ee06a', glow = { emissive: '#1c4a14' };
  add(new THREE.SphereGeometry(0.4, 20, 14), green, 0, 0.45, 0, glow);
  add(new THREE.SphereGeometry(0.5, 20, 14), green, 0, 1.15, 0, glow);
  for (const x of [-0.2, 0.2]) {
    add(new THREE.SphereGeometry(0.17, 14, 10), '#ffffff', x, 1.25, 0.4);
    add(new THREE.SphereGeometry(0.08, 10, 8), '#111111', x, 1.25, 0.55);
    add(new THREE.CylinderGeometry(0.025, 0.025, 0.45), green, x * 1.4, 1.75, 0, glow).rotation.z = -x;
    add(new THREE.SphereGeometry(0.09, 10, 8), '#ff6fd8', x * 1.85, 1.98, 0, { emissive: '#8a2a70' });
  }
  const name = textSprite('👽 Zoep', 0.45);
  name.position.y = 2.45;
  alien.add(name);
  return alien;
}

export function createMoonScenery() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02030a');
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(40, 60, 20);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(45, 40, 24), new THREE.MeshBasicMaterial({ map: earthTexture() }));
  earth.position.set(-120, 170, -360);
  const alien = createAlien();
  const cheese = textSprite('🧀', 1.2, false);
  cheese.position.set(-24, moonHeight(-24, 18) + 0.8, 18);
  scene.add(createGround(), createStarSky(), earth, alien, cheese, sun, new THREE.AmbientLight('#8890b0', 0.6));
  return { scene, alien, cheese, earth };
}
