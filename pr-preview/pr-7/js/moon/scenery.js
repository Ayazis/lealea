// What the moon looks like: grey dust and craters, a black sky full of stars,
// the Earth far away, and your new friend Zoep.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { fbm, mulberry32, smoothstep } from '../noise.js';
import { createGround } from '../space/ground.js';
import { createSunlight } from '../space/sky-things.js';
import { createStarSky } from '../space/star-sky.js';
import { createDustMaterial } from './dust-material.js';
import { createEarth } from './earth.js';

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

function createAlien() {
  const alien = new THREE.Group();
  const add = (geometry, color, x, y, z, extra) => {
    const mesh = new THREE.Mesh(geometry, matte(color, extra));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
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
  const sun = createSunlight('#fff6e8', 4.2, [80, 45, 50]); // low and bright, so every pit and pebble gets a long black shadow
  const earth = createEarth(45, sun.position);
  earth.position.set(-120, 170, -360);
  const alien = createAlien();
  const cheese = textSprite('🧀', 1.2, false);
  cheese.position.set(-24, moonHeight(-24, 18) + 0.8, 18);
  scene.add(createGround(moonHeight, createDustMaterial()), createStarSky(), earth, alien, cheese, sun, new THREE.AmbientLight('#8890b0', 0.45));
  return { scene, friend: alien, treat: cheese, update(time) { earth.rotation.y = time * 0.02; } };
}
