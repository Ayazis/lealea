// The clock of the island: where the sun is, how bright the day is, and what
// colour the sky has. Nobody else moves the sun; they only read this.
import * as THREE from 'three';
import { clamp, smoothstep } from './noise.js';

export const DAY_SECONDS = 600; // one whole day and night in real seconds
const START_TIME = 0.4; // fraction of a day; 0 = midnight, 0.25 = sunrise, 0.5 = noon
export const SUNRISE = 0.27;
const NOON = 0.5; // going to sleep after this: you sleep until the next morning
const AFTERNOON = 0.62; // the first day waits here until the night may come
const SUN_TILT = 0.35; // how far the sun's path leans to the south, so shadows are never straight down

const SKY = {
  day: { horizon: new THREE.Color('#b4e2f4'), top: new THREE.Color('#1f78d0'), sun: new THREE.Color('#fff0d2') },
  dusk: { horizon: new THREE.Color('#ff9d6b'), top: new THREE.Color('#4b4f9e'), sun: new THREE.Color('#ff9a4a') },
  night: { horizon: new THREE.Color('#16265a'), top: new THREE.Color('#060c26'), sun: new THREE.Color('#4a5fa0') },
};

export function createDayCycle() {
  let time = START_TIME;
  let nightMayCome = false;
  const sunDir = new THREE.Vector3();
  const horizon = new THREE.Color();
  const top = new THREE.Color();
  const sunColor = new THREE.Color();
  const state = { sunDir, horizon, top, sunColor, daylight: 1, night: 0 };

  function recompute() {
    const angle = (time - 0.25) * Math.PI * 2; // 0 at sunrise, pi/2 at noon
    sunDir.set(Math.cos(angle), Math.sin(angle), SUN_TILT).normalize();
    const height = sunDir.y;
    state.daylight = smoothstep(-0.1, 0.3, height);
    state.night = 1 - smoothstep(-0.25, 0.05, height);
    // orange around sunrise and sunset
    const dusk = (1 - smoothstep(0, 0.28, Math.abs(height + 0.02))) * 0.9;
    for (const [target, key] of [[horizon, 'horizon'], [top, 'top'], [sunColor, 'sun']]) {
      target.copy(SKY.night[key]).lerp(SKY.day[key], state.daylight).lerp(SKY.dusk[key], dusk);
    }
  }
  recompute();

  // (not Object.assign: that would copy the current value of the getters instead of keeping them)
  return Object.defineProperties(state, {
    time: { get: () => time },
    isNight: { get: () => state.daylight < 0.25 },
    isLate: { get: () => time >= NOON || time < SUNRISE },
    // the first night only comes after opa told about sleeping
    letNightCome: { value: () => { nightMayCome = true; } },
    // a day fraction (0..1) from now until the clock shows `target`
    until: { value: (target) => (target - time + 1) % 1 },
    advance: { value: (dt) => { if (nightMayCome || time < AFTERNOON) state.advanceBy(dt / DAY_SECONDS); } },
    advanceBy: {
      value(fraction) {
        time = (time + fraction) % 1;
        recompute();
      },
    },
    save: { value: () => ({ time, nightMayCome }) },
    load: {
      value(data) {
        ({ time, nightMayCome } = data);
        recompute();
      },
    },
    // "07:30"
    clockText: {
      value() {
        const minutes = Math.floor(clamp(time, 0, 0.9999) * 24 * 60);
        return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      },
    },
  });
}
