// The flight from one planet to the next: you sit in the rocket, the stars
// become stripes, and the planet you go to gets bigger and bigger.
import * as THREE from 'three';
import { createCockpit } from '../moon/cockpit.js';
import { rand } from '../noise.js';
import { createFarPlanet } from './sky-things.js';

export const WARP_SECONDS = 4.5;
const STARS = 420, LONG = 240, SPEED = 170; // metres, metres per second
const EYE = 1.65;
const FROM = 700, UNTIL = 95; // metres to the planet
const LOOKS = {
  moon: { light: '#d8d6d2', dark: '#a8a5a0' }, mars: { light: '#d98a5a', dark: '#a8502c' },
  ice: { light: '#d4f0ff', dark: '#6fb4e0' }, candy: { light: '#fff0dc', dark: '#ff8fc0', ring: '#ffffff' },
};

export function createWarp() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02030a');
  const seat = new THREE.Group();
  seat.position.y = EYE;
  const cockpit = createCockpit(seat);
  cockpit.visible = true;

  const spots = Array.from({ length: STARS }, () => {
    const turn = rand(0, Math.PI * 2), out = rand(5, 70);
    return { x: Math.cos(turn) * out, y: Math.sin(turn) * out + EYE, z: rand(-LONG, 0) };
  });
  const lines = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(STARS * 6), 3));
  const streaks = new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.8 }));
  streaks.frustumCulled = false;
  const planets = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, createFarPlanet({ radius: 40, ...look })]));
  const sun = new THREE.DirectionalLight('#fff6e8', 3.5);
  sun.position.set(60, 60, 80);
  scene.add(seat, streaks, sun, new THREE.AmbientLight('#8890b0', 0.6), ...Object.values(planets));

  return {
    scene,
    // `time`: seconds since you left; `id`: where you go
    show(time, id, camera) {
      camera.position.set(0, EYE, 0);
      camera.rotation.set(0, 0, Math.sin(time * 2) * 0.03);
      camera.updateMatrixWorld();
      cockpit.blink(time);
      const share = Math.min(1, time / WARP_SECONDS), fast = Math.sin(share * Math.PI);
      const array = lines.attributes.position.array;
      spots.forEach(({ x, y, z }, i) => {
        const at = ((z + time * SPEED) % LONG + LONG) % LONG - LONG;
        array.set([x, y, at, x, y, at - 0.5 - fast * 14], i * 6);
      });
      lines.attributes.position.needsUpdate = true;
      for (const [name, planet] of Object.entries(planets)) planet.visible = name === id;
      planets[id].position.set(0, EYE + 6, -(FROM + (UNTIL - FROM) * share ** 0.6));
      planets[id].rotation.y = time * 0.2;
    },
  };
}
