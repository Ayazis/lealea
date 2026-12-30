// Rain showers. They only come in the daytime, never last long, and are
// followed by a rainbow (see rainbow.js).
import * as THREE from 'three';
import { clamp, rand } from '../noise.js';
import { WATER_LEVEL } from '../world.js';

const DROPS = 1600;
const BOX = { width: 36, height: 22 }; // the rain that falls around the camera
const FALL_SPEED = 22;
const DROP_LENGTH = 0.7;
const FIRST_SHOWER = [240, 360]; // seconds after the game starts
const BETWEEN_SHOWERS = [500, 800];
const SHOWER_LENGTH = [25, 35]; // short: opa waits for it
const FADE_SECONDS = 6;
const WIND = 3;

function createRain() {
  const positions = new Float32Array(DROPS * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#cfe0f0', transparent: true, opacity: 0.45, fog: false }));
  lines.frustumCulled = false;
  lines.visible = false;
  const spots = Array.from({ length: DROPS }, () => ({ x: rand(-0.5, 0.5) * BOX.width, y: rand(0, BOX.height), z: rand(-0.5, 0.5) * BOX.width }));
  return { lines, spots, positions };
}

// onStop() is called when a shower ends; it returns true if a rainbow comes out
export function createWeather(scene, camera, sky, cycle, sound, hud, onStop) {
  const rain = createRain();
  scene.add(rain.lines);
  let level = 0; // 0..1: how hard it rains right now
  let raining = false;
  let timer = rand(...FIRST_SHOWER);

  function fall(dt) {
    const { spots, positions } = rain;
    spots.forEach((drop, i) => {
      drop.y -= FALL_SPEED * dt;
      if (drop.y < 0) { drop.y += BOX.height; drop.x = rand(-0.5, 0.5) * BOX.width; drop.z = rand(-0.5, 0.5) * BOX.width; }
      const x = camera.position.x + drop.x, y = camera.position.y - BOX.height / 3 + drop.y, z = camera.position.z + drop.z;
      positions.set([x, y, z, x + WIND * 0.03, y + DROP_LENGTH, z], i * 6);
    });
    rain.lines.geometry.attributes.position.needsUpdate = true;
  }

  function schedule(mayStart) {
    if (raining) {
      raining = false;
      timer = rand(...BETWEEN_SHOWERS);
      if (!onStop()) hud.mention('☀️ De regen is voorbij!');
    } else if (!mayStart) {
      timer = 0; // there is something else to do right now: wait for a quiet moment
    } else if (cycle.daylight > 0.5) {
      raining = true;
      timer = rand(...SHOWER_LENGTH);
      hud.mention('🌧️ Het regent! Druk op P voor je paraplu.');
    } else {
      timer = 20; // not at night: try again later
    }
  }

  return {
    get raining() { return raining; },
    // `mayStart`: is this a good moment for a shower?
    update(dt, { mayStart }) {
      timer -= dt;
      if (timer <= 0) schedule(mayStart);
      level = clamp(level + (raining ? dt : -dt) / FADE_SECONDS, 0, 1);
      sky.gloom = level;
      sound.setRain(level);
      const outside = camera.position.y > WATER_LEVEL;
      rain.lines.visible = level > 0.02 && outside;
      rain.lines.material.opacity = 0.45 * level;
      if (rain.lines.visible) fall(dt);
    },
  };
}
