// The two building blocks of every sound: a sliding tone and a puff of filtered noise.
// Everything is made by the browser itself, so there are no sound files.

const SILENT = 0.0001; // exponential ramps can't reach zero

function createNoiseBuffer(context) {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createSynth(context, output) {
  const noiseBuffer = createNoiseBuffer(context);

  // fade in fast, fade out over the rest
  function envelope(start, duration, volume) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.02, duration / 3));
    gain.gain.exponentialRampToValueAtTime(SILENT, start + duration);
    gain.connect(output);
    return gain;
  }

  function slide(param, from, to, start, duration) {
    param.setValueAtTime(from, start);
    param.exponentialRampToValueAtTime(to, start + duration);
  }

  return {
    // a note sliding from `from` to `to` hertz, `delay` seconds from now
    tone({ from, to = from, duration, volume = 0.2, type = 'sine', delay = 0 }) {
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      oscillator.type = type;
      slide(oscillator.frequency, from, to, start, duration);
      oscillator.connect(envelope(start, duration, volume));
      oscillator.start(start);
      oscillator.stop(start + duration);
    },
    // hiss through a filter: steps, splashes, feathers
    noise({ from, to = from, duration, volume = 0.2, filter = 'lowpass', delay = 0 }) {
      const start = context.currentTime + delay;
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      const shape = context.createBiquadFilter();
      shape.type = filter;
      slide(shape.frequency, from, to, start, duration);
      source.connect(shape).connect(envelope(start, duration, volume));
      source.start(start, Math.random()); // a different bit of noise every time
      source.stop(start + duration);
    },
    // a never-ending hiss; returns its volume knob
    drone(frequency) {
      const source = context.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const shape = context.createBiquadFilter();
      shape.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(shape).connect(gain).connect(output);
      source.start();
      return gain.gain;
    },
  };
}
