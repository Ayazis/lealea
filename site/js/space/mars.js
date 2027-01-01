// Mars: red dust, round boulders, a volcano on the horizon and a robot that has
// been alone for a very long time.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { createPainter } from '../city/painter.js';
import { matte } from '../materials.js';
import { createDustMaterial } from '../moon/dust-material.js';
import { fbm, mulberry32, simplex2, smoothstep } from '../noise.js';
import { clay, clayMesh, COAT } from '../shaping/clay.js';
import { bumpy, egg } from '../shaping/distance.js';
import { createGround } from './ground.js';
import { createFarPlanet, createSunlight } from './sky-things.js';

const SKY = '#d99a6c';
const BOULDERS = 60;
const LANDING = 12; // metres around the rocket that stay flat and free

export function marsHeight(x, z) {
  const away = smoothstep(LANDING, 45, Math.hypot(x, z));
  const dunes = Math.abs(simplex2(x * 0.018 + 5, z * 0.03)) * 2.6;
  return (dunes + fbm(x * 0.05, z * 0.05, 3) * 1.4) * away + Math.max(0, Math.hypot(x, z) - 95) * 0.25;
}

function boulders() {
  const rng = mulberry32(4);
  const lump = clay(bumpy(0.1, (x, y, z) => simplex2(x * 2.2 + y, z * 2.2 - y), egg([0, 0, 0], [1, 0.75, 0.9])), { step: 0.12, paint: '#a4532f', coat: COAT.stone });
  const group = new THREE.Group();
  for (let i = 0; i < BOULDERS; i++) {
    const turn = rng() * Math.PI * 2, out = LANDING + rng() * 95, size = 0.3 + rng() ** 3 * 3.2;
    const rock = clayMesh(lump);
    rock.position.set(Math.cos(turn) * out, 0, Math.sin(turn) * out);
    rock.position.y = marsHeight(rock.position.x, rock.position.z) + size * 0.2;
    rock.rotation.y = rng() * 6;
    rock.scale.setScalar(size);
    group.add(rock);
  }
  return group;
}

function volcano() {
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(22, 130, 75, 40, 6), matte('#8e4326', { flatShading: true }));
  cone.position.set(-120, 20, -330);
  return cone;
}

// a rover with a face; its head looks at you
function robot() {
  const paint = createPainter();
  paint.box(1.3, 0.35, 0.9, '#e8e4da', 0, 0.5, 0);
  paint.box(1.5, 0.05, 1.05, '#2b4a8f', 0, 0.86, 0);
  for (const x of [-0.6, 0, 0.6]) for (const z of [-0.6, 0.6]) paint.add(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 14).rotateX(Math.PI / 2).translate(x, 0.25, z), '#3a3d44');
  paint.box(0.1, 0.8, 0.1, '#b9bec6', 0, 0.88, 0);
  paint.box(0.75, 0.42, 0.35, '#e8e4da', 0, 1.62, 0);
  for (const x of [-0.18, 0.18]) {
    paint.add(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 18).rotateX(Math.PI / 2).translate(x, 1.84, 0.2), '#3a3d44');
    paint.add(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 14).rotateX(Math.PI / 2).translate(x, 1.84, 0.21), '#5ae0ff');
  }
  paint.box(0.26, 0.04, 0.03, '#e8553f', 0, 1.67, 0.18);
  paint.box(0.03, 0.4, 0.03, '#b9bec6', 0.25, 2.04, 0);
  paint.ball(0.06, '#ff4a3a', 0.25, 2.48, 0);
  const body = new THREE.Group();
  const name = textSprite('🤖 Robbie', 0.45);
  name.position.y = 2.95;
  body.add(paint.mesh(), name);
  return body;
}

export function createMars() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.FogExp2(SKY, 0.0065);
  const friend = robot();
  const treat = textSprite('🍫', 1.2, false);
  const moons = [[14, 90, 130, -300], [7, -140, 170, -260]].map(([radius, ...at]) => {
    const moon = createFarPlanet({ radius, light: '#e8d2b8', dark: '#b89a80' });
    moon.position.set(...at);
    return moon;
  });
  scene.add(createGround(marsHeight, createDustMaterial('#c4683c')), boulders(), volcano(), friend, treat, ...moons,
    createSunlight('#ffe2c4', 3.4, [70, 60, 40]), new THREE.HemisphereLight('#f2c4a0', '#8a4a2c', 1.1));
  return { scene, friend, treat, update() {} };
}
