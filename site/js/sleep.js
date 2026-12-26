// Going to sleep: the screen fades to black, the sun goes by quickly, and you
// wake up rested. Fainting is the same, except that you wake up on the beach.
import { SUNRISE } from './daycycle.js';

const FADE_SECONDS = 0.8;
const SLEEP_SECONDS = 5;
const NAP = 0.1; // share of a day you skip when sleeping in the morning
const REST_PER_DAY = 250; // sleep points you get back per whole day that passes
const NOT_TIRED = 40; // below this the sleep hint shows (the Z key works whenever it is dark or you are tired)
const CAN_SLEEP = 70;
const FAINT_WATER = 60;
const FAINT_RESTS = { tired: 55, thirsty: 40, hungry: 40 };
const FAINT_STORY = {
  tired: '😴 Je viel in slaap. Een lieve schildpad bracht je naar het strand.',
  thirsty: '💧 Je had zo\'n dorst! Een lieve schildpad gaf je water.',
  hungry: '🥞 Je droomde van pannenkoeken! Een lieve schildpad gaf je een kokosnoot.',
};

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
// `feed()` fills your tummy a bit after fainting from hunger
export function createSleep({ player, cycle, needs, hud, sound, comfortAt, goToBeach, feed }) {
  let session = null; // { phase, time, skip, restored, faint }
  let rests = 0; // times you slept because you wanted to
  const announce = announceDaylight(cycle, hud);
  const frozenAt = player.pos.clone();

  function begin(extra) {
    frozenAt.copy(player.pos);
    session = { phase: 'dim', time: 0, untilMorning: cycle.isLate, ...extra };
    hud.shade(1, session.faint ? '💤' : '💤 Zzz...');
    sound.play('lullaby');
  }

  function dayToSkip() {
    return cycle.isLate ? cycle.until(SUNRISE) : NAP;
  }

  function wakeUp() {
    hud.shade(0);
    const { faint, restored, untilMorning } = session;
    session = null;
    if (!faint) rests++;
    needs.add('sleep', restored);
    if (faint?.reason === 'thirsty') needs.add('thirst', FAINT_WATER);
    if (faint?.reason === 'hungry') feed();
    if (faint) hud.tell(FAINT_STORY[faint.reason], 6);
    else hud.tell(untilMorning ? '🌅 Goedemorgen! Wat heb je lekker geslapen!' : '☀️ Wat een heerlijk dutje!', 3.5);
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
    const step = Math.min(dt, SLEEP_SECONDS - session.time);
    session.time += step;
    const share = step / SLEEP_SECONDS;
    cycle.advanceBy(session.skip * share);
    session.restored += (session.faint ? FAINT_RESTS[session.faint.reason] : session.skip * REST_PER_DAY * session.comfort) * share;
    if (session.time >= SLEEP_SECONDS) wakeUp();
  }

  return {
    get asleep() { return session !== null; },
    get rests() { return rests; },
    // the action button
    // sleeping is possible when you are tired or it is dark
    canSleep: () => !session && (needs.level('sleep') < CAN_SLEEP || cycle.isNight) && !player.swimming,
    source: {
      prompt() {
        const sleepy = needs.level('sleep') < NOT_TIRED;
        return sleepy && !session && !player.swimming ? 'slapen 😴' : null;
      },
      act() {
        if (session) return; // pressing again must not start the night all over
        const comfort = comfortAt(player.pos);
        if (comfort.text) hud.tell(comfort.text, 3);
        begin({ skip: dayToSkip(), restored: 0, comfort: 1 + comfort.bonus });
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
