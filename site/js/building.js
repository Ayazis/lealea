// Things you build: a hut against a tree, and sandcastles on the beach.
// In building/: hut-model.js and sandcastle-model.js = what they look like.
import { createHutModel } from './building/hut-model.js';
import { createSandcastleModel } from './building/sandcastle-model.js';
import { heightAt } from './world.js';

const HUT_COST = 8;
const MAX_HUTS = 3;
const TREE_REACH = 3.2; // metres from the trunk to start a hut
const HUT_SHELTER = 3;
const HUTS_APART = 15; // one hut per spot // metres from the middle of the hut that count as inside
const MAX_CASTLES = 5;
const CASTLE_SPACE = 3;
const BEACH = [0.3, 1.4]; // metres above the sea where the sand is good for castles
const GROW_SECONDS = 1.6;

export function createBuilding(scene, player, trees, inventory, hud, sound, needs) {
  const huts = [];
  const castles = []; // { model, x, z, growing }

  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  function treeInReach() {
    return trees.find((tree) => !tree.felled && distance(tree, player.pos) < TREE_REACH + tree.radius && huts.every((hut) => distance(hut, player.pos) > HUTS_APART));
  }

  // `facing`: the side of the tree the hut leans against
  function placeHut(tree, facing) {
    const model = createHutModel();
    model.position.set(tree.x, heightAt(tree.x + Math.cos(facing) * 1.4, tree.z + Math.sin(facing) * 1.4) - 0.05, tree.z);
    model.rotation.y = -facing;
    scene.add(model);
    huts.push({ tree, facing, x: tree.x + Math.cos(facing) * 1.8, z: tree.z + Math.sin(facing) * 1.8 });
  }

  function placeCastle(x, z, growing) {
    const model = createSandcastleModel();
    model.position.set(x, heightAt(x, z) - 0.05, z);
    model.scale.setScalar(Math.max(0.01, growing));
    scene.add(model);
    castles.push({ model, x, z, growing });
  }

  function buildHut() {
    const tree = treeInReach();
    inventory.useSticks(HUT_COST);
    placeHut(tree, Math.atan2(player.pos.z - tree.z, player.pos.x - tree.x));
    sound.play('build');
    sound.play('fanfare');
    needs.delight(30);
    hud.tell('🛖 Je hutje is klaar! Hier slaap je heerlijk.', 3);
  }

  function buildSandcastle() {
    placeCastle(player.pos.x - Math.sin(player.yaw) * 1.6, player.pos.z - Math.cos(player.yaw) * 1.6, 0);
    sound.play('build');
    needs.delight(22);
    hud.tell('🏰 Een zandkasteel! Wat mooi!', 3);
  }

  const onSand = () => {
    const ground = heightAt(player.pos.x, player.pos.z);
    return !player.swimming && ground > BEACH[0] && ground < BEACH[1];
  };

  return {
    // the action button: a hut needs sticks and a tree, a castle needs sand
    sources: [
      {
        prompt: () => (inventory.sticks >= HUT_COST && huts.length < MAX_HUTS && !player.swimming && treeInReach() ? `hier een HUTJE bouwen (${HUT_COST} 🪵)` : null),
        act: buildHut,
      },
      {
        prompt: () => (onSand() && castles.length < MAX_CASTLES && castles.every((castle) => distance(castle, player.pos) > CASTLE_SPACE) ? 'een zandkasteel bouwen 🏰' : null),
        act: buildSandcastle,
      },
    ],
    get castleCount() { return castles.length; },
    get spots() { return [...huts, ...castles]; },
    save: () => ({
      huts: huts.map(({ tree, facing }) => ({ tree: trees.indexOf(tree), facing })),
      castles: castles.map(({ x, z }) => ({ x, z })),
    }),
    load(saved) {
      for (const { tree, facing } of saved.huts) placeHut(trees[tree], facing);
      for (const { x, z } of saved.castles) placeCastle(x, z, 1);
    },
    comfortAt(pos) {
      const inside = huts.some((hut) => distance(hut, pos) < HUT_SHELTER);
      return inside ? { bonus: 0.5, text: '🛖 Lekker beschut in je hutje...' } : { bonus: 0, text: '' };
    },
    update(dt) {
      for (const castle of castles) {
        if (castle.growing >= 1) continue;
        castle.growing = Math.min(1, castle.growing + dt / GROW_SECONDS);
        castle.model.scale.setScalar(Math.max(0.01, castle.growing));
      }
    },
  };
}
