// Saving: what you made and found is kept in the browser, so you can play on
// next time. Every module with something to remember has save() and load(data).

const KEY = 'eilandenworld';

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}

export function createSaveGame() {
  const stored = read();
  // decides where the treasure, the cave and the rocket are: the same in every saved game
  const seed = stored.seed ?? Math.floor(Math.random() * 1e9);
  let modules = {};
  const broken = new Set(); // parts that did not load: their old data is kept
  let forgotten = false;

  return {
    seed,
    get exists() { return Boolean(stored.parts); },
    // `parts`: name -> module, loaded in this order
    restore(parts) {
      modules = parts;
      for (const [name, module] of Object.entries(parts)) {
        const data = stored.parts?.[name];
        if (data === undefined) continue;
        try { module.load(data); } catch (error) {
          broken.add(name);
          console.warn(`Could not load "${name}"`, error);
        }
      }
    },
    // returns true when it worked
    write() {
      if (forgotten) return false;
      const parts = { ...stored.parts };
      for (const [name, module] of Object.entries(modules)) if (!broken.has(name)) parts[name] = module.save();
      try {
        localStorage.setItem(KEY, JSON.stringify({ seed, parts }));
        return true;
      } catch { return false; }
    },
    // the game as it was saved last, or null if there is none
    current() {
      const now = read();
      return now.parts ? now : null;
    },
    // put another game in its place; it starts when the page loads again. Returns true when it worked
    replace(data) {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { return false; }
      forgotten = true; // or this game would be written over it
      return true;
    },
    // throw the saved game away, to start all over
    forget() {
      forgotten = true;
      try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
    },
  };
}
