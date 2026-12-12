// Getting food: a slingshot for the chickens, your hands for the fish and
// for shaking coconuts out of the palms.
// Nothing gory: a chicken goes "POEF!" in a cloud of feathers and turns into
// a drumstick. Friends can never be hit.
import * as THREE from 'three';
import { createCoconuts } from './coconuts.js';
import { createFeathers } from './hunting/feathers.js';
import { createHands } from './hunting/hands.js';
import { createPebbles } from './hunting/pebbles.js';
import { createTummy } from './hunting/tummy.js';

const COOLDOWN = 0.5; // seconds between two clicks
const FISH_REACH = 3.5;
const HIT_DISTANCE = 0.7;
const CHICKEN_MIDDLE = new THREE.Vector3(0, 0.4, 0);

export function createHunting(scene, camera, player, animals, hud, trees) {
  const hands = createHands(camera);
  const feathers = createFeathers(scene);
  const pebbles = createPebbles(scene, hitChicken);
  const tummy = createTummy(hud);
  const coconuts = createCoconuts(scene, trees, player.pos, pickCoconut);
  let cooldown = 0;
  let armed = true; // slingshot in hand, or put away

  const lookDirection = () => camera.getWorldDirection(new THREE.Vector3());

  // a fish close by, in the direction you are looking
  function fishInReach() {
    const look = lookDirection();
    return animals.find('fish', ({ body }) => {
      const to = body.position.clone().sub(camera.position);
      const distance = to.length();
      return distance < FISH_REACH && to.dot(look) / distance > 0.6;
    });
  }

  function catchFish(fish) {
    animals.take(fish);
    tummy.addFish();
    hud.tell('🐟 Spetter! Je hebt een vis gevangen!');
  }

  function pickCoconut(golden) {
    tummy.addCoconut(golden);
    hud.tell(golden ? '✨ Een GOUDEN kokosnoot! Die is drie keer zo lekker!' : '🥥 Je hebt een kokosnoot!');
  }

  // shaking a palm counts as the action when you look at its top; true if it did
  function shakePalm() {
    const result = coconuts.shake(camera.position, lookDirection());
    if (result === 'dropped') hud.tell('Boing! 🥥 Er valt een kokosnoot! Pak hem op!');
    else if (result === 'empty') hud.tell('Deze palm heeft geen kokosnoten meer. Straks groeit er een nieuwe!', 3);
    return result !== null;
  }

  // did a pebble that flew along this line hit a chicken?
  function hitChicken(path) {
    const middleOf = (chicken) => chicken.body.position.clone().add(CHICKEN_MIDDLE);
    const chicken = animals.find('chicken', (candidate) => {
      const middle = middleOf(candidate);
      return path.closestPointToPoint(middle, true, new THREE.Vector3()).distanceTo(middle) < HIT_DISTANCE;
    });
    if (!chicken) return false;
    feathers.poof(middleOf(chicken));
    animals.take(chicken);
    tummy.addChickenLeg();
    hud.tell('POEF! 🍗 Een lekker kippenboutje!');
    return true;
  }

  return {
    // one button for everything: catch a fish, shake a palm, shoot, or just grab
    useHands() {
      if (cooldown > 0) return;
      cooldown = COOLDOWN;
      hands.grab();
      const fish = fishInReach();
      if (fish) catchFish(fish);
      else if (player.swimming) hud.tell('Zwem dichter naar een vis toe!', 1.5);
      else if (shakePalm()) return;
      else if (armed) pebbles.shoot(camera.position, lookDirection());
    },
    toggleSling() {
      armed = !armed;
      hud.tell(armed ? 'Katapult gepakt!' : 'Katapult weggestopt. Kijk, je handen! 👐', 1.8);
    },
    eat: tummy.eat,
    update(dt) {
      cooldown -= dt;
      tummy.update(dt);
      coconuts.update(dt);
      hands.update(dt, { armed, swimming: player.swimming, speed: player.speed });
      pebbles.update(dt);
      feathers.update(dt);
    },
  };
}
