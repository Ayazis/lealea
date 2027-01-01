// What you carry besides food: sticks, bricks, a treasure map one day, and things from treasure chests.

export function createInventory(hud) {
  const things = { sticks: 0, bricks: 0, map: false, rod: false, treasures: [] };
  const show = () => hud.showWood(things.sticks, things.bricks, things.treasures);
  show();
  return {
    get sticks() { return things.sticks; },
    get hasMap() { return things.map; },
    addSticks(count) { things.sticks += count; show(); },
    // false if you do not have that many
    useSticks(count) {
      if (things.sticks < count) return false;
      things.sticks -= count;
      show();
      return true;
    },
    get bricks() { return things.bricks; },
    addBricks(count) { things.bricks += count; show(); },
    useBricks(count) {
      if (things.bricks < count) return false;
      things.bricks -= count;
      show();
      return true;
    },
    giveMap() { things.map = true; },
    get hasRod() { return things.rod; },
    giveRod() { things.rod = true; },
    addTreasure(icon) { things.treasures.push(icon); show(); },
    save: () => things,
    load(data) { Object.assign(things, data); show(); },
  };
}
