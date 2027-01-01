// Animals in the air, on land and in the water.
// Everyone can become your friend, except fish and chickens: those are food
// animals, so they run (or swim) away from you. The special ones (see zoo.js) come
// along with you; the ordinary ones (`common`) stay where they live.
//
// In animals/: models.js = what they look like, behaviours.js = how they move,
// zoo.js = who lives where.
import * as THREE from 'three';
import { rand } from './noise.js';
import { behaviours } from './animals/behaviours.js';
import { createHearts } from './animals/hearts.js';
import { createLabels } from './animals/labels.js';
import { pickName } from './animals/names.js';
import { populate } from './animals/zoo.js';

const GONE_SECONDS = 25; // after catching one, until a new one shows up
const REACH = 6; // metres from which you can befriend an animal
const COMMON_REACH = 4; // there are many ordinary animals: for those you have to come closer
const EARSHOT = 25; // metres
const BEFRIEND_JOY = 18;
const NEAR_FRIEND = 2.6; // metres from which you can pet a friend
const ACTIVE_RANGE = 120; // animals further away than this sleep: they are not drawn or moved (a big one has its own `range`)
const SHADOW_RANGE = 35; // further away you do not see their shadow
const EMOJI = {
  monkey: '🐵', pig: '🐷', crab: '🦀', turtle: '🐢', parrot: '🦜', gull: '🕊️', butterfly: '🦋', dolphin: '🐬',
  frog: '🐸', flamingo: '🦩', snail: '🐌', firefly: '✨', unicorn: '🦄',
  cow: '🐮', sheep: '🐑', seal: '🦭', bat: '🦇',
};

function partsWithShadow(body) {
  const parts = [];
  body.traverse((part) => { if (part.castShadow) parts.push(part); });
  return parts;
}

export function createAnimals(scene, player, hud, sound, needs, trees) {
  const group = new THREE.Group();
  scene.add(group);
  const labels = createLabels(group);
  const hearts = createHearts(group);
  const list = [];
  let friendCount = 0;
  let nearby = []; // animals close enough to become a friend right now, the closest first
  let nextCall = 4; // seconds until some animal nearby makes a noise

  function add(type, model, home, { size = 1, ...options } = {}) {
    const animal = {
      type, ...model, home, x: home.x, z: home.z, heading: rand(0, 7), time: rand(0, 100),
      target: null, wait: 0, gone: 0, friend: false, follows: false, asleep: false, reach: REACH, ...options,
    };
    if (animal.species && !animal.name) Object.assign(animal, pickName(animal.species), { common: true }, type === 'walker' && { reach: COMMON_REACH });
    animal.body.scale.setScalar(size);
    group.add(animal.body);
    list.push(animal);
  }
  populate(add, player, trees);

  const befriendable = list.filter((animal) => animal.name);
  const regular = befriendable.filter((animal) => !animal.secret && !animal.common); // the special ones; secret animals are a surprise, so nobody tells you about those
  let secretsFound = 0;

  function join(animal) {
    animal.friend = true;
    animal.follows = !animal.common;
    animal.slot = (friendCount + secretsFound) * 1.7;
    if (animal.secret) secretsFound++; else friendCount++;
    labels.addNameTag(animal);
  }

  function befriend(animal) {
    nearby = nearby.filter((other) => other !== animal);
    join(animal);
    if (animal.secret) hud.celebrate(`⭐ Wauw! Je hebt een GEHEIM dier gevonden: ${animal.name}! ⭐`);
    labels.say(animal, animal.hello, 4);
    sound.play('friend');
    sound.say(animal.voice ?? animal.species);
    hearts.burst(animal.body.position);
    needs.delight(BEFRIEND_JOY);
    if (!animal.secret && !animal.common && regular.every((one) => one.friend)) hud.celebrate('🎉 Alle dieren zijn nu je vriendjes! Dierenfeest! 🎉');
  }

  function findNearby(pos) {
    // as a share of the animal's reach: the dolphin can be befriended from the beach
    const closeness = (animal) => Math.hypot(pos.x - animal.x, pos.z - animal.z) / animal.reach;
    return befriendable
      .filter((animal) => !animal.friend && animal.present && closeness(animal) < 1)
      .sort((a, b) => closeness(a) - closeness(b));
  }

  // now and then one of the animals around you calls out
  function chatter(dt, pos) {
    nextCall -= dt;
    if (nextCall > 0) return;
    nextCall = rand(3, 8);
    const distanceTo = (animal) => Math.hypot(pos.x - animal.x, pos.z - animal.z);
    const near = list.filter((animal) => animal.voice && animal.present && animal.gone <= 0 && distanceTo(animal) < EARSHOT);
    const animal = near[Math.floor(rand(0, near.length))];
    if (animal) sound.say(animal.voice, 1 - distanceTo(animal) / EARSHOT);
  }

  const metresTo = (animal, pos) => Math.hypot(animal.x - pos.x, animal.z - pos.z);
  const isFarAway = (animal, pos) => !animal.follows && metresTo(animal, pos) > (animal.range ?? ACTIVE_RANGE);

  function giveShadow(animal, wanted) {
    if (animal.shadow === wanted) return;
    animal.shadow = wanted;
    animal.shadowParts ??= partsWithShadow(animal.body);
    for (const part of animal.shadowParts) part.castShadow = wanted;
  }

  function comeBack(animal) {
    animal.x = animal.home.x;
    animal.z = animal.home.z;
    animal.target = null;
    animal.body.visible = true;
  }

  return {
    list,
    befriend,
    // your friends in the order you made them, and where they are
    save: () => befriendable.filter((animal) => animal.friend)
      .sort((a, b) => a.slot - b.slot)
      .map(({ name, x, z, common, species }) => ({ name, x, z, ...(common && { species }) })),
    load(friends) {
      for (const { name, x, z, species } of friends) {
        // ordinary animals live somewhere else every time: one of them takes the place of your friend
        const animal = befriendable.find((candidate) => !candidate.friend && (species ? candidate.common && candidate.species === species && !candidate.palm : candidate.name === name));
        if (!animal) continue;
        Object.assign(animal, { x, z }, species && { name, home: { x, z } });
        join(animal);
      }
    },
    get nearby() { return nearby; },
    get friendCount() { return friendCount + secretsFound; },
    get secretsFound() { return secretsFound; },
    // the friends album: all special animals, and the secret and ordinary ones that are your friend
    get album() {
      return befriendable
        .filter((animal) => animal.friend || (!animal.secret && !animal.common))
        .map(({ name, voice, species, friend }) => ({ name, emoji: EMOJI[voice ?? species] ?? '🐾', friend }));
    },
    say: labels.say,
    // a happy burst of hearts around a friend
    cheer(animal) { hearts.burst(animal.body.position); },
    // the friend standing closest to `pos`, if one is within petting distance
    friendNear(pos) {
      return list.find((animal) => animal.friend && animal.gone <= 0 && Math.hypot(pos.x - animal.x, pos.z - animal.z) < NEAR_FRIEND);
    },
    // first animal of this type that is around and passes the test
    find(type, test) {
      return list.find((animal) => animal.type === type && animal.gone <= 0 && test(animal));
    },
    // its palm was chopped down: the monkey that lived there walks around from now on
    loseHome(palm) {
      for (const animal of list) if (animal.palm === palm) Object.assign(animal, { type: 'walker', home: { x: animal.x, z: animal.z } });
    },
    // caught for dinner: gone for a while, then a new one shows up
    take(animal) {
      animal.gone = GONE_SECONDS;
      animal.body.visible = false;
      labels.hush(animal);
    },
    update(dt, playerPos) {
      for (const animal of list) {
        // secret animals only show up at the right moment (at night, after the rain...)
        animal.present = !animal.appears || animal.appears();
        animal.body.visible = animal.present && animal.gone <= 0;
        if (!animal.present || animal.ridden) continue;
        if (isFarAway(animal, playerPos) !== animal.asleep) {
          animal.asleep = !animal.asleep;
          if (animal.asleep) group.remove(animal.body); else group.add(animal.body);
        }
        if (animal.asleep) continue;
        if (animal.gone > 0) {
          animal.gone -= dt;
          if (animal.gone > 0) continue;
          comeBack(animal);
        }
        giveShadow(animal, metresTo(animal, playerPos) < SHADOW_RANGE);
        behaviours[animal.type](animal, dt, playerPos, labels.say);
        labels.follow(animal, dt);
      }
      chatter(dt, playerPos);
      hearts.update(dt);
      nearby = findNearby(playerPos);
    },
  };
}
