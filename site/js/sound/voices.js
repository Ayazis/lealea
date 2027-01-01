// What the animals say. An animal picks its voice by name (see animals/zoo.js).
import { rand } from '../noise.js';

const repeat = (times, gap, play) => { for (let i = 0; i < times; i++) play(i * gap, i); };

// `volume` is 0..1: further away is quieter
export const voices = {
  monkey: (s, volume) => repeat(3, 0.18, (delay) =>
    s.tone({ from: 350, to: 750, duration: 0.14, volume: 0.15 * volume, type: 'triangle', delay })),
  pig: (s, volume) => repeat(2, 0.22, (delay) =>
    s.tone({ from: 170, to: 100, duration: 0.18, volume: 0.18 * volume, type: 'sawtooth', delay })),
  crab: (s, volume) => repeat(4, 0.09, (delay) =>
    s.noise({ from: 3500, duration: 0.04, volume: 0.2 * volume, filter: 'bandpass', delay })),
  turtle: (s, volume) => s.tone({ from: 160, to: 110, duration: 0.9, volume: 0.15 * volume, type: 'triangle' }),
  parrot: (s, volume) => repeat(2, 0.25, (delay) =>
    s.tone({ from: 1100, to: 700, duration: 0.2, volume: 0.07 * volume, type: 'square', delay })),
  gull: (s, volume) => repeat(2, 0.35, (delay) =>
    s.tone({ from: 1400, to: 800, duration: 0.3, volume: 0.06 * volume, type: 'sawtooth', delay })),
  butterfly: (s, volume) => repeat(5, 0.07, (delay) =>
    s.tone({ from: rand(1800, 2600), duration: 0.08, volume: 0.04 * volume, delay })),
  dolphin: (s, volume) => repeat(4, 0.12, (delay, i) =>
    s.tone({ from: 1500 + i * 200, to: 2800, duration: 0.08, volume: 0.1 * volume, delay })),
  chicken: (s, volume) => repeat(3, 0.14, (delay, i) =>
    s.tone({ from: i < 2 ? 500 : 700, to: 350, duration: i < 2 ? 0.08 : 0.25, volume: 0.07 * volume, type: 'square', delay })),
  frog: (s, volume) => repeat(2, 0.2, (delay) =>
    s.tone({ from: 240, to: 420, duration: 0.14, volume: 0.14 * volume, type: 'square', delay })),
  flamingo: (s, volume) => repeat(2, 0.3, (delay) =>
    s.tone({ from: 700, to: 950, duration: 0.25, volume: 0.1 * volume, type: 'triangle', delay })),
  snail: (s, volume) => s.tone({ from: 200, to: 320, duration: 0.15, volume: 0.1 * volume }),
  unicorn: (s, volume) => repeat(4, 0.1, (delay, i) =>
    s.tone({ from: 660 * 1.25 ** i, duration: 0.4, volume: 0.1 * volume, type: 'triangle', delay })),
  cow: (s, volume) => s.tone({ from: 150, to: 105, duration: 1.1, volume: 0.17 * volume, type: 'sawtooth' }),
  sheep: (s, volume) => repeat(5, 0.09, (delay, i) =>
    s.tone({ from: i % 2 ? 430 : 390, to: 380, duration: 0.1, volume: 0.09 * volume, type: 'sawtooth', delay })),
  seal: (s, volume) => repeat(3, 0.24, (delay) =>
    s.tone({ from: 330, to: 210, duration: 0.17, volume: 0.12 * volume, type: 'sawtooth', delay })),
  bat: (s, volume) => repeat(3, 0.07, (delay) =>
    s.tone({ from: rand(3200, 4200), to: 2600, duration: 0.05, volume: 0.04 * volume, delay })),
  firefly: (s, volume) => repeat(3, 0.1, (delay, i) =>
    s.tone({ from: 1800 + i * 300, duration: 0.15, volume: 0.05 * volume, delay })),
};
