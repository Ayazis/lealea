// The talking parrots: they say back what just happened, and now and then
// they tell you a secret about the island.
import { rand } from './noise.js';
import { withName } from './name.js';

const ECHO_DELAY = 1.4; // seconds between what you did and the parrot copying it
const ECHO_COOLDOWN = 7;
const ECHO_REACH = 12; // metres
const SECRETS = [
  'Psst! Heb je de fles op het strand al gezien? Flessenpost! 🍾',
  'Psst! Achter de waterval is een grot met glinsterende kristallen! ✨',
  'Psst! Na een regenbui komt een regenboog. Aan het eind ligt een verrassing! 🌈',
  'Psst! Als het nacht is, komt er een geheim vriendje tevoorschijn: een vuurvliegje! 🌟',
  'Psst! Een kampvuur maak je met drie takken. Lekker kip en vis roosteren! 🔥',
  'Psst! Als Dolfijn Dot je vriendje is, mag je op zijn rug zitten! 🐬',
  'Psst! Jij hebt vleugels! Druk op V om te vliegen! 🪽',
  'Psst! Ver weg, over het water, liggen nog meer eilanden en een groot vasteland! 🏝️',
  'Psst! Sommige dieren zijn zo verlegen dat je ze alleen kunt vinden als je goed zoekt! 🔍',
];

// the browser can read text aloud, in a squeaky parrot voice
function squawk(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    const talk = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?']/gu, ''));
    Object.assign(talk, { lang: 'nl-NL', pitch: 1.9, rate: 1.1, volume: 0.8 });
    speechSynthesis.cancel();
    speechSynthesis.speak(talk);
  } catch { /* no voice available: the speech bubble is enough */ }
}

export function createParrot(animals, player, hud, sound) {
  let nextSecret = 0;
  let lastEcho = '';
  let echoIn = null; // { text, wait }
  let cooldown = 0;

  const parrotsAround = () => animals.list.filter((animal) => animal.voice === 'parrot' && animal.friend
    && Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z) < ECHO_REACH);

  function say(parrot, text, seconds) {
    animals.say(parrot, `${text} Kraak!`, seconds);
    sound.say('parrot');
    squawk(withName(text));
  }

  return {
    talkTo(parrot) {
      const secret = SECRETS[nextSecret++ % SECRETS.length];
      say(parrot, 'Hoi {naam}!', 2.5);
      hud.speak(`🦜 ${parrot.name}: "${secret}"`, 8);
      setTimeout(() => squawk(secret), 1200);
    },
    update(dt) {
      cooldown -= dt;
      const told = hud.recentlyTold(0.3);
      if (told && told !== lastEcho) {
        lastEcho = told;
        if (cooldown <= 0 && parrotsAround().length) echoIn = { text: told, wait: ECHO_DELAY };
      }
      if (!echoIn) return;
      echoIn.wait -= dt;
      if (echoIn.wait > 0) return;
      const parrots = parrotsAround();
      if (parrots.length) say(parrots[Math.floor(rand(0, parrots.length))], echoIn.text.replace(/^[^\p{L}]+/u, ''), 4);
      echoIn = null;
      cooldown = ECHO_COOLDOWN;
    },
  };
}
