// Short sounds for things that happen. Add a new one here.
import { rand } from '../noise.js';

const notes = (synth, frequencies, gap, options) =>
  frequencies.forEach((from, i) => synth.tone({ from, delay: i * gap, ...options }));

export const effects = {
  step: (s) => s.noise({ from: rand(700, 1100), to: 200, duration: 0.12, volume: 0.12 }),
  wade: (s) => s.noise({ from: rand(1500, 2500), to: 500, duration: 0.22, volume: 0.1, filter: 'bandpass' }),
  jump: (s) => s.tone({ from: 220, to: 440, duration: 0.18, volume: 0.1 }),
  land: (s) => s.noise({ from: 500, to: 80, duration: 0.2, volume: 0.25 }),
  splash: (s) => s.noise({ from: 4000, to: 300, duration: 0.7, volume: 0.3 }),
  bubble: (s) => s.tone({ from: rand(250, 500), to: rand(700, 1200), duration: 0.09, volume: 0.07 }),
  sling: (s) => {
    s.tone({ from: 500, to: 120, duration: 0.14, volume: 0.15, type: 'triangle' });
    s.noise({ from: 800, to: 3000, duration: 0.18, volume: 0.08, filter: 'bandpass' });
  },
  grab: (s) => s.noise({ from: 1200, to: 300, duration: 0.1, volume: 0.08 }),
  poof: (s) => {
    s.noise({ from: 3000, to: 200, duration: 0.45, volume: 0.3 });
    s.tone({ from: 900, to: 150, duration: 0.3, volume: 0.12, type: 'square' });
  },
  caught: (s) => notes(s, [523, 784], 0.1, { duration: 0.2, type: 'triangle' }),
  eat: (s) => [0, 0.16, 0.32].forEach((delay) => s.noise({ from: 2000, to: 400, duration: 0.09, volume: 0.25, delay })),
  burp: (s) => s.tone({ from: 140, to: 55, duration: 0.6, volume: 0.25, type: 'sawtooth' }),
  growl: (s) => notes(s, [90, 70, 100], 0.18, { to: 60, duration: 0.3, volume: 0.15, type: 'sawtooth' }),
  friend: (s) => notes(s, [523, 659, 784, 1047], 0.09, { duration: 0.35, volume: 0.15 }),
  fanfare: (s) => notes(s, [392, 523, 659, 784, 659, 784], 0.16, { duration: 0.4, volume: 0.15, type: 'triangle' }),
  yawn: (s) => s.tone({ from: 300, to: 130, duration: 0.8, volume: 0.12, type: 'triangle' }),
  lullaby: (s) => notes(s, [392, 330, 262, 330, 392, 262], 0.4, { duration: 0.6, volume: 0.1, type: 'triangle' }),
  chime: (s) => notes(s, [784, 988, 1175], 0.12, { duration: 0.5, volume: 0.12 }),
  drink: (s) => [0, 0.18, 0.36].forEach((delay) => s.tone({ from: 300, to: 500, duration: 0.12, volume: 0.1, delay })),
  whoosh: (s) => s.noise({ from: 400, to: 3000, duration: 0.6, volume: 0.25, filter: 'bandpass' }),
  crackle: (s) => s.noise({ from: rand(1500, 4000), to: 800, duration: 0.05, volume: 0.1, filter: 'bandpass' }),
  psst: (s) => s.noise({ from: 5000, to: 800, duration: 0.9, volume: 0.2, filter: 'bandpass' }),
  sizzle: (s) => s.noise({ from: 6000, to: 3000, duration: 0.7, volume: 0.1, filter: 'highpass' }),
  pick: (s) => s.tone({ from: 700, to: 1000, duration: 0.07, volume: 0.1, type: 'triangle' }),
  build: (s) => [0, 0.15, 0.3].forEach((delay) => s.noise({ from: 900, to: 200, duration: 0.1, volume: 0.25, delay })),
  creak: (s) => s.tone({ from: 150, to: 90, duration: 0.5, volume: 0.1, type: 'sawtooth' }),
  magic: (s) => notes(s, [523, 659, 784, 1047, 1319, 1568], 0.08, { duration: 0.5, volume: 0.1 }),
  flap: (s) => s.noise({ from: 700, to: 300, duration: 0.18, volume: 0.12, filter: 'bandpass' }),
  toot: (s) => [0, 0.22].forEach((delay) => s.tone({ from: 420, to: 420, duration: 0.14, volume: 0.1, type: 'square', delay })),
  trainHorn: (s) => [370, 466].forEach((pitch) => s.tone({ from: pitch, to: pitch, duration: 0.8, volume: 0.08, type: 'sawtooth' })),
  boing: (s) => { s.tone({ from: 140, to: 520, duration: 0.35, volume: 0.16, type: 'triangle' }); s.tone({ from: 300, to: 180, duration: 0.3, volume: 0.08, type: 'triangle', delay: 0.12 }); },
  bigSplash: (s) => {
    s.tone({ from: 160, to: 45, duration: 0.5, volume: 0.35 });
    s.noise({ from: 6000, to: 250, duration: 1.3, volume: 0.45 });
    s.noise({ from: 2500, to: 600, duration: 0.9, volume: 0.15, delay: 0.5 });
  },
  page: (s) => s.noise({ from: 2500, to: 5000, duration: 0.22, volume: 0.12, filter: 'bandpass' }),
  bell: (s) => notes(s, [1319, 1047, 1319, 1047], 0.14, { duration: 0.3, volume: 0.08, type: 'triangle' }),
};
