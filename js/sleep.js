// Going to sleep: the screen fades to black, the sun goes by quickly, and you
// wake up rested. Not tired? Then you only doze for a moment.
// Fainting is the same as sleeping, except that you wake up on the beach.
import { SUNRISE } from './daycycle.js';
import { rand } from './noise.js';

const FADE_SECONDS = 0.8;
const SLEEP_SECONDS = 5;
const DOZE_SECONDS = 1.5;
const NAP = 0.1; // share of a day you skip when sleeping in the morning
const REST_PER_DAY = 250; // sleep points you get back per whole day that passes
const SLEEPY = 40; // below this the sleep hint shows (the Z key always works)
const TIRED = 70; // below this, or in the dark, you sleep long
const FAINT_WATER = 60;
const FAINT_RESTS = { tired: 55, thirsty: 40, hungry: 40 };
const FAINT_STORY = {
  tired: '😴 Je viel in slaap. Een lieve schildpad bracht je naar het strand.',
  thirsty: '💧 Je had zo\'n dorst! Een lieve schildpad gaf je water.',
  hungry: '🥞 Je droomde van pannenkoeken! Een lieve schildpad gaf je een kokosnoot.',
};

const DREAMS = [
  '💭 Je droomde van een krab die kon dansen! 🦀',
  '💭 Je droomde dat je op een walvis surfte! 🐳',
  '💭 Je droomde van een berg vol ijsjes! 🍦',
];

// what the sun does at sunset and sunrise, said out loud once
function announceDaylight(cycle, hud) {
  let wasNight = cycle.isNight;
  return (asleep) => {
    if (cycle.isNight === wasNight) return;
    wasNight = cycle.isNight;
    if (!asleep) hud.mention(wasNight ? '🌙 Het wordt nacht... kijk naar de sterren! ✨' : '🌅 De zon komt op!', 4);
  };
}

// `comfortAt(pos)` = { bonus, text } for a hut or a fire nearby; `goToBeach()` puts you on the beach;
// `feed()` fills your tummy a bit after fainting from hunger; `onBedtime()` is called when you go to
// sleep for the night
export function createSleep({ player, cycle, needs, hud, sound, comfortAt, goToBeach, feed, onBedtime }) {
  let session = null; // { phase, time, seconds, skip, restored, faint, doze }
  let rests = 0; // times you slept or dozed because you wanted to
  const announce = announceDaylight(cycle, hud);
  const frozenAt = player.pos.clone();

  function begin(extra) {
    frozenAt.copy(player.pos);
    session = { phase: 'dim', time: 0, seconds: SLEEP_SECONDS, untilMorning: cycle.isLate, ...extra };
    hud.shade(1, session.faint ? '💤' : '💤 Zzz...');
    sound.play('lullaby');
  }

  function dayToSkip() {
    return cycle.isLate ? cycle.until(SUNRISE) : NAP;
  }

  function wakeUpText({ faint, doze, untilMorning }) {
    if (faint) return FAINT_STORY[faint.reason];
    if (doze) return DREAMS[Math.floor(rand(0, DREAMS.length))];
    return untilMorning ? '🌅 Goedemorgen! Wat heb je lekker geslapen!' : '☀️ Wat een heerlijk dutje!';
  }

  function wakeUp() {
    hud.shade(0);
    const woken = session;
    const { faint, restored } = woken;
    session = null;
    if (!faint) rests++; // fainting is not something you chose to do
    needs.add('sleep', restored);
    if (faint?.reason === 'thirsty') needs.add('thirst', FAINT_WATER);
    if (faint?.reason === 'hungry') feed();
    hud.tell(wakeUpText(woken), faint ? 6 : 3.5);
    sound.play('chime');
  }

  function dim(dt) {
    session.time += dt;
    if (session.time < FADE_SECONDS) return;
    if (session.faint) {
      goToBeach();
      frozenAt.copy(player.pos);
    }
    Object.assign(session, { phase: 'sleeping', time: 0 });
  }

  function sleeping(dt) {
    const step = Math.min(dt, session.seconds - session.time);
    session.time += step;
    const share = step / session.seconds;
    cycle.advanceBy(session.skip * share);
    session.restored += (session.faint ? FAINT_RESTS[session.faint.reason] : session.skip * REST_PER_DAY * session.comfort) * share;
    if (session.time >= session.seconds) wakeUp();
  }

  return {
    get asleep() { return session !== null; },
    get rests() { return rests; },
    save: () => rests,
    load(count) { rests = count; },
    // the action button
    // you can always sleep, except while swimming
    canSleep: () => !session && !player.swimming,
    source: {
      prompt() {
        const sleepy = needs.level('sleep') < SLEEPY;
        return sleepy && !session && !player.swimming ? 'slapen 😴' : null;
      },
      act() {
        if (session) return; // pressing again must not start the night all over
        const comfort = comfortAt(player.pos);
        if (comfort.text) hud.tell(comfort.text, 3);
        const rested = needs.level('sleep') >= TIRED && !cycle.isNight;
        // dozing leaves the clock alone, so it cannot bring the night early
        const length = rested ? { doze: true, seconds: DOZE_SECONDS, skip: 0 } : { skip: dayToSkip() };
        if (!rested && cycle.isLate) onBedtime();
        begin({ ...length, restored: 0, comfort: 1 + comfort.bonus });
      },
    },
    // an empty meter: no harm done, you just wake up on the beach
    faint(reason) {
      if (session) return;
      begin({ skip: NAP, restored: 0, comfort: 1, faint: { reason } });
    },
    update(dt) {
      announce(session !== null);
      if (!session) return;
      player.holdAt(frozenAt.x, frozenAt.y, frozenAt.z);
      if (session.phase === 'dim') dim(dt);
      else sleeping(dt);
    },
  };
}
