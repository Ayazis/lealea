// Fruit to pick: bananas, pineapples, strawberries, mangos, oranges, and apples
// at the farms. In fruit/: kinds.js = what there is, plants.js = how it looks.
import * as THREE from 'three';
import { leafMaterials } from './nature/leaf-material.js';
import { mulberry32 } from './noise.js';
import { createNearby } from './nearby.js';
import { clayMaterial } from './shaping/clay.js';
import { FARM_PLANS } from './farms/layout.js';
import { FRUITS } from './fruit/kinds.js';
import { PLANTS } from './fruit/plants.js';
import { heightAt, isBuiltUp, ISLANDS, MOUNTAIN, randomSpotOn } from './world.js';

const SEED = 88;
const TRIES_PER_PLANT = 60;
const ROOM = 1.9; // metres between a plant and the trunk of a tree
const ROOM_FOR_OTHERS = 5; // metres to the treasure, the rocket and so on
const MAX_SCALE = 1.8; // the biggest islands get this many times more than the first one
const ORCHARD_STEP = 9;
const GROW_BACK_SECONDS = 100;
const FIRST_TASTE_FUN = 15, FUN = 4;
const PLANTS_SEEN_FROM = 200, FRUIT_SEEN_FROM = 60; // metres

const near = (a, b, distance) => Math.hypot(a.x - b.x, a.z - b.z) < distance;

// wild plants of one kind on one island
function wildSpots({ heights: [lowest, highest], perIsland }, island, { trees, taken, rng }) {
  const wanted = Math.round(perIsland * Math.min(MAX_SCALE, island.radius / ISLANDS[0].radius));
  const spots = [];
  for (let tries = 0; tries < wanted * TRIES_PER_PLANT && spots.length < wanted; tries++) {
    const spot = randomSpotOn(island, rng);
    const height = heightAt(spot.x, spot.z);
    if (height < lowest || height > highest || isBuiltUp(spot.x, spot.z, 3) || near(spot, MOUNTAIN, MOUNTAIN.radius + 3)) continue;
    if (taken.some((other) => near(other, spot, ROOM_FOR_OTHERS)) || trees.some((tree) => near(tree, spot, ROOM + tree.radius))) continue;
    taken.push(spot);
    spots.push(spot);
  }
  return spots;
}

// apple trees in neat rows
const orchardSpots = () => FARM_PLANS.flatMap(({ x, z, orchard }) => {
  const spots = [];
  for (let along = ORCHARD_STEP / 2; along < orchard.w; along += ORCHARD_STEP) {
    for (let across = ORCHARD_STEP / 2; across < orchard.d; across += ORCHARD_STEP) spots.push({ x: x + orchard.x - orchard.w / 2 + along, z: z + orchard.z - orchard.d / 2 + across });
  }
  return spots;
});

// all plants of one kind: the leaves, and the fruit that hangs on them
function createPlants(scene, { plant, fruit, spots: fruitSpots }, spots, rng) {
  const { material, shadow } = leafMaterials();
  const dummy = new THREE.Object3D();
  const leaves = [], fruits = []; // fruits[i] = everything that hangs on plant i
  for (const { x, z } of spots) {
    dummy.position.set(x, heightAt(x, z) - 0.04, z);
    dummy.rotation.y = rng() * Math.PI * 2;
    dummy.scale.setScalar(0.9 + rng() * 0.25);
    dummy.updateMatrix();
    const matrix = dummy.matrix.clone();
    leaves.push({ x, z, matrix });
    fruits.push(fruitSpots.map((at) => ({ x, z, hidden: false, matrix: matrix.clone().multiply(new THREE.Matrix4().setPosition(at)) })));
  }
  const green = createNearby(scene, { geometry: plant, material, items: leaves, reach: PLANTS_SEEN_FROM });
  green.mesh.customDepthMaterial = shadow;
  const ripe = createNearby(scene, { geometry: fruit, material: clayMaterial(), items: fruits.flat(), reach: FRUIT_SEEN_FROM });
  return {
    show(i, isRipe) {
      for (const one of fruits[i]) one.hidden = !isRipe;
      ripe.changed();
    },
    update(pos) { green.update(pos); ripe.update(pos); },
  };
}

// `taken`: spots where nothing may grow; `solids`: what the player bumps into
export function createFruit({ scene, player, trees, solids, taken, tummy, hud, sound, needs }) {
  const rng = mulberry32(SEED);
  const room = [...taken];
  const plants = []; // { x, z, kind, reach, show, ripe, back }
  const kinds = []; // what is drawn, for each kind
  const tasted = new Set();

  function plant(kind, model, spots) {
    const drawn = createPlants(scene, model, spots, rng);
    kinds.push(drawn);
    spots.forEach((spot, i) => {
      plants.push({ ...spot, kind, reach: model.reach, show: (ripe) => drawn.show(i, ripe), ripe: true, back: 0 });
      if (model.trunk) solids.push({ ...spot, radius: model.trunk });
    });
  }

  const byIsland = new Map(ISLANDS.map((island) => [island, trees.filter((tree) => tree.island === island)]));
  for (const [kind, make] of Object.entries(PLANTS)) {
    const model = make();
    if (!FRUITS[kind].heights) { plant(kind, model, orchardSpots()); continue; }
    plant(kind, model, [...byIsland].flatMap(([island, nearby]) => wildSpots(FRUITS[kind], island, { trees: nearby, taken: room, rng })));
  }

  // puts fruit in your bag; also used for the corn of the farms
  function pick(kind) {
    const { icon, amount } = FRUITS[kind];
    tummy.addFruit(kind, amount);
    sound.play('caught');
    const isNew = !tasted.has(kind);
    tasted.add(kind);
    needs.delight(isNew ? FIRST_TASTE_FUN : FUN);
    hud.tell(isNew ? `${icon} Iets nieuws in je tas! Je vond al ${tasted.size} van de ${Object.keys(FRUITS).length} soorten.` : `${icon} Hap! +${amount}`, isNew ? 4 : 2);
  }

  function inReach() {
    let best = null, bestDistance = Infinity;
    for (const one of plants) {
      const distance = one.ripe ? Math.hypot(one.x - player.pos.x, one.z - player.pos.z) : Infinity;
      if (distance < one.reach && distance < bestDistance) { best = one; bestDistance = distance; }
    }
    return best;
  }

  return {
    pick,
    spots: plants,
    get kindsFound() { return tasted.size; },
    save: () => [...tasted],
    load(kinds) { kinds.forEach((kind) => tasted.add(kind)); },
    source: {
      prompt() {
        const found = player.swimming || player.flying ? null : inReach();
        return found && `${FRUITS[found.kind].one} plukken ${FRUITS[found.kind].icon}`;
      },
      act() {
        const found = inReach();
        if (!found) return;
        found.ripe = false;
        found.back = GROW_BACK_SECONDS;
        found.show(false);
        pick(found.kind);
      },
    },
    update(dt) {
      for (const kind of kinds) kind.update(player.pos);
      for (const one of plants) {
        if (one.ripe) continue;
        one.back -= dt;
        if (one.back > 0) continue;
        one.ripe = true;
        one.show(true);
      }
    },
  };
}
