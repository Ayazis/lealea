// Surprise: a pirate's treasure chest on the bottom of the sea. Dive and take what is inside.
import { createChestModel } from '../surprises/chest-model.js';
import { createLoot } from '../surprises/loot.js';
import { seaSpot } from './seabed.js';

const DEPTH = 5;
const FIND_DISTANCE = 3.5;

export function createTreasure(spawnAngle, { hud, inventory, sound, needs }) {
  const { chest, lid, coins } = createChestModel();
  lid.rotation.x = -1.7; // open
  chest.position.copy(seaSpot(spawnAngle + 0.05, DEPTH));
  chest.scale.setScalar(1.3);
  chest.rotation.y = Math.atan2(-chest.position.x, -chest.position.z); // lid opens towards the beach
  let found = false;
  let near = false;
  const loot = createLoot({
    chest, inventory, hud, sound, needs,
    canReach: () => near,
    items: [
      { icon: '🦪', name: 'de parel', said: '🦪 Een glanzende parel uit de zee!' },
      { icon: '💍', name: 'de piratenring', said: '💍 De ring van de piratenkapitein! Arrr!' },
      { icon: '🪙', name: 'de gouden munten', said: '🪙 Blub, blub... wat een hoop goud!', part: coins },
    ],
  });

  return {
    chest,
    source: loot.source,
    save: () => ({ found, taken: loot.save() }),
    load(data) {
      found = data.found;
      loot.load(data.taken);
    },
    // `diver`: where your eyes are; `under`: below the surface
    update(diver, under) {
      near = under && diver.distanceTo(chest.position) < FIND_DISTANCE;
      if (found || !near) return;
      found = true;
      hud.celebrate('🏴‍☠️ Wauw! Je hebt de piratenschat gevonden! 💰');
    },
  };
}
