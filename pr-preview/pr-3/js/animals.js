// Animals in the air, on land and in the water.
// Everyone with a name can become your friend, except fish and chickens:
// those are food animals, so they run (or swim) away from you.
//
// In animals/: models.js = what they look like, behaviours.js = how they move,
// zoo.js = who lives where.
import * as THREE from 'three';
import { rand } from './noise.js';
import { behaviours } from './animals/behaviours.js';
import { createHearts } from './animals/hearts.js';
import { createLabels } from './animals/labels.js';
import { populate } from './animals/zoo.js';

const GONE_SECONDS = 25; // after catching one, until a new one shows up
const REACH = 4; // metres from which you can befriend an animal

export function createAnimals(scene, player, hud, trees) {
  const group = new THREE.Group();
  scene.add(group);
  const labels = createLabels(group);
  const hearts = createHearts(group);
  const list = [];
  let friendCount = 0;
  let nearest = null; // closest animal that can become a friend right now

  function add(type, model, home, { size = 1, ...options } = {}) {
    const animal = {
      type, ...model, home, x: home.x, z: home.z, heading: rand(0, 7), time: rand(0, 100),
      target: null, wait: 0, gone: 0, friend: false, reach: REACH, ...options,
    };
    animal.body.scale.setScalar(size);
    group.add(animal.body);
    list.push(animal);
  }
  populate(add, player, trees);

  const befriendable = list.filter((animal) => animal.name);
  hud.showFriends(friendCount, befriendable.length);

  function befriendNearest() {
    if (!nearest) return;
    const animal = nearest;
    nearest = null;
    animal.friend = true;
    animal.slot = friendCount * 1.7;
    friendCount++;
    hud.showFriends(friendCount, befriendable.length);
    labels.say(animal, animal.hello, 4);
    hearts.burst(animal.body.position);
    labels.addNameTag(animal);
    if (friendCount === befriendable.length) hud.celebrate('🎉 Alle dieren zijn nu je vriendjes! Dierenfeest! 🎉');
  }

  function findNearest(pos) {
    let closest = 1; // as a share of the animal's reach: the dolphin can be befriended from the beach
    let found = null;
    for (const animal of befriendable) {
      const closeness = Math.hypot(pos.x - animal.x, pos.z - animal.z) / animal.reach;
      if (!animal.friend && closeness < closest) { closest = closeness; found = animal; }
    }
    return found;
  }

  function comeBack(animal) {
    animal.x = animal.home.x;
    animal.z = animal.home.z;
    animal.target = null;
    animal.body.visible = true;
  }

  return {
    list,
    befriendNearest,
    get nearest() { return nearest; },
    // first animal of this type that is around and passes the test
    find(type, test) {
      return list.find((animal) => animal.type === type && animal.gone <= 0 && test(animal));
    },
    // caught for dinner: gone for a while, then a new one shows up
    take(animal) {
      animal.gone = GONE_SECONDS;
      animal.body.visible = false;
      labels.hush(animal);
    },
    update(dt, playerPos) {
      for (const animal of list) {
        if (animal.gone > 0) {
          animal.gone -= dt;
          if (animal.gone > 0) continue;
          comeBack(animal);
        }
        behaviours[animal.type](animal, dt, playerPos, labels.say);
        labels.follow(animal, dt);
      }
      hearts.update(dt);
      nearest = findNearest(playerPos);
      labels.showHint(nearest, hud.befriendHint, nearest && Math.hypot(playerPos.x - nearest.x, playerPos.z - nearest.z));
    },
  };
}
