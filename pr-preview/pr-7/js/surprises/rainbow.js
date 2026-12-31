// After the rain a rainbow stands over the island. At one end lies a present,
// and a unicorn (a secret animal) comes to say hello.
import * as THREE from 'three';
import { clamp, rand } from '../noise.js';
import { heightAt, ISLAND, pointAt } from '../world.js';

const COLORS = ['#ff3b3b', '#ff9a2e', '#ffe23e', '#4cd964', '#3ec6ff', '#4a6bff', '#a64aff'];
const MID_RADIUS = 100;
const BAND = 2.4;
const STAY_SECONDS = 150;
const INVITE_SECONDS = 90; // so long the present is the thing to do
const FADE_SECONDS = 5;
const OPACITY = 0.8;
const GIFT_DISTANCE = [45, 110]; // metres from you
const GIFT_HEIGHT = [1.6, 12];
const GIFT_REACH = 2.6;
const BEAM_HEIGHT = 40;

function createArc() {
  const arc = new THREE.Group();
  COLORS.forEach((color, i) => {
    const inner = MID_RADIUS - (COLORS.length / 2) * BAND + i * BAND;
    arc.add(new THREE.Mesh(
      new THREE.RingGeometry(inner, inner + BAND, 72, 1, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false, toneMapped: false, depthWrite: false }),
    ));
  });
  return arc;
}

function createGift() {
  const gift = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), new THREE.MeshStandardMaterial({ color: '#ff5fa0', roughness: 0.5 }));
  paper.position.y = 0.3;
  const ribbon = new THREE.MeshStandardMaterial({ color: '#ffd23e', roughness: 0.4 });
  const across = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.16), ribbon);
  const along = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.86), ribbon);
  across.position.y = along.position.y = 0.3;
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 6, 12), ribbon);
  bow.position.y = 0.72;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.9, BEAM_HEIGHT, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffd9f0', transparent: true, opacity: 0.22, side: THREE.DoubleSide, fog: false, toneMapped: false, depthWrite: false }),
  );
  beam.position.y = BEAM_HEIGHT / 2;
  gift.add(paper, across, along, bow, beam);
  for (const mesh of [paper, across, along, bow]) mesh.castShadow = true;
  return gift;
}

// rewards: each one is a surprise
const REWARDS = [
  { text: '🥥✨ Drie GOUDEN kokosnoten!', give: ({ tummy }) => { tummy.addCoconut(true); } },
  { text: '🪵 Een grote bundel takken!', give: ({ inventory }) => inventory.addSticks(8) },
  { text: '🎉 Confetti en muziek! Dansen maar!', give: ({ needs }) => needs.delight(45) },
];

export function createRainbow({ scene, player, cycle, animals, hud, sound, needs, tummy, inventory }) {
  const arc = createArc();
  const gift = createGift();
  arc.visible = gift.visible = false;
  scene.add(arc, gift);
  const unicorn = animals.list.find((animal) => animal.secret === 'unicorn');
  let age = Infinity; // seconds since the rainbow came out
  let opened = true;
  const giftSpot = new THREE.Vector3();

  const active = () => age < STAY_SECONDS && !opened;
  unicorn.appears = () => age < STAY_SECONDS || unicorn.friend;

  function findGiftSpot() {
    for (let tries = 0; tries < 300; tries++) {
      const { x, z } = pointAt(rand(0, Math.PI * 2), Math.sqrt(Math.random()) * ISLAND.radius);
      const y = heightAt(x, z);
      const distance = Math.hypot(x - player.pos.x, z - player.pos.z);
      if (y >= GIFT_HEIGHT[0] && y <= GIFT_HEIGHT[1] && distance > GIFT_DISTANCE[0] && distance < GIFT_DISTANCE[1]) return new THREE.Vector3(x, y, z);
    }
    return null;
  }

  function appear() {
    const spot = findGiftSpot();
    if (!spot) return false;
    giftSpot.copy(spot);
    // the arc stands upright, facing you, with one foot on the gift
    const toYou = new THREE.Vector3(player.pos.x - spot.x, 0, player.pos.z - spot.z).normalize();
    arc.rotation.y = Math.atan2(toYou.x, toYou.z);
    const along = new THREE.Vector3(Math.cos(arc.rotation.y), 0, -Math.sin(arc.rotation.y));
    arc.position.copy(spot).addScaledVector(along, -MID_RADIUS);
    gift.position.copy(spot);
    arc.visible = gift.visible = true;
    age = 0;
    opened = false;
    unicorn.home = { x: spot.x + 3, z: spot.z + 3 };
    unicorn.x = spot.x + 3; unicorn.z = spot.z + 3;
    hud.celebrate('🌈 Kijk! Een regenboog! Aan het eind ligt een cadeautje! 🎁');
    return true;
  }

  function open() {
    opened = true;
    gift.visible = false;
    const reward = REWARDS[Math.floor(Math.random() * REWARDS.length)];
    reward.give({ tummy, inventory, needs });
    needs.delight(15);
    sound.play('magic');
    hud.tell(`🎁 Je cadeautje! ${reward.text}`, 4);
  }

  return {
    get spot() { return giftSpot; },
    // is the present still waiting for you?
    get inviting() { return active() && age < INVITE_SECONDS; },
    // called when the rain stops; returns true if a rainbow comes out
    start() { return cycle.daylight > 0.3 && age >= STAY_SECONDS && appear(); },
    source: {
      prompt: () => (active() && gift.visible && Math.hypot(giftSpot.x - player.pos.x, giftSpot.z - player.pos.z) < GIFT_REACH ? 'het cadeautje openen 🎁' : null),
      act: open,
    },
    update(dt) {
      if (age >= STAY_SECONDS + FADE_SECONDS) { arc.visible = gift.visible = false; return; }
      age += dt;
      const fade = clamp(Math.min(age, STAY_SECONDS + FADE_SECONDS - age) / FADE_SECONDS, 0, 1);
      arc.children.forEach((band) => { band.material.opacity = OPACITY * fade; });
      gift.rotation.y += dt;
      gift.position.y = giftSpot.y + 0.1 + Math.sin(age * 2) * 0.08;
    },
  };
}
