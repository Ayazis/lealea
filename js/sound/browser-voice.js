// Reading aloud with the voice of the browser, for lines that have no recording:
// opa sounds low and slow, a parrot just has the normal voice.
import { withoutName } from '../name.js';

// a pitch far from 1 makes a computer voice crackle, so stay close to it
const STYLES = { opa: { pitch: 0.8, rate: 0.9 }, parrot: { pitch: 1, rate: 1 } };
const MANS_NAME = /frank|maarten|xander|ruben|arnaud|\bmale\b/i; // Dutch voices that sound like a man
const NICE_VOICE = /natural|neural|premium|enhanced|google/i; // the ones that sound most like a person

// browsers load their voices late: asking once now means they are there when someone talks
window.speechSynthesis?.getVoices();

// the nicest Dutch voice of this device; opa would rather be a man than sound nice
function pickVoice(who) {
  const score = ({ name, lang }) => (who === 'opa' && MANS_NAME.test(name) ? 4 : 0)
    + (NICE_VOICE.test(name) ? 2 : 0) + (lang === 'nl-NL' ? 1 : 0);
  return speechSynthesis.getVoices()
    .filter((voice) => voice.lang.startsWith('nl'))
    .sort((a, b) => score(b) - score(a))[0];
}

export function readAloud(who, text) {
  if (!('speechSynthesis' in window)) return;
  try {
    const voice = pickVoice(who);
    // an online voice sends the words to its maker, so the player's name stays out of them
    const words = voice?.localService === false ? withoutName(text) : text;
    // emoji would be read out by name
    const talk = new SpeechSynthesisUtterance(words.replace(/[^\p{L}\p{N}\s.,!?':]/gu, ''));
    Object.assign(talk, { lang: 'nl-NL', volume: 0.9, ...STYLES[who] });
    if (voice) Object.assign(talk, { voice, lang: voice.lang });
    speechSynthesis.cancel();
    speechSynthesis.speak(talk);
  } catch { /* no voice available: the text on screen is enough */ }
}

export const stopReading = () => window.speechSynthesis?.cancel();
