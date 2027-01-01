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
import { heightAt, ISLAND, islandAt, levelGround } from './world.js';

export const BRICKS_PER_STEP = 6;
const STEPS = ['de vloer', 'de muren', 'het dak met dakpannen', 'het bed en de boekenkast'];
const DONE = ['🧱 De vloer ligt! Nu de muren nog.', '🧱 De muren staan! Er moet nog een dak op.', '🏠 Wat een mooi dak! Nu de spullen erin.'];
// where the house may come, seen from you: the best place nearby is chosen
const DISTANCES = [6.5, 8, 10, 13, 17, 22]; // metres
const DIRECTIONS = 16;
const YARD = 0.8; // metres of level ground around the walls
const ROOM = 0.6; // metres that stay free of trees around the walls
const ROOM_FOR_OTHERS = 3.5; // metres to a brook, a fire, the treasure and so on
const BANK_WITH_TREES = 2.5; // metres around the walls where the ground changes most
const TREE_STANDS = 0.35; // metres the ground under a tree may change; more, and the tree has to go
const AROUND = 9; // metres around the middle where the ground can change
const MAX_TREES = 10; // that you chop down for it
const STICKS_PER_TREE = 2;
const MAX_SLOPE = 6; // metres of difference that you can still make level
const LOWEST = 0.5, LOWEST_FLOOR = 1.3; // metres above the sea
const WEIGHT = { tree: 1, slope: 1.5, distance: 0.6, turn: 0.5 }; // what makes a place less good
const LOOK_AGAIN_AFTER = 1.5; // metres you walk
const BUILD_REACH = 6; // metres from the walls
const BOOK_REACH = 1.9;
const READ_FUN = 25;
const COMFORT = 1; // you sleep twice as well in a real bed
const SMOKE_PER_SECOND = 1.6;
const CLEAR = 5.6; // metres around the middle without grass

// `chopTree(tree)` makes room; `reshapeGround(x, z, radius, dug)` shows that the ground changed
export function createHouse({ scene, player, trees, chopTree, reshapeGround, keepClear, cycle, inventory, hud, sound, needs }) {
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

  function groundUnder(place) {
    const heights = [];
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const { x, z } = toWorld(place, (i / 4) * SIZE.w, (j / 4) * SIZE.d);
      heights.push(heightAt(x, z));
    }
    return { low: Math.min(...heights), high: Math.max(...heights), middle: heights.reduce((sum, height) => sum + height, 0) / heights.length };
  }
  const floorHeight = (place) => Math.max(LOWEST_FLOOR, groundUnder(place).middle);

  // trees where the house comes, or where the ground changes too much
  const inTheWay = (place, height, nearby) => nearby.filter((tree) => !tree.felled
    && (covers(place, tree, ROOM + tree.radius) || (covers(place, tree, BANK_WITH_TREES) && Math.abs(height - tree.y) > TREE_STANDS)));

  // how good a place is: 0 = perfect, Infinity = impossible
  function badness(place, nearbyTrees, others) {
    const { low, high } = groundUnder(place);
    if (low < LOWEST || high - low > MAX_SLOPE || others.some((spot) => covers(place, spot, ROOM_FOR_OTHERS))) return Infinity;
    const chopped = inTheWay(place, floorHeight(place), nearbyTrees).length;
    if (chopped > MAX_TREES) return Infinity;
    return chopped * WEIGHT.tree + (high - low) * WEIGHT.slope + place.distance * WEIGHT.distance + Math.abs(place.turn) * WEIGHT.turn;
  }

  // the best place around you, with its front door towards you; null = none
  function findPlace() {
    const { x, z } = player.pos;
    const reach = Math.max(...DISTANCES) + AROUND;
    const isNear = (spot) => Math.hypot(spot.x - x, spot.z - z) < reach;
    const nearbyTrees = trees.filter(isNear), others = keepClear().filter(isNear);
    let best = null, least = Infinity;
    for (const distance of DISTANCES) for (let i = 0; i < DIRECTIONS; i++) {
      const turn = ((i + 1) >> 1) * (i % 2 ? 1 : -1) * ((Math.PI * 2) / DIRECTIONS); // straight ahead first
      const yaw = player.yaw + turn;
      const place = { x: x - Math.sin(yaw) * distance, z: z - Math.cos(yaw) * distance, yaw, distance, turn };
      const bad = badness(place, nearbyTrees, others);
      if (bad < least) { best = place; least = bad; }
    }
    return best;
  }

  const atHome = () => islandAt(player.pos.x, player.pos.z) === ISLAND;
  let found = null; // { x, z, place }: what you found, and where you stood then

  function canBuildHere() {
    if (house || player.swimming || player.flying || inventory.bricks < BRICKS_PER_STEP || !atHome()) return false;
    const { x, z } = player.pos;
    if (!found || Math.hypot(found.x - x, found.z - z) > LOOK_AGAIN_AFTER) found = { x, z, place: findPlace() };
    return found.place !== null;
  }

  function whyNot() {
    if (house) return 'Je hebt al een huisje! Loop ernaartoe.';
    if (inventory.bricks < BRICKS_PER_STEP) return `Je hebt ${BRICKS_PER_STEP} bakstenen nodig, en je hebt er ${inventory.bricks}. Zoek op het strand! 🧱`;
    if (!atHome()) return 'Dit huisje bouw je op je eigen eiland.';
    if (player.swimming || player.flying) return 'Ga eerst op het land staan.';
    return 'Loop een klein stukje verder en probeer het nog eens.';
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

  // returns how many trees had to go; `y`: how high the floor lies
  function place({ x, z, yaw, y = floorHeight({ x, z, yaw }) }, step) {
    const chopped = inTheWay({ x, z, yaw }, y, trees);
    chopped.forEach(chopTree);
    levelGround({ x, z, yaw, w: SIZE.w + 2 * YARD, d: SIZE.d + 2 * YARD, height: y });
    reshapeGround(x, z, AROUND, false);
    house = { x, z, yaw, step, y, model: createHouseModel(), landform: null };
    house.model.group.position.set(x, y, z);
    house.model.group.rotation.y = yaw;
    scene.add(house.model.group);
    finishStep();
    return chopped.length;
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
    const spot = findPlace() ?? found.place;
    inventory.useBricks(BRICKS_PER_STEP);
    const chopped = place(spot, 1);
    player.yaw = spot.yaw; // look, there it is
    player.pitch = -0.1;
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
    save: () => ({ booksRead, house: house && { x: house.x, z: house.z, yaw: house.yaw, y: house.y, step: house.step } }),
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
        if (complete() || !covers(house, player.pos, BUILD_REACH)) return null;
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
