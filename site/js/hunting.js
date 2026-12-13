// Getting food: a slingshot for the chickens, your hands for the fish and
// for climbing palms to shake the coconuts down.
// Nothing gory: a chicken goes "POEF!" in a cloud of feathers and turns into
// a drumstick. Friends can never be hit.
import * as THREE from 'three';
import { createClimbing } from './climbing.js';
import { createCoconuts } from './coconuts.js';
import { createFeathers } from './hunting/feathers.js';
import { createHands } from './hunting/hands.js';
import { createPebbles } from './hunting/pebbles.js';
import { createTummy } from './hunting/tummy.js';

const COOLDOWN = 0.5; // seconds between two clicks
const FISH_REACH = 7; // generous: easy for small hands
const HIT_DISTANCE = 1.8; // a pebble that flies near a chicken hits it
const CHICKEN_MIDDLE = new THREE.Vector3(0, 0.4, 0);

export function createHunting(scene, camera, player, animals, hud, sound, trees, needs) {
  const hands = createHands(camera);
  const feathers = createFeathers(scene);
  const pebbles = createPebbles(scene, hitChicken);
  const tummy = createTummy(hud, sound, needs);
  const coconuts = createCoconuts(scene, trees, player.pos, pickCoconut);
  const climbing = createClimbing(player, trees, hud, coconuts.shake);
  let cooldown = 0;
  let armed = true; // slingshot in hand, or put away

  const lookDirection = () => camera.getWorldDirection(new THREE.Vector3());

  // a fish close by, in the direction you are looking
  function fishInReach() {
    const look = lookDirection();
    return animals.find('fish', ({ body }) => {
      const to = body.position.clone().sub(camera.position);
      const distance = to.length();
      return distance < FISH_REACH && to.dot(look) / distance > 0.3;
    });
  }

  function catchFish(fish) {
    animals.take(fish);
    tummy.addFish();
    sound.play('caught');
    hud.tell('🐟 Spetter! Je hebt een vis gevangen!');
  }

  function pickCoconut(golden) {
    tummy.addCoconut(golden);
    sound.play('caught');
    hud.tell(golden ? '✨ Een GOUDEN kokosnoot! Die is drie keer zo lekker!' : '🥥 Je hebt een kokosnoot!');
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
    sound.play('poof');
    hud.tell('POEF! 🍗 Een lekker kippenboutje!');
    return true;
  }

  return {
    // one button for everything: catch a fish, climb and shake a palm, shoot, or just grab
    useHands() {
      if (cooldown > 0 || player.flying) return;
      cooldown = COOLDOWN;
      hands.grab();
      const fish = fishInReach();
      sound.play(!fish && armed && !player.swimming ? 'sling' : 'grab');
      if (fish) catchFish(fish);
      else if (player.swimming) hud.tell('Zwem dichter naar een vis toe!', 1.5);
      else if (climbing.active) climbing.action();
      else if (!climbing.tryStart(lookDirection()) && armed) pebbles.shoot(camera.position, lookDirection());
    },
    toggleSling() {
      armed = !armed;
      hud.tell(armed ? 'Katapult gepakt!' : 'Katapult weggestopt. Kijk, je handen! 👐', 1.8);
    },
    eat: tummy.eat,
    tummy,
    update(dt) {
      cooldown -= dt;
      tummy.update(dt);
      coconuts.update(dt);
      climbing.update(dt);
      hands.update(dt, { armed, swimming: player.swimming, speed: player.speed, flying: player.flying });
      pebbles.update(dt);
      feathers.update(dt);
    },
  };
}
