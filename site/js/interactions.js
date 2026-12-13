// One action button (E, or 💛 on a touch screen; B / 🔨 for building) that does the most useful thing
// right where you stand. Modules add a source; the first one with something
// to offer wins, so sources are added from most to least important.
//
// A source is { prompt(): text or null, act() }.

// `hintSeconds`: how long a hint stays on screen (Infinity = as long as it applies)
export function createInteractions(showHint, hintSeconds = Infinity) {
  const sources = [];
  let current = null;
  let shownText = null;
  let shownFor = 0;
  return {
    add(source) { sources.push(source); },
    get available() { return current !== null; },
    act() { current?.act(); },
    update(dt) {
      let text = null;
      current = sources.find((source) => (text = source.prompt())) ?? null;
      if (!current) text = null;
      shownFor = text === shownText ? shownFor + dt : 0;
      shownText = text;
      showHint(shownFor < hintSeconds ? text : null);
    },
  };
}
