// The games you put aside, next to the one you are playing (see savegame.js):
// { id, name, at, data, backup? }. The newest comes first.

const KEY = 'eilandenworld.bewaard';
const MOST = 20;

function read() {
  try {
    const games = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(games) ? games : [];
  } catch { return []; }
}

function write(games) {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
    return true;
  } catch { return false; } // full, or the browser does not want to remember anything
}

export function createLibrary() {
  // returns false if it did not fit
  function add(name, data, { at = Date.now(), backup = false } = {}) {
    const others = read().filter((game) => !(backup && game.backup)); // there is only one backup
    if (others.length >= MOST) return false;
    return write([{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name, at, data, backup }, ...others]);
  }
  return {
    list: read,
    add,
    // what you were playing, before another game takes its place
    backUp(data) { return add('Vorig spel', data, { backup: true }); },
    remove(id) { write(read().filter((game) => game.id !== id)); },
  };
}

// how many friends somebody has in a saved game
export function friendsIn({ parts }) {
  const inSpace = Object.values(parts.moon?.worlds ?? {}).filter(({ talks }) => talks > 0).length;
  return (parts.animals?.length ?? 0) + inSpace;
}
