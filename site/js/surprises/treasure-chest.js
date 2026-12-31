// A treasure chest buried on the island, marked with a red X. Dig it up,
// and take what is inside.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';
import { createChestModel } from './chest-model.js';
import { createLoot } from './loot.js';
import { heightAt, ISLAND, pointAt } from '../world.js';

const FROM_START = [50, 110]; // metres from where you start
const HEIGHTS = [2, 9];
const REACH = 2.6;
const DIG_SECONDS = 1.6;
const BURIED = 0.9; // metres under the sand
const COINS = 14;

export function findTreasureSpot(start, rng) {
  for (let tries = 0; tries < 500; tries++) {
    const { x, z } = pointAt(rng() * Math.PI * 2, Math.sqrt(rng()) * ISLAND.radius);
    const y = heightAt(x, z);
    const distance = Math.hypot(x - start.x, z - start.z);
    if (y >= HEIGHTS[0] && y <= HEIGHTS[1] && distance >= FROM_START[0] && distance <= FROM_START[1]) return { x, z };
  }
  return { x: start.x + 50, z: start.z };
}

function createMark() {
  const mark = new THREE.Group();
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.2), matte('#d8262b'));
    plank.rotation.y = turn;
    plank.position.y = 0.05;
    mark.add(plank);
  }
  return mark;
}

// what lies in the first treasure; `goldPile`: the coins in the chest
export const PIRATE_LOOT = ({ tummy, goldPile }) => [
  {
    icon: '🥥', name: 'de gouden kokosnoten', said: '🥥 Twee gouden kokosnoten in je tas!',
    give() { tummy.addCoconut(true); tummy.addCoconut(true); },
  },
  { icon: '👑', name: 'de kroon', said: '👑 Een kroon! Nu ben jij de baas van het eiland!' },
  { icon: '💎', name: 'de diamant', said: '💎 Oooh, wat glinstert die mooi!' },
  { icon: '🪙', name: 'de gouden munten', said: '🪙 Rinkeldekinkel! Je zakken zitten vol goud!', part: goldPile },
];

// and in the one from the map in the hollow tree
export const SQUIRREL_LOOT = ({ tummy, goldPile }) => [
  { icon: '🌰', name: 'de gouden eikel', said: '🌰 Een gouden eikel! Een eekhoorn heeft hier lang voor gespaard.' },
  { icon: '🍓', name: 'de aardbeien', said: '🍓 Tien verse aardbeien! Hoe kan dat, na honderd jaar?', give() { tummy.addFruit('strawberry', 10); } },
  { icon: '🔮', name: 'de toverbal', said: '🔮 Een toverbal! Hij zegt: "Jij wordt later iets heel leuks."' },
  { icon: '🪙', name: 'de zilveren munten', said: '🪙 Klingeling! Nog meer munten!', part: goldPile },
];

// `hidden`: there is nothing to see until you `reveal()` it; `loot`: what is in it (see above)
export function createTreasureChest({ scene, player, inventory, hud, sound, needs, tummy, spot, loot: contents = PIRATE_LOOT, hidden = false }) {
  const ground = heightAt(spot.x, spot.z);
  const mark = createMark();
  mark.position.set(spot.x, ground, spot.z);
  const { chest, lid, coins: goldPile } = createChestModel();
  chest.position.set(spot.x, ground - BURIED, spot.z);
  chest.visible = false;
  scene.add(mark, chest);
  const coins = createParticles(scene, (coin, dt) => {
    coin.object.position.addScaledVector(coin.velocity, dt);
    coin.velocity.y -= 9 * dt;
  });
  let digging = null; // seconds of digging so far
  let done = false;
  let secret = hidden;
  mark.visible = !hidden;
  const isNear = () => Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) < REACH;
  const loot = createLoot({
    chest, inventory, hud, sound, needs,
    canReach: () => done && isNear(),
    items: contents({ tummy, goldPile }),
  });
  // the things only show once the chest is up
  chest.traverse((part) => { if (part.isSprite) part.visible = false; });

  // the chest is up and open, with everything in it to see
  function open() {
    done = true;
    chest.visible = true;
    chest.position.y = ground;
    lid.rotation.x = -1.7;
    chest.traverse((part) => { if (part.isSprite) part.visible = true; });
  }

  function treasureFound() {
    open();
    sound.play('fanfare');
    needs.delight(50);
    hud.celebrate('🏴‍☠️ Je hebt de schatkist gevonden! Wat een schat! 💰');
    for (let i = 0; i < COINS; i++) {
      const sprite = textSprite('🪙', 0.35, false);
      sprite.position.set(spot.x, ground + 0.8, spot.z);
      coins.add(sprite, rand(1.2, 2), { velocity: new THREE.Vector3(rand(-2, 2), rand(4, 7), rand(-2, 2)) });
    }
  }

  return {
    get spot() { return spot; },
    get found() { return done; },
    get secret() { return secret; },
    // from now on the red cross is there
    reveal() {
      secret = false;
      mark.visible = true;
    },
    save: () => ({ done, taken: loot.save() }),
    load(data) {
      if (!data.done) return;
      open();
      loot.load(data.taken);
    },
    source: {
      prompt() {
        if (done) return loot.source.prompt();
        return !secret && digging === null && isNear() ? 'graven! ⛏️ Hier is iets verstopt' : null;
      },
      act() {
        if (done) { loot.source.act(); return; }
        digging = 0;
        chest.visible = true;
        sound.play('build');
      },
    },
    update(dt) {
      coins.update(dt);
      if (digging === null || done) return;
      digging += dt;
      const rise = Math.min(1, digging / DIG_SECONDS);
      chest.position.y = ground - BURIED * (1 - rise);
      lid.rotation.x = -1.7 * Math.max(0, (rise - 0.7) / 0.3);
      if (rise >= 1) treasureFound();
    },
  };
}
