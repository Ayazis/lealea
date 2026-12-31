// A real brick house that you build yourself: floor, walls, a roof with tiles,
// and then everything inside. With a bed, and a reading room full of books.
// In house/: plan.js = what is where, model.js = how it looks, books.js = the stories.
import * as THREE from 'three';
import { createPuffs } from './campfire/puffs.js';
import { BOOKS } from './house/books.js';
import { createHouseModel } from './house/model.js';
import { BOOKCASE, CHIMNEY, PARTITION_X, RIDGE, SIZE, solidsFor } from './house/plan.js';
import { withName } from './name.js';
import { createSolids } from './solids.js';
import { heightAt, ISLAND } from './world.js';

export const BRICKS_PER_STEP = 6;
const STEPS = ['de vloer', 'de muren', 'het dak met dakpannen', 'het bed en de boekenkast'];
const DONE = ['🧱 De vloer ligt! Nu de muren nog.', '🧱 De muren staan! Er moet nog een dak op.', '🏠 Wat een mooi dak! Nu de spullen erin.'];
const AHEAD = 5.5; // metres in front of you
const ROOM = 0.6; // metres that stay free around the walls
const MAX_TREES = 4; // that you chop down for it
const STICKS_PER_TREE = 2;
const MAX_SLOPE = 2.3; // metres of difference under the floor
const LOWEST = 1.2, HIGHEST = 22;
const BUILD_REACH = 7;
const BOOK_REACH = 1.9;
const READ_FUN = 25;
const COMFORT = 1; // you sleep twice as well in a real bed
const SMOKE_PER_SECOND = 1.6;
const CLEAR = 5.6; // metres around the middle without grass

// `forest`: { trees, fell(tree) }: leafy trees may be chopped down to make room
export function createHouse({ scene, player, forest, keepClear, cycle, inventory, hud, sound, needs }) {
  let house = null; // { x, y, z, yaw, step, model, landform }
  let booksRead = 0;
  const smoke = createPuffs(scene);

  const complete = () => house?.step === STEPS.length;
  // a spot of the plan in the world, and the other way around
  const toWorld = ({ x, z, yaw }, px, pz) => ({ x: x + px * Math.cos(yaw) + pz * Math.sin(yaw), z: z - px * Math.sin(yaw) + pz * Math.cos(yaw) });
  function toPlan({ x, z, yaw }, pos) {
    const dx = pos.x - x, dz = pos.z - z;
    return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
  }
  const covers = (place, spot, margin) => {
    const { x, z } = toPlan(place, spot);
    return Math.abs(x) < SIZE.w / 2 + margin && Math.abs(z) < SIZE.d / 2 + margin;
  };

  // in front of you, with its front door towards you
  const placeAhead = () => ({ x: player.pos.x - Math.sin(player.yaw) * AHEAD, z: player.pos.z - Math.cos(player.yaw) * AHEAD, yaw: player.yaw });

  function groundUnder(place) {
    const heights = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const { x, z } = toWorld(place, (i / 4) * SIZE.w, (j / 4) * SIZE.d);
      heights.push(heightAt(x, z));
    }
    return { low: Math.min(...heights), high: Math.max(...heights) };
  }

  const inTheWay = (place) => forest.trees.filter((tree) => !tree.felled && covers(place, tree, ROOM + tree.radius));

  function canBuildHere() {
    if (house || player.swimming || player.flying || inventory.bricks < BRICKS_PER_STEP) return false;
    const place = placeAhead();
    if (Math.hypot(place.x - ISLAND.x, place.z - ISLAND.z) > ISLAND.radius * 1.5) return false;
    const { low, high } = groundUnder(place);
    if (low < LOWEST || high > HIGHEST || high - low > MAX_SLOPE) return false;
    const trees = inTheWay(place);
    return trees.length <= MAX_TREES && trees.every((tree) => tree.kind === 'leafy') // (palms have coconuts, and monkeys)
      && !keepClear().some((spot) => covers(place, spot, 1.5));
  }

  function whyNot() {
    if (house) return 'Je hebt al een huisje! Loop ernaartoe.';
    if (inventory.bricks < BRICKS_PER_STEP) return `Je hebt ${BRICKS_PER_STEP} bakstenen nodig. Zoek op het strand! 🧱`;
    return 'Zoek een vlakke plek op je eiland, zonder palmbomen.';
  }

  // the house as far as it is built now
  function finishStep() {
    house.model.show(house.step);
    const solids = solidsFor(house.step).map((solid) => ({ ...solid, ...toWorld(house, solid.x, solid.z), yaw: house.yaw, top: solid.top + house.y, bottom: solid.bottom > 0 ? solid.bottom + house.y : undefined }));
    const landform = createSolids(solids);
    const old = player.landforms.indexOf(house.landform);
    if (old >= 0) player.landforms[old] = landform; else player.landforms.push(landform);
    house.landform = landform;
  }

  function place({ x, z, yaw }, step) {
    inTheWay({ x, z, yaw }).forEach(forest.fell);
    house = { x, z, yaw, step, y: groundUnder({ x, z, yaw }).high + 0.02, model: createHouseModel(), landform: null };
    house.model.group.position.set(x, house.y, z);
    house.model.group.rotation.y = yaw;
    scene.add(house.model.group);
    finishStep();
  }

  function celebrateStep() {
    sound.play('build');
    needs.delight(20);
    if (house.step < STEPS.length) { hud.tell(DONE[house.step - 1], 4); return; }
    sound.play('fanfare');
    needs.delight(50);
    hud.celebrate('🏠 Je eigen huisje van baksteen is KLAAR! Kom binnen! 🎉');
  }

  function start() {
    const spot = placeAhead();
    const chopped = inTheWay(spot).length;
    inventory.useBricks(BRICKS_PER_STEP);
    place(spot, 1);
    celebrateStep();
    if (!chopped) return;
    inventory.addSticks(chopped * STICKS_PER_TREE);
    hud.tell(`🪓 Hak, hak! De bomen maken plaats: +${chopped * STICKS_PER_TREE} 🪵. En de vloer ligt!`, 4);
  }

  function buildOn() {
    if (complete()) return;
    if (!inventory.useBricks(BRICKS_PER_STEP)) {
      hud.tell(`Je hebt ${BRICKS_PER_STEP} bakstenen nodig, en je hebt er ${inventory.bricks}. Zoek op het strand! 🧱`, 4);
      return;
    }
    house.step++;
    finishStep();
    celebrateStep();
  }

  function read() {
    const [title, ...pages] = BOOKS[booksRead % BOOKS.length];
    booksRead++;
    sound.play('page');
    needs.delight(READ_FUN);
    hud.speak([title, ...pages].map(withName), 3);
  }

  const isInside = (pos) => Boolean(house) && covers(house, pos, 0) && Math.abs(pos.y - house.y) < 2;

  function atBookcase() {
    if (!complete() || !isInside(player.pos)) return false;
    const { x, z } = toPlan(house, player.pos);
    return x > PARTITION_X && Math.hypot(x - BOOKCASE.x, z - BOOKCASE.z) < BOOK_REACH;
  }

  return {
    canBuildHere, whyNot, start,
    get booksRead() { return booksRead; },
    get spot() { return house && { x: house.x, z: house.z }; },
    get clearSpots() { return house ? [{ x: house.x, z: house.z, clear: CLEAR }] : []; },
    save: () => ({ booksRead, house: house && { x: house.x, z: house.z, yaw: house.yaw, step: house.step } }),
    load(data) {
      ({ booksRead } = data);
      if (data.house) place(data.house, data.house.step);
    },
    comfortAt: (pos) => (complete() && isInside(pos) ? { bonus: COMFORT, text: '🛏️ Lekker onder de dekens in je eigen bed...' } : { bonus: 0, text: '' }),
    // E: build on, or read a book
    source: {
      prompt() {
        if (!house || player.flying) return null;
        if (atBookcase()) return 'een boek lezen 📖';
        if (complete() || !covers(house, player.pos, BUILD_REACH - SIZE.d / 2)) return null;
        return `verder bouwen: ${STEPS[house.step]} (${BRICKS_PER_STEP} 🧱), stap ${house.step + 1} van ${STEPS.length}`;
      },
      act() { if (atBookcase()) read(); else buildOn(); },
    },
    update(dt) {
      smoke.update(dt);
      if (!house) return;
      house.model.glow(1.6 * cycle.night);
      if (complete()) {
        const top = toWorld(house, CHIMNEY.x, CHIMNEY.z);
        if (Math.random() < dt * SMOKE_PER_SECOND) smoke.smoke(new THREE.Vector3(top.x, house.y + RIDGE + 1.2, top.z));
      }
    },
  };
}
