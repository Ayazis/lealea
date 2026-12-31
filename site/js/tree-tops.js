// Standing on top of a tree: every tree has a spot in its leaves that holds you.
// Climb up, or just land there with your wings.
const CELL = 8; // metres
const SOFT = 1; // metres you may sink into the leaves before they hold you
const FIRST_JOY = 40, JOY = 12;
const SEEN = [
  '🐦 Een vogeltje zegt: "Hé, dit is míjn boom!" Piep!',
  '🌬️ Voel je de wind? De hele boom wiebelt een beetje!',
  '👀 Je kunt het hele eiland zien! Zwaai maar naar opa!',
];

const cellOf = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

export function createTreeTops({ player, trees, hud, sound, needs }) {
  const cells = new Map(); // so only the trees near you are looked at
  for (const { top } of trees) {
    const key = cellOf(top.x, top.z);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(top);
  }

  function topAt(x, z, y) {
    let best = null;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
      for (const top of cells.get(cellOf(x + i * CELL, z + j * CELL)) ?? []) {
        if (y > top.y - SOFT && Math.hypot(x - top.x, z - top.z) < top.radius && (!best || top.y > best.y)) best = top;
      }
    }
    return best;
  }
  player.landforms.push({ floorAt: (x, z, y) => topAt(x, z, y)?.y ?? -Infinity, pushOut() {} });

  let visits = 0;
  return {
    get visits() { return visits; },
    save: () => visits,
    load(count) { visits = count; },
    // you climbed all the way up
    arrive() {
      if (visits++ === 0) {
        sound.play('fanfare');
        needs.delight(FIRST_JOY);
        hud.celebrate('🌴 Je staat BOVEN OP een boom! Wat ben jij hoog! 🙌');
        return;
      }
      sound.play('chime');
      needs.delight(JOY);
      hud.tell(SEEN[visits % SEEN.length], 4);
    },
  };
}
