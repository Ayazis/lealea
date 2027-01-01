// Digging holes, and filling them with water: your own swimming pool.
import * as THREE from 'three';
import { textSprite } from './animals/text-sprite.js';
import { matte } from './materials.js';
import { dig, heightAt, ISLAND } from './world.js';

const RADIUS = 2.8;
const DEPTH = 1.35;
const AHEAD = 3.3; // metres in front of you
const LOWEST = DEPTH + 0.6; // lower and the sea would seep in
const HIGHEST = 30;
const MAX_HOLES = 8;
const APART = RADIUS * 2.2;
const FILL_SECONDS = 4;
const POOL_FUN_PER_SECOND = 2;
const FINDS = [
  { emoji: '🪱', say: 'Een wriemelende worm! Hallo, meneer Worm! 👋' },
  { emoji: '🥾', say: 'Een oude laars... Van wie zou die zijn?' },
  { emoji: '🪙', say: 'Een oude gouden munt! ✨' },
  { emoji: '🦴', say: 'Een bot! Misschien van een dinosaurus! 🦕' },
  { emoji: '🧦', say: 'Eén sok. Waar is de andere?! 🤔' },
];

// `keepClear()` lists the spots that may not get a hole: they would be left floating
export function createHoles({ scene, player, trees, reshapeGround, keepClear, hud, sound, needs }) {
  const holes = []; // { x, z, level, item, water, filled, inside }
  let time = 0;

  const spotAhead = () => ({ x: player.pos.x - Math.sin(player.yaw) * AHEAD, z: player.pos.z - Math.cos(player.yaw) * AHEAD });
  const near = (a, b, distance) => Math.hypot(a.x - b.x, a.z - b.z) < distance;

  function canDig() {
    const spot = spotAhead();
    const height = heightAt(spot.x, spot.z);
    return holes.length < MAX_HOLES && !player.swimming && !player.flying
      && near(spot, ISLAND, ISLAND.radius * 1.2) && height > LOWEST && height < HIGHEST
      && !trees.some((tree) => near(tree, spot, RADIUS + tree.radius))
      && !holes.some((hole) => near(hole, spot, APART))
      && !keepClear().some((place) => near(place, spot, APART));
  }

  // the water reaches up to just below the lowest edge of the hole
  const rimLevel = ({ x, z }) => Math.min(...Array.from({ length: 12 }, (_, i) => heightAt(x + Math.cos((i / 6) * Math.PI) * RADIUS, z + Math.sin((i / 6) * Math.PI) * RADIUS))) - 0.2;

  // `yaw`: which way you looked, so the sand lies next to the hole; returns what was in it
  function makeHole(spot, level, yaw) {
    dig(spot.x, spot.z, RADIUS, DEPTH);
    reshapeGround(spot.x, spot.z, RADIUS);

    const side = { x: spot.x + Math.cos(yaw) * (RADIUS + 0.7), z: spot.z - Math.sin(yaw) * (RADIUS + 0.7) };
    const pile = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.8, 9), matte('#7a5332', { flatShading: true }));
    pile.position.set(side.x, heightAt(side.x, side.z) + 0.3, side.z);
    pile.castShadow = true;

    const find = FINDS[Math.floor(Math.random() * FINDS.length)];
    const item = textSprite(find.emoji, 0.7, false);
    item.position.set(spot.x, heightAt(spot.x, spot.z) + 0.4, spot.z);
    scene.add(pile, item);
    holes.push({ ...spot, level, yaw, item, water: null, filled: 0, inside: false });
    return find;
  }

  function digHole() {
    const spot = spotAhead();
    const find = makeHole(spot, rimLevel(spot), player.yaw);
    sound.play('build');
    needs.delight(15);
    hud.tell(`🕳️ Een diepe kuil! ${find.say}`, 5);
  }

  const emptyHoleHere = () => holes.find((hole) => !hole.water && near(hole, player.pos, RADIUS + 1.5));

  function pour(hole) {
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(RADIUS, 32).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#3cc3e8', transparent: true, opacity: 0.7, roughness: 0.08, side: THREE.DoubleSide }),
    );
    water.position.set(hole.x, hole.level - DEPTH, hole.z);
    // whatever lay in the hole makes room for a rubber duck
    scene.remove(hole.item);
    hole.item = textSprite('🦆', 0.8, false);
    hole.water = water;
    scene.add(water, hole.item);
  }

  function fill() {
    pour(emptyHoleHere());
    sound.play('drink');
    sound.play('splash');
    hud.tell('💦 Klok klok klok... de kuil loopt vol!', 4);
  }

  function updatePool(hole, dt) {
    if (hole.filled < 1) {
      hole.filled = Math.min(1, hole.filled + dt / FILL_SECONDS);
      if (hole.filled === 1) hud.tell('🏊 Je eigen zwembad! Spring erin!', 4);
    }
    hole.water.position.y = hole.level - DEPTH * (1 - hole.filled) + Math.sin(time * 2) * 0.02;
    hole.item.position.set(hole.x + Math.cos(time * 0.4), hole.water.position.y + 0.25, hole.z + Math.sin(time * 0.4));

    const inside = near(hole, player.pos, RADIUS * 0.8) && player.pos.y < hole.water.position.y;
    if (inside && !hole.inside) {
      sound.play('splash');
      hud.tell('SPLASH! 💦 Heerlijk!', 2);
    }
    hole.inside = inside;
    if (inside) needs.delight(POOL_FUN_PER_SECOND * dt);
  }

  return {
    canDig,
    get spots() { return holes; },
    save: () => holes.map(({ x, z, level, yaw, water, filled }) => ({ x, z, level, yaw, filled: water ? filled : null })),
    load(saved) {
      for (const { x, z, level, yaw, filled } of saved) {
        makeHole({ x, z }, level, yaw);
        if (filled === null) continue;
        const hole = holes[holes.length - 1];
        pour(hole);
        hole.filled = filled;
      }
    },
    whyNot: () => (holes.length >= MAX_HOLES ? `Je hebt al ${MAX_HOLES} kuilen gegraven!` : 'Zoek een open plek op je eiland, niet te dicht bij andere dingen.'),
    dig: digHole,
    source: { prompt: () => (emptyHoleHere() ? 'de kuil vol water laten lopen 🏊' : null), act: fill },
    update(dt) {
      time += dt;
      for (const hole of holes) if (hole.water) updatePool(hole, dt);
    },
  };
}
