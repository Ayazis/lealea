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
  yawn: (s) => s.tone({ from: 330, to: 160, duration: 1.4, volume: 0.12, type: 'triangle' }),
  fanfare: (s) => notes(s, [392, 523, 659, 784, 659, 784], 0.16, { duration: 0.4, volume: 0.15, type: 'triangle' }),
};
