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
const FISH_REACH = 3.5;
const HIT_DISTANCE = 0.7;
const CHICKEN_MIDDLE = new THREE.Vector3(0, 0.4, 0);
const SLING_AIM_RANGE = 22; // metres: a chicken further away is too hard to hit

// What a click does right now, shown at the crosshair.
const AIMS = {
  fish: { icon: '🐟', text: 'vangen!' },
  palm: { icon: '🌴', text: 'klimmen' },
  shake: { icon: '🥥', text: 'schudden!' },
  chicken: { icon: '🐔', text: 'raak!' },
};

// onStarving() is called when the tummy is completely empty
export function createHunting(scene, camera, player, animals, hud, sound, trees, onStarving) {
  const hands = createHands(camera);
  const feathers = createFeathers(scene);
  const pebbles = createPebbles(scene, hitChicken);
  const tummy = createTummy(hud, sound, () => { if (!climbing.active) onStarving(); });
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
      return distance < FISH_REACH && to.dot(look) / distance > 0.6;
    });
  }

  // a chicken right under the crosshair, close enough for the slingshot
  function chickenInSight() {
    const ray = new THREE.Ray(camera.position, lookDirection());
    return animals.find('chicken', ({ body }) => {
      const middle = body.position.clone().add(CHICKEN_MIDDLE);
      return middle.distanceTo(camera.position) < SLING_AIM_RANGE && ray.distanceToPoint(middle) < HIT_DISTANCE;
    });
  }

  function currentAim() {
    if (climbing.active) return climbing.atTop ? AIMS.shake : null;
    if (fishInReach()) return AIMS.fish;
    if (player.swimming) return null;
    if (climbing.canStart(lookDirection())) return AIMS.palm;
    if (armed && chickenInSight()) return AIMS.chicken;
    return null;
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
      if (cooldown > 0) return;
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
    // after fainting from hunger: a little bit full again, and a present
    wakeUp() {
      tummy.wakeUp();
      hud.tell('Je wordt wakker op het strand... Wie heeft hier een kokosnoot voor je neergelegd? 🥥', 5);
    },
    update(dt) {
      hud.showAim(currentAim());
      cooldown -= dt;
      tummy.update(dt);
      coconuts.update(dt);
      climbing.update(dt);
      hands.update(dt, { armed, swimming: player.swimming, speed: player.speed });
      pebbles.update(dt);
      feathers.update(dt);
    },
  };
}
