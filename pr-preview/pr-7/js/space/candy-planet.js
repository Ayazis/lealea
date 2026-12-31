// The candy planet: hills of pudding you bounce on, trees that are lollipops, and
// a gummy bear. (Scientists did not find this one yet.)
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { shades } from '../animals/paint.js';
import { matte } from '../materials.js';
import { fbm, mulberry32, simplex2, smoothstep } from '../noise.js';
import { surfaceOf } from '../shaping/surface.js';
import { chain, egg, melted, mirrored } from '../shaping/distance.js';
import { createGround } from './ground.js';
import { createFarPlanet, createSunlight } from './sky-things.js';

const SKY = '#ffc4e4';
const COLORS = ['#ff4f8b', '#ffd23e', '#4ac6ff', '#7ddc5a', '#b06aff', '#ff8a3c'];
const LOLLIES = 46, CANES = 26, SWEETS = 160, LANDING = 12;

export function candyHeight(x, z) {
  const away = smoothstep(8, 40, Math.hypot(x, z));
  return ((simplex2(x * 0.02, z * 0.02 + 4) * 0.5 + 0.5) * 6 + fbm(x * 0.05, z * 0.05, 2) * 0.8) * away;
}

function spiral(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#fff8f0';
  ctx.lineWidth = 15;
  ctx.beginPath();
  for (let turn = 0; turn < 26; turn += 0.1) ctx.lineTo(128 + Math.cos(turn) * turn * 5.2, 128 + Math.sin(turn) * turn * 5.2);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.15 });
}

function stripes() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#e8304a';
  ctx.lineWidth = 22;
  for (const start of [-64, 0, 64]) { ctx.beginPath(); ctx.moveTo(start - 10, 74); ctx.lineTo(start + 74, -10); ctx.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 1);
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.2 });
}

function sweets() {
  const rng = mulberry32(6);
  const group = new THREE.Group();
  const spot = () => {
    const turn = rng() * Math.PI * 2, out = LANDING + Math.sqrt(rng()) * 90;
    const x = Math.cos(turn) * out, z = Math.sin(turn) * out;
    return [x, candyHeight(x, z), z];
  };
  const disc = new THREE.CylinderGeometry(1, 1, 0.35, 36).rotateX(Math.PI / 2), stick = new THREE.CylinderGeometry(0.07, 0.07, 1, 8).translate(0, 0.5, 0);
  const faces = COLORS.map(spiral), white = matte('#fffaf2');
  for (let i = 0; i < LOLLIES; i++) {
    const lolly = new THREE.Group(), high = 2.6 + rng() * 3.5, size = 0.9 + rng() * 1.1;
    const pole = new THREE.Mesh(stick, white), face = new THREE.Mesh(disc, faces[i % faces.length]);
    pole.scale.set(1.4, high, 1.4);
    face.position.y = high + size * 0.8;
    face.scale.setScalar(size);
    face.castShadow = pole.castShadow = true;
    lolly.add(pole, face);
    lolly.position.set(...spot());
    lolly.rotation.set((rng() - 0.5) * 0.2, rng() * 6, (rng() - 0.5) * 0.2);
    group.add(lolly);
  }
  const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.3, 0], [0, 1.6, 0], [0, 2.6, 0], [0.35, 3.1, 0], [0.85, 3.0, 0], [1.0, 2.5, 0]].map((point) => new THREE.Vector3(...point))), 40, 0.17, 12);
  const striped = stripes();
  for (let i = 0; i < CANES; i++) {
    const cane = new THREE.Mesh(hook, striped);
    cane.position.set(...spot());
    cane.rotation.y = rng() * 6;
    cane.scale.setScalar(0.7 + rng() * 0.9);
    cane.castShadow = true;
    group.add(cane);
  }
  // sugar-coated chocolates everywhere on the ground
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 16, 10).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ roughness: 0.15 }), SWEETS);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  for (let i = 0; i < SWEETS; i++) {
    dummy.position.set(...spot());
    dummy.position.y += 0.12;
    dummy.rotation.set(rng() * 0.6, rng() * 6, rng() * 0.6);
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
    drops.setColorAt(i, color.set(COLORS[i % COLORS.length]));
  }
  drops.castShadow = true;
  group.add(drops);
  return group;
}

// see-through and wobbly; looks towards +z
function gummyBear() {
  const shape = melted(0.1, [
    egg([0, 0.55, 0], [0.33, 0.42, 0.38]), egg([0.04, 1.12, 0], [0.29, 0.28, 0.31]), egg([0.29, 1.05, 0], [0.12, 0.09, 0.12]),
    mirrored(egg([0, 1.38, 0.23], [0.09, 0.11, 0.11])), mirrored(chain([[0.1, 0.75, 0.3], [0.36, 0.68, 0.3]], [0.13, 0.12])), mirrored(chain([[0.1, 0.18, 0.2], [0.42, 0.16, 0.25]], [0.17, 0.15])),
  ]);
  const jelly = new THREE.MeshPhysicalMaterial({ color: '#ff3d5e', emissive: '#a01030', emissiveIntensity: 0.35, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 });
  const bear = new THREE.Mesh(surfaceOf(shape, { step: 0.05, colorAt: (x, y, z, color) => color.set('#ffffff') }), jelly);
  bear.castShadow = true;
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), matte('#3a0815', { roughness: 0.2 }));
    eye.position.set(0.3, 1.2, side * 0.11);
    bear.add(eye);
  }
  bear.rotation.y = -Math.PI / 2;
  const body = new THREE.Group();
  const name = textSprite('🧸 Gummie', 0.45);
  name.position.y = 1.9;
  body.add(bear, name);
  return body;
}

export function createCandyPlanet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.FogExp2(SKY, 0.0075);
  const [pink, cream, mint] = shades('#ff9cc8', '#fff0dc', '#a8ecd0');
  const paint = (x, y, z, color) => color.lerpColors(pink, cream, smoothstep(-0.25, 0.25, Math.sin(y * 3.2 + simplex2(x * 0.04, z * 0.04) * 2))).lerp(mint, smoothstep(0.35, 0.7, simplex2(x * 0.025 + 7, z * 0.025)) * 0.8);
  const cake = createFarPlanet({ radius: 48, light: '#fff3d8', dark: '#e88ab8', ring: '#ffffff', tilt: -0.35 });
  cake.position.set(-130, 140, -340);
  const friend = gummyBear();
  const treat = textSprite('🍭', 1.2, false);
  scene.add(createGround(candyHeight, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), paint), sweets(), cake, friend, treat,
    createSunlight('#fff4e4', 3, [60, 80, 50]), new THREE.HemisphereLight('#ffe4f4', '#ff9cc8', 1.4));
  return {
    scene, friend, treat,
    update(time) {
      cake.rotation.y = time * 0.04;
      const wobble = Math.sin(time * 6) * 0.05; // jelly never stands still
      friend.scale.set(1 + wobble, 1 - wobble, 1 + wobble);
    },
  };
}
