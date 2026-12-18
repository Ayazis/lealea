// The meters that slowly run down while you play: sleep, fun and thirst.
// (Hunger lives in hunting/tummy.js.) When one is completely empty you do not
// get hurt: you just faint, and wake up safe on the beach.
import { clamp } from './noise.js';

const FULL = 100;
const DRAIN_PER_SECOND = { sleep: 0.14, fun: 0.17, thirst: 0.25 };
const NIGHT_TIREDNESS = 1.8; // you get sleepy faster in the dark
const SWIM_FUN_PER_SECOND = 0.45; // swimming is fun!
const LOW = 25;
const NAG_SECONDS = 20;

const NAGS = {
  sleep: ['😴 Gaaaap... je wordt moe. Tijd om te slapen!', '🥱 Je ogen vallen bijna dicht...'],
  thirst: ['💧 Pfff, wat een dorst! Zoek een beekje of een kokosnoot!', '💧 Je mond is helemaal droog...'],
  fun: ['🥱 Wat is het saai... Zullen we gaan zwemmen?', '🥱 Verveeld! Zoek een dier om te aaien!', '🥱 Saai, saai... Bouw een zandkasteel of een hutje!'],
};
const FAINT_REASON = { sleep: 'tired', thirst: 'thirsty' };

export function createNeeds(hud, sound, onFaint) {
  const levels = { sleep: 80, fun: 80, thirst: 80 };
  const nagIn = { sleep: 0, fun: 0, thirst: 0 };
  let shown = '';

  const show = () => {
    const rounded = { sleep: Math.round(levels.sleep), fun: Math.round(levels.fun), thirst: Math.round(levels.thirst) };
    const key = JSON.stringify(rounded);
    if (key === shown) return;
    shown = key;
    hud.showNeeds(rounded);
  };

  function nag(need, dt) {
    nagIn[need] -= dt;
    if (levels[need] >= LOW || nagIn[need] > 0) return;
    nagIn[need] = NAG_SECONDS;
    const lines = NAGS[need];
    hud.tell(lines[Math.floor(Math.random() * lines.length)], 3.5);
    sound.play(need === 'thirst' ? 'growl' : 'yawn');
  }

  const add = (need, amount) => { levels[need] = clamp(levels[need] + amount, 0, FULL); show(); };
  show();

  return {
    add,
    level: (need) => levels[need],
    // a small happy moment
    delight: (amount) => add('fun', amount),
    update(dt, { night, swimming }) {
      const tired = night ? NIGHT_TIREDNESS : 1;
      levels.sleep = Math.max(0, levels.sleep - DRAIN_PER_SECOND.sleep * tired * dt);
      levels.thirst = Math.max(0, levels.thirst - DRAIN_PER_SECOND.thirst * dt);
      levels.fun = clamp(levels.fun - DRAIN_PER_SECOND.fun * dt + (swimming ? SWIM_FUN_PER_SECOND * dt : 0), 0, FULL);
      for (const need of Object.keys(levels)) nag(need, dt);
      for (const need of ['sleep', 'thirst']) {
        if (levels[need] <= 0) onFaint(FAINT_REASON[need]);
      }
      show();
    },
  };
}
