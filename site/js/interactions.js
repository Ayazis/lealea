// One action button (E, or 💛 on a touch screen; B / 🔨 for building) that does the most useful thing
// right where you stand. Modules add a source; the first one with something
// to offer wins, so sources are added from most to least important.
//
// A source is { prompt(): text or null, act() }, and `hintSeconds` if its hint must go away sooner.

// `hintSeconds`: how long a hint stays on screen (Infinity = as long as it applies)
// `delay`: seconds something must be possible before its hint shows; `calm()`: the hint waits until it is true (e.g. you stand still)
// `checkSeconds`: how long to wait before looking again what is possible, if that is a lot of work
export function createInteractions(showHint, { hintSeconds = Infinity, delay = 0.5, calm = () => true, checkSeconds = 0 } = {}) {
  const sources = [];
  let current = null;
  let shownText = null;
  let shownFor = 0;
  let text = null;
  let nextCheck = 0;

  function look() {
    text = null;
    current = sources.find((source) => (text = source.prompt())) ?? null;
    if (!current) text = null;
  }

  return {
    add(source) { sources.push(source); },
    get available() { return current !== null; },
    act() { current?.act(); },
    update(dt) {
      nextCheck -= dt;
      if (nextCheck <= 0) { look(); nextCheck = checkSeconds; }
      if (text !== shownText) shownFor = 0;
      else if (calm()) shownFor += dt;
      shownText = text;
      const wanted = text && calm() && shownFor >= delay && shownFor < delay + (current.hintSeconds ?? hintSeconds);
      showHint(wanted ? text : null);
    },
  };
}
