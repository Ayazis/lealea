// Bricks from the cargo of the sunken ship: the sea spread them over the beach.
import * as THREE from 'three';
import { painted, clayMaterial, COAT } from './shaping/clay.js';
import { mergeShapes } from './shaping/merge.js';
import { createGroundItems } from './ground-items.js';
import { mulberry32 } from './noise.js';
import { heightAt, ISLAND, pointAt } from './world.js';

const PILES = 60;
const IN_A_PILE = 2;
const HEIGHTS = [0.35, 2.2]; // metres above the sea: on the sand
const GROW_BACK_SECONDS = 120;
const SEED = 77;

function pileGeometry() {
  const brick = (x, y, z, turn, color) => painted(new THREE.BoxGeometry(0.42, 0.13, 0.2).rotateY(turn).translate(x, y, z), color, COAT.skin);
  return mergeShapes([brick(-0.12, 0.05, 0, 0.2, '#b4533a'), brick(0.26, 0.05, 0.12, -0.5, '#a3472f'), brick(0.05, 0.18, 0.04, 0.9, '#c4634a')]);
}

function scatter() {
  const rng = mulberry32(SEED);
  const spots = [];
  for (let tries = 0; tries < PILES * 60 && spots.length < PILES; tries++) {
    const { x, z } = pointAt(rng() * Math.PI * 2, ISLAND.radius * (0.55 + rng() * 0.8));
    const y = heightAt(x, z);
    if (y > HEIGHTS[0] && y < HEIGHTS[1]) spots.push({ x, y, z, yaw: rng() * Math.PI, back: 0 });
  }
  return spots;
}

export function createBricks({ scene, player, inventory, hud, sound }) {
  let told = false;
  return createGroundItems({
    scene, player,
    spots: scatter(),
    geometry: pileGeometry(),
    material: clayMaterial(),
    lift: 0,
    growBackSeconds: GROW_BACK_SECONDS,
    onPick() {
      inventory.addBricks(IN_A_PILE);
      sound.play('pick');
      hud.tell(told ? `🧱 ${inventory.bricks} bakstenen!` : '🧱 Bakstenen uit het schip! Daar kun je een echt huisje van bouwen (B).', told ? 1.5 : 4);
      told = true;
    },
  });
}
