// Stars and a moon on the sky dome, which only show at night.
import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { createSoftDot } from './sky/soft-dot.js';

const STAR_COUNT = 1400;
const SKY_RADIUS = 0.45; // in dome units: the dome is a box with half-size 0.5
const MOON_SIZE = 0.022;
const MOON_GLOW = 1.8; // brighter than white: it shines

function scatterStars(rng) {
  const positions = new Float32Array(STAR_COUNT * 3), colors = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const up = rng() * 2 - 1, around = rng() * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    positions.set([Math.cos(around) * flat, up, Math.sin(around) * flat].map((v) => v * SKY_RADIUS), i * 3);
    // a few bright stars, many faint ones, some a bit warm and some a bit blue
    const bright = 0.25 + 1.6 * rng() ** 4, warm = rng();
    colors.set([bright * (0.8 + 0.2 * warm), bright * 0.92, bright * (1 - 0.2 * warm)], i * 3);
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.BufferAttribute(positions, 3))
    .setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function createMoon() {
  const moon = new THREE.Group();
  const glowing = (radius, opacity) => new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6d8').multiplyScalar(MOON_GLOW), transparent: true, opacity, fog: false, toneMapped: false, depthWrite: false }),
  );
  moon.add(glowing(MOON_SIZE, 1), glowing(MOON_SIZE * 1.9, 0.14));
  return moon;
}

export function createStars(dome) {
  const rng = mulberry32(77);
  const material = new THREE.PointsMaterial({
    map: createSoftDot(), vertexColors: true, size: 6, sizeAttenuation: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    fog: false, toneMapped: false, depthWrite: false,
  });
  const stars = new THREE.Points(scatterStars(rng), material);
  stars.frustumCulled = false;
  const moon = createMoon();
  dome.add(stars, moon); // children of the dome: they hide under water with it

  return {
    // `night`: 0 = day, 1 = full night; the moon sits opposite the sun
    update(night, sunDir) {
      material.opacity = night;
      stars.visible = night > 0.01;
      moon.visible = night > 0.01;
      moon.position.copy(sunDir).multiplyScalar(-SKY_RADIUS);
    },
  };
}
