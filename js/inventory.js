// What you carry besides food: sticks and, one day, a treasure map.

export function createInventory(hud) {
  const things = { sticks: 0, map: false };
  hud.showWood(things.sticks);
  return {
    get sticks() { return things.sticks; },
    get hasMap() { return things.map; },
    addSticks(count) { things.sticks += count; hud.showWood(things.sticks); },
    // false if you do not have that many
    useSticks(count) {
      if (things.sticks < count) return false;
      things.sticks -= count;
      hud.showWood(things.sticks);
      return true;
    },
    giveMap() { things.map = true; },
  };
}
