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
import { heightAt } from './world.js';

const COOLDOWN = 0.5; // seconds between two clicks
const FISH_REACH = 7; // generous: easy for small hands
const AIM_CONE = 0.7; // cosine: a chicken this close to where you look gets aimed at
const AIM_RANGE = 30;
const HIT_DISTANCE = 1.8; // a pebble that flies near a chicken hits it
const CHICKEN_MIDDLE = new THREE.Vector3(0, 0.4, 0);

// onStarving() is called while the tummy is completely empty, onTreeTop() when you climbed to the very top of a tree
export function createHunting(scene, camera, player, animals, hud, sound, trees, needs, onStarving, onTreeTop) {
  const hands = createHands(camera);
  const feathers = createFeathers(scene);
  const pebbles = createPebbles(scene, hitChicken);
  const tummy = createTummy(hud, sound, needs, onStarving);
  const coconuts = createCoconuts(scene, trees, player.pos, pickCoconut);
  const climbing = createClimbing(player, trees, hud, coconuts.shake, onTreeTop);
  let cooldown = 0;
  let armed = true; // slingshot in hand, or put away

  const lookDirection = () => camera.getWorldDirection(new THREE.Vector3());

  // the closest fish in reach, whichever way you look: you never have to aim
  function fishInReach() {
    let best = null, bestDistance = FISH_REACH;
    for (const animal of animals.list) {
      if (animal.type !== 'fish' || animal.gone > 0) continue;
      const distance = animal.body.position.distanceTo(camera.position);
      if (distance < bestDistance) { best = animal; bestDistance = distance; }
    }
    return best;
  }

  // the chicken closest to where you look, if there is one in front of you: the slingshot aims by itself
  function aimedDirection() {
    const look = lookDirection();
    let best = null, bestScore = AIM_CONE;
    for (const chicken of animals.list) {
      if (chicken.type !== 'chicken' || chicken.gone > 0) continue;
      const to = chicken.body.position.clone().add(CHICKEN_MIDDLE).sub(camera.position);
      const distance = to.length();
      if (distance > AIM_RANGE) continue;
      const score = to.dot(look) / distance;
      if (score > bestScore) { best = to.divideScalar(distance); bestScore = score; }
    }
    return best ?? look;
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
      else if (armed && !climbing.active) pebbles.shoot(camera.position, aimedDirection());
    },
    toggleSling() {
      armed = !armed;
      hud.tell(armed ? 'Katapult gepakt!' : 'Katapult weggestopt. Kijk, je handen! 👐', 1.8);
    },
    eat: tummy.eat,
    // the play button (G): climb a palm you look at, and shake it at the top
    climbSource: {
      prompt() {
        if (climbing.active) return climbing.atTop ? 'de palm schudden 🥥' : null;
        const tree = player.swimming || player.flying || !player.onGround || player.pos.y > heightAt(player.pos.x, player.pos.z) + 1 ? null : climbing.ahead(lookDirection());
        if (!tree) return null;
        return tree.crown ? 'in de palm klimmen 🌴' : 'in de boom klimmen 🌳';
      },
      act() { if (climbing.active) climbing.action(); else climbing.tryStart(lookDirection()); },
    },
    // E in the top of a palm
    treeTopSource: { prompt: () => (climbing.atTop ? 'boven op de boom gaan staan 🌴' : null), act: climbing.standOnTop },
    // your clothes, as far as you see them
    wear: hands.wear,
    forgetPalm: coconuts.forget,
    tummy,
    update(dt) {
      cooldown -= dt;
      tummy.update(dt);
      coconuts.update(dt);
      climbing.update(dt);
      hands.update(dt, { armed, swimming: player.swimming, speed: player.speed, flying: player.flying, friends: animals.friendCount });
      pebbles.update(dt);
      feathers.update(dt);
    },
  };
}
