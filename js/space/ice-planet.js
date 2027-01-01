// The ice planet: slippery ice, blue crystals, snow, and a giant with a ring in the sky.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { shades } from '../animals/paint.js';
import { fbm, mulberry32, rand, simplex2, smoothstep } from '../noise.js';
import { createSoftDot } from '../sky/soft-dot.js';
import { clay, clayMesh, eyes } from '../shaping/clay.js';
import { chain, egg, flattened, melted, mirrored, roundStick } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';
import { createGround } from './ground.js';
import { createFarPlanet, createSunlight } from './sky-things.js';
import { createStarSky } from './star-sky.js';

const HAZE = '#16305c';
const CRYSTALS = 55, LANDING = 13;
const FLAKES = 900, SNOW_BOX = 16; // metres around you with snow

// hills of snow, and flat frozen lakes between them
export function iceHeight(x, z) {
  const hills = fbm(x * 0.022 + 9, z * 0.022, 3) * 6 * smoothstep(10, 50, Math.hypot(x, z));
  return Math.max(0, hills) + (hills > 0 ? fbm(x * 0.2, z * 0.2, 2) * 0.12 : 0);
}

function crystals() {
  const rng = mulberry32(12);
  const shape = new THREE.CylinderGeometry(0.06, 0.32, 2, 6).translate(0, 0.9, 0);
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: '#9fe4ff', emissive: '#1f7ab8', emissiveIntensity: 0.55, roughness: 0.08, flatShading: true }), CRYSTALS * 4);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < CRYSTALS; i++) {
    const turn = rng() * Math.PI * 2, out = LANDING + rng() * 90;
    const x = Math.cos(turn) * out, z = Math.sin(turn) * out, size = 0.5 + rng() * 1.6;
    for (let k = 0; k < 4; k++) {
      dummy.position.set(x + (rng() - 0.5) * size * 0.7, iceHeight(x, z) - 0.2, z + (rng() - 0.5) * size * 0.7);
      dummy.rotation.set((rng() - 0.5) * 0.9, rng() * 6, (rng() - 0.5) * 0.9);
      dummy.scale.setScalar(size * (0.5 + rng() * 0.7));
      dummy.updateMatrix();
      mesh.setMatrixAt(i * 4 + k, dummy.matrix);
    }
  }
  mesh.castShadow = true;
  return mesh;
}

function snow() {
  const positions = Float32Array.from({ length: FLAKES * 3 }, () => rand(-SNOW_BOX, SNOW_BOX));
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const flakes = new THREE.Points(geometry, new THREE.PointsMaterial({ map: createSoftDot(), color: '#ffffff', size: 0.13, transparent: true, depthWrite: false }));
  flakes.frustumCulled = false;
  return flakes;
}

// looks towards +z, like the other friends in space
function penguin() {
  const [black, white] = shades('#26303f', '#fbfbf7');
  const shape = melted(0.08, [egg([0, 0.55, 0], [0.38, 0.5, 0.36]), egg([0.03, 1.1, 0], [0.26, 0.25, 0.25])]);
  const paint = (x, y, z, color) => color.copy(black).lerp(white, Math.max(smoothstep(0.02, 0.1, x - Math.abs(z) * 0.45) * smoothstep(1.02, 0.92, y), smoothstep(0.1, 0.075, Math.hypot(y - 1.13, Math.abs(z) - 0.09)) * (x > 0.1 ? 1 : 0)));
  const flippers = mirrored(flattened(2, 2, 0.4, chain([[0, 0.85, 0.33], [-0.04, 0.4, 0.52]], [0.11, 0.05])));
  const feet = mirrored(flattened(1, 2, 0.05, chain([[0.1, 0.05, 0.15], [0.32, 0.05, 0.18]], [0.09, 0.11])));
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 10, 26).rotateX(Math.PI / 2).translate(0.01, 0.92, 0), new THREE.MeshStandardMaterial({ color: '#e8402c', roughness: 0.9 }));
  const bird = clayMesh(mergeShapes([
    clay(shape, { step: 0.04, paint, coat: 0.4 }), clay(flippers, { step: 0.035, paint: '#26303f', coat: 0.4 }), clay(feet, { step: 0.035, paint: '#f5a02a', coat: 0.4 }),
    clay(roundStick([0.26, 1.06, 0], [0.42, 1.03, 0], 0.055, 0.015), { step: 0.02, paint: '#f5a02a', coat: 0.3 }),
    ...eyes([0.245, 1.15, 0.09], 0.042, [1, 0.05, 0.4]),
  ]));
  bird.add(scarf);
  bird.rotation.y = -Math.PI / 2;
  const body = new THREE.Group();
  const name = textSprite('🐧 Pim', 0.45);
  name.position.y = 1.85;
  body.add(bird, name);
  return body;
}

export function createIcePlanet() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(HAZE);
  scene.fog = new THREE.FogExp2(HAZE, 0.007);
  const [ice, blue, powder] = shades('#a9dcf2', '#5fb0dc', '#f4f9ff');
  const paint = (x, y, z, color) => color.lerpColors(blue, ice, 0.5 + 0.5 * simplex2(x * 0.09, z * 0.09)).lerp(powder, smoothstep(0.02, 0.35, y));
  const giant = createFarPlanet({ radius: 60, light: '#8fb4f0', dark: '#4a62c4', ring: '#d8e6ff', tilt: 0.45 });
  giant.position.set(110, 150, -380);
  const friend = penguin();
  const treat = textSprite('🍧', 1.2, false);
  const flakes = snow();
  scene.add(createGround(iceHeight, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18 }), paint), crystals(), createStarSky(1200), giant, friend, treat, flakes,
    createSunlight('#e4f0ff', 2.8, [60, 50, 60]), new THREE.HemisphereLight('#8fb8ff', '#3a6a9a', 1.3));
  return {
    scene, friend, treat,
    // the snow falls around you, wherever you go
    update(time, pos) {
      const fallen = (time * 1.6) % (2 * SNOW_BOX);
      const { position } = flakes.geometry.attributes;
      flakes.userData.start ??= position.array.slice();
      const wrap = (v) => ((v + SNOW_BOX) % (2 * SNOW_BOX) + 2 * SNOW_BOX) % (2 * SNOW_BOX) - SNOW_BOX;
      for (let i = 0; i < FLAKES; i++) position.array[i * 3 + 1] = wrap(flakes.userData.start[i * 3 + 1] - fallen);
      position.needsUpdate = true;
      flakes.position.set(pos.x, pos.y + SNOW_BOX * 0.5, pos.z);
      giant.rotation.y = time * 0.03;
    },
  };
}
