// A treasure chest buried on the island, marked with a red X. Dig it up!
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';
import { heightAt, ISLAND, pointAt } from '../world.js';

const FROM_START = [50, 110]; // metres from where you start
const HEIGHTS = [2, 9];
const REACH = 2.6;
const DIG_SECONDS = 1.6;
const BURIED = 0.9; // metres under the sand
const COINS = 14;

export function findTreasureSpot(start) {
  for (let tries = 0; tries < 500; tries++) {
    const { x, z } = pointAt(rand(0, Math.PI * 2), Math.sqrt(Math.random()) * ISLAND.radius);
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

function createChest() {
  const chest = new THREE.Group();
  const wood = matte('#7a4a24'), gold = matte('#ffcc22', { emissive: '#7a5200', metalness: 0.5, roughness: 0.3 });
  const add = (parent, geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  add(chest, new THREE.BoxGeometry(1.2, 0.6, 0.8), wood, 0, 0.3, 0);
  for (const x of [-0.45, 0.45]) add(chest, new THREE.BoxGeometry(0.1, 0.64, 0.84), gold, x, 0.3, 0);
  const coin = new THREE.SphereGeometry(0.1, 8, 6);
  for (let i = 0; i < 40; i++) add(chest, coin, gold, rand(-0.45, 0.45), rand(0.58, 0.68), rand(-0.28, 0.28));
  const lid = new THREE.Group(); // hinged at the back
  lid.position.set(0, 0.6, -0.4);
  add(lid, new THREE.BoxGeometry(1.2, 0.15, 0.8), wood, 0, 0.07, 0.4);
  chest.add(lid);
  return { chest, lid };
}

export function createTreasureChest({ scene, player, hud, sound, needs, tummy, spot }) {
  const ground = heightAt(spot.x, spot.z);
  const mark = createMark();
  mark.position.set(spot.x, ground, spot.z);
  const { chest, lid } = createChest();
  chest.position.set(spot.x, ground - BURIED, spot.z);
  chest.visible = false;
  scene.add(mark, chest);
  const coins = createParticles(scene, (coin, dt) => {
    coin.object.position.addScaledVector(coin.velocity, dt);
    coin.velocity.y -= 9 * dt;
  });
  let digging = null; // seconds of digging so far
  let done = false;

  function treasureFound() {
    done = true;
    sound.play('fanfare');
    tummy.addCoconut(true);
    tummy.addCoconut(true);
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
    source: {
      prompt: () => (!done && digging === null && Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) < REACH ? 'graven! ⛏️ Hier is iets verstopt' : null),
      act() {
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
