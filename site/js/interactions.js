// One action button (E, or 💛 on a touch screen; B / 🔨 for building) that does the most useful thing
// right where you stand. Modules add a source; the first one with something
// to offer wins, so sources are added from most to least important.
//
// A source is { prompt(): text or null, act() }.

export function createInteractions(showHint) {
  const sources = [];
  let current = null;
  return {
    add(source) { sources.push(source); },
    get available() { return current !== null; },
    act() { current?.act(); },
    update() {
      let text = null;
      current = sources.find((source) => (text = source.prompt())) ?? null;
      showHint(current ? text : null);
    },
  };
}
