// The meters that slowly run down while you play: sleep, fun and thirst.
// (Hunger lives in hunting/tummy.js.) When one is completely empty you do not
// get hurt: you just faint, and wake up safe on the beach.
// Every meter waits, unseen, until opa has explained it (see story/quests.js).
import { clamp } from './noise.js';

const FULL = 100;
const DRAIN_PER_SECOND = { sleep: 0.047, fun: 0.057, thirst: 0.083 };
const NIGHT_TIREDNESS = 1.8; // you get sleepy faster in the dark
const SWIM_FUN_PER_SECOND = 0.45; // swimming is fun!
const LOW = 25;
const NAG_SECONDS = 90; // between two reminders, whichever meter they are about

const NAGS = {
  sleep: ['😴 Gaaaap... je wordt moe. Tijd om te slapen!', '🥱 Je ogen vallen bijna dicht...'],
  thirst: ['💧 Pfff, wat een dorst! Zoek een beekje of een kokosnoot!', '💧 Je mond is helemaal droog...'],
  fun: ['🥱 Wat is het saai... Zullen we gaan zwemmen?', '🥱 Verveeld! Zoek een dier om te aaien!', '🥱 Saai, saai... Bouw een zandkasteel of een hutje!'],
};
const FAINT_REASON = { sleep: 'tired', thirst: 'thirsty' };

export function createNeeds(hud, sound, onFaint) {
  const levels = { sleep: 80, fun: 80, thirst: 80 };
  const started = new Set();
  let nagIn = 0;
  let shown = '';

  const show = () => {
    const rounded = { sleep: Math.round(levels.sleep), fun: Math.round(levels.fun), thirst: Math.round(levels.thirst) };
    const key = JSON.stringify(rounded);
    if (key === shown) return;
    shown = key;
    hud.showNeeds(rounded);
  };

  // a reminder about the emptiest meter, but only when nobody else is talking
  function nag(dt) {
    nagIn -= dt;
    if (nagIn > 0) return;
    const need = [...started].filter((name) => levels[name] < LOW).sort((a, b) => levels[a] - levels[b])[0];
    if (!need) return;
    const lines = NAGS[need];
    if (!hud.mention(lines[Math.floor(Math.random() * lines.length)])) return;
    nagIn = NAG_SECONDS;
    sound.play(need === 'thirst' ? 'growl' : 'yawn');
  }

  const add = (need, amount) => { levels[need] = clamp(levels[need] + amount, 0, FULL); show(); };
  show();

  function start(need) {
    started.add(need);
    hud.revealNeed(need);
  }

  return {
    add,
    save: () => ({ levels, started: [...started] }),
    load(data) {
      Object.assign(levels, data.levels);
      data.started.forEach(start);
      show();
    },
    // from now on this meter is on screen and runs down
    start,
    level: (need) => levels[need],
    // a small happy moment
    delight: (amount) => add('fun', amount),
    update(dt, { night, swimming }) {
      if (swimming) add('fun', SWIM_FUN_PER_SECOND * dt);
      for (const need of started) {
        const faster = need === 'sleep' && night ? NIGHT_TIREDNESS : 1;
        levels[need] = Math.max(0, levels[need] - DRAIN_PER_SECOND[need] * faster * dt);
        if (levels[need] <= 0 && FAINT_REASON[need]) onFaint(FAINT_REASON[need]);
      }
      nag(dt);
      show();
    },
  };
}
