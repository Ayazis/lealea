// Everything the game says, one text at a time. A big banner goes first, then
// what somebody tells you (the speech box), then the short messages.
// All times count in game time, so nothing disappears while you pause.
import { readingSeconds } from '../reading-time.js';

const BANNER_SECONDS = 7;
const SPEECH_SECONDS = 5;
const TOO_LATE = 10; // a short message that had to wait longer than this is old news

// restart a CSS animation, even if it is still running
export function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

// `translate(text)` puts the right buttons in a text for this device
export function createMessages({ message, speech, party }, { translate, onCelebrate }) {
  const banners = []; // { text, left }: the first one is on screen
  let pages = []; // { source, text, left }: the first one is on screen
  let short = null; // { text, left, waited, seen }

  const entry = (source, seconds) => {
    const text = translate(source);
    return { source, text, left: Math.max(seconds, readingSeconds(text)) };
  };

  function render() {
    const banner = banners[0];
    const page = banner ? null : pages[0];
    const brief = banner || page ? null : short;
    party.classList.toggle('show', Boolean(banner));
    if (banner) write(party, banner.text);
    speech.hidden = !page;
    if (page) write(speech, page.text);
    message.hidden = !brief;
    if (!brief) return;
    write(message, brief.text);
    if (!brief.seen) replay(message, 'pop');
    brief.seen = true;
  }

  // something bigger comes up: a short message you already saw does not come back
  function makeRoom() { if (short?.seen) short = null; }

  function next(queue, dt, onNext) {
    queue[0].left -= dt;
    if (queue[0].left > 0) return;
    queue.shift();
    if (queue.length) onNext?.();
  }

  return {
    get quiet() { return !banners.length && !pages.length && !short; },
    tell(text, seconds) {
      short = { ...entry(text, seconds), waited: 0, seen: false };
      render();
    },
    // one text, or a list of pages that follow each other; it replaces what was being said
    speak(texts, seconds = SPEECH_SECONDS) {
      makeRoom();
      pages = [texts].flat().map((text) => entry(text, seconds));
      render();
    },
    // stop saying this text, if it is still there
    endSpeech(text) {
      pages = pages.filter(({ source }) => source !== text);
      render();
    },
    celebrate(text) {
      makeRoom();
      banners.push(entry(text, BANNER_SECONDS));
      if (banners.length === 1) onCelebrate();
      render();
    },
    update(dt) {
      if (banners.length || pages.length) {
        if (short && (short.waited += dt) > TOO_LATE) short = null;
        if (banners.length) next(banners, dt, onCelebrate);
        else next(pages, dt);
      } else if (short && (short.left -= dt) <= 0) short = null;
      render();
    },
  };
}
