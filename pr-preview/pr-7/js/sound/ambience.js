// The island itself: waves on the beach, birds inland, bubbles under water.
import { rand } from '../noise.js';
import { heightAt, WATER_LEVEL } from '../world.js';
import { effects } from './effects.js';

const HIGH_UP = 8; // metres above the sea where the waves are at their quietest
const INLAND = 2; // ground higher than this has singing birds
const WAVE_SECONDS = 7;

export function createAmbience(synth) {
  const waves = synth.drone(500);
  const rain = synth.drone(3500);
  let time = 0;
  let nextBird = 3;
  let nextBubble = 0;

  function chirp() {
    const from = rand(2200, 3400);
    for (let i = 0; i < 3; i++) synth.tone({ from, to: from * rand(1.1, 1.4), duration: 0.09, volume: 0.03, delay: i * 0.12 });
  }

  return {
    // 0..1: how hard it rains (you hear it less under water)
    setRain(level, under) { rain.value = under ? level * 0.015 : level * 0.09; },
    // no sea and no rain where you are now
    silence() {
      waves.value = 0;
      rain.value = 0;
    },
    update(dt, position, under) {
      time += dt;
      const nearness = 1 - Math.min(1, Math.max(0, heightAt(position.x, position.z) - WATER_LEVEL) / HIGH_UP);
      const swell = 0.6 + 0.4 * Math.sin((time / WAVE_SECONDS) * Math.PI * 2);
      waves.value = (0.02 + 0.1 * nearness) * swell;

      nextBird -= dt;
      if (nextBird <= 0) {
        nextBird = rand(2, 9);
        if (!under && heightAt(position.x, position.z) > INLAND) chirp();
      }
      nextBubble -= dt;
      if (under && nextBubble <= 0) {
        nextBubble = rand(0.2, 1.2);
        effects.bubble(synth);
      }
    },
  };
}
