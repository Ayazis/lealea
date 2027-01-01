// Says hello when you reach a new island for the first time.
import { heightAt, islandAt, ISLANDS } from './world.js';

const ON_LAND = 1.0; // metres above the sea
const DISCOVERY_JOY = 30;

export function createArrival(player, hud, sound, needs) {
  const visited = new Set([ISLANDS[0]]);
  return {
    save: () => [...visited].map(({ name }) => name),
    load(names) { for (const island of ISLANDS) if (names.includes(island.name)) visited.add(island); },
    update() {
      if (player.swimming || heightAt(player.pos.x, player.pos.z) < ON_LAND) return;
      const island = islandAt(player.pos.x, player.pos.z);
      if (visited.has(island)) return;
      visited.add(island);
      needs.delight(DISCOVERY_JOY);
      sound.play('fanfare');
      hud.celebrate(`${island.mainland ? '🧭' : '🏝️'} Hoera! Je hebt ${island.name} ontdekt! (${visited.size} van de ${ISLANDS.length})`);
    },
  };
}
