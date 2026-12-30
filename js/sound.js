// All sound in the game. The rest of the game says *what* happened;
// only this module (and sound/) knows what that sounds like.
//
// In sound/: synth.js = the building blocks, effects.js = things that happen,
// voices.js = animals, speech.js = talking, ambience.js = the island, footsteps.js = you.
import { WATER_LEVEL } from './world.js';
import { createAmbience } from './sound/ambience.js';
import { effects } from './sound/effects.js';
import { createFootsteps } from './sound/footsteps.js';
import { createSpeech } from './sound/speech.js';
import { createSynth } from './sound/synth.js';
import { voices } from './sound/voices.js';

const VOLUME = 0.8;
const MUFFLED = 700; // hertz that still get through under water
const CLEAR = 20000;

export function createSound(player) {
  const context = new AudioContext();
  const muffle = context.createBiquadFilter();
  const master = context.createGain();
  master.gain.value = VOLUME;
  muffle.frequency.value = CLEAR;
  muffle.connect(master).connect(context.destination);

  const synth = createSynth(context, muffle);
  const ambience = createAmbience(synth);
  const speech = createSpeech(context, master);
  let muted = false;
  let paused = false;
  let rainLevel = 0;

  // while paused nothing is queued, or it would all sound at once later
  const audible = () => context.state === 'running';
  const play = (effect) => { if (audible()) effects[effect](synth); };
  const footsteps = createFootsteps(player, play);

  return {
    play,
    say(voice, volume = 1) { if (audible()) voices[voice](synth, volume); },
    // `who`: 'opa' or 'parrot' says the text aloud
    speak(who, text) { if (!muted && !paused) speech.speak(who, text); },
    hush: speech.hush,
    // browsers only allow sound after a click or tap, so call this from one
    resume() { paused = false; context.resume(); },
    pause() { paused = true; speech.hush(); context.suspend(); },
    // returns true when the sound is now off
    setRain(level) { rainLevel = level; },
    quiet() { if (audible()) ambience.silence(); },
    toggleMute() {
      muted = !muted;
      if (muted) speech.hush();
      master.gain.value = muted ? 0 : VOLUME;
      return muted;
    },
    update(dt, camera) {
      if (!audible()) return;
      const under = camera.position.y < WATER_LEVEL;
      muffle.frequency.value = under ? MUFFLED : CLEAR;
      ambience.update(dt, camera.position, under);
      ambience.setRain(rainLevel, under);
      footsteps.update(dt);
    },
  };
}
