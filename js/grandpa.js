// Opa, who washed ashore with you. He walks along with you and chats now and then.
import * as THREE from 'three';
import { rand } from './noise.js';
import { heightAt } from './world.js';
import { withName } from './name.js';
import { readingSeconds } from './reading-time.js';
import { textSprite } from './animals/text-sprite.js';
import { distanceTo, lookAt, step } from './animals/behaviours.js';
import { grandpa as createModel } from './grandpa/model.js';
import { createNightcap } from './grandpa/nightcap.js';

const WALK_SPEED = 3.4;
const HURRY_SPEED = 7;
const HURRY_DISTANCE = 8;
const STAY_CLOSE = 3.2; // metres he likes to stay from you
const LOST_DISTANCE = 40; // further away than this, he hops over to you
const MIN_GROUND = 0.25; // opa keeps his feet dry
const BUBBLE_HEIGHT = 2.35;
const CHAT_PAUSE = [14, 28];
const SWING = 0.6;

const FIRST_WORDS = 'Gelukkig, {naam}! We leven nog!';
const CHAT = [
  'Wat een schipbreuk, hè? Een hele plons!',
  'Na de regen komt vaak een regenboog. Dat brengt geluk!',
  'Ik zocht mijn pantoffels, maar de zee heeft ze gestolen.',
  'Eilandkoorts? Nee hoor, ik heb alleen honger.',
  'Zullen we kokosnoten zoeken, {naam}?',
  'Ik ben je opa, geen piraat. Aaaarrr!',
  'Heb jij mijn hoed gezien? ...oh, die zit op mijn hoofd.',
  'Pas op voor de krabben, ze knijpen in sokken!',
  'Samen redden wij ons wel, {naam}!',
  'Zie je dat wrak? Dat was ons mooie schip.',
];

// `spot` is where opa wakes up: {x, z}
export function createGrandpa(scene, spot, sound) {
  const { body, legs, arms } = createModel();
  const opa = { x: spot.x, z: spot.z, heading: 0, time: 0 };
  const nightcap = createNightcap();
  body.add(nightcap);
  scene.add(body);
  let bubble = null;
  let bubbleTime = 0;
  let nextChat = rand(...CHAT_PAUSE);
  let greeted = false;

  function say(text) {
    if (bubble) scene.remove(bubble);
    bubble = textSprite(withName(text), 0.34);
    sound.speak('opa', withName(text));
    bubbleTime = readingSeconds(text);
    scene.add(bubble);
  }

  // stay a few steps from you, and never wander into the sea
  function follow(dt, p) {
    const distance = distanceTo(opa, p);
    if (distance > LOST_DISTANCE && heightAt(p.x, p.z) > MIN_GROUND) { opa.x = p.x + 2; opa.z = p.z + 2; }
    if (distance < STAY_CLOSE) { lookAt(opa, p); return false; }
    return step(opa, p, distance > HURRY_DISTANCE ? HURRY_SPEED : WALK_SPEED, dt, MIN_GROUND);
  }

  function chat(dt, p, mayChat) {
    if (bubble) {
      bubbleTime -= dt;
      if (bubbleTime <= 0) { scene.remove(bubble); bubble = null; }
    }
    if (!mayChat) return;
    nextChat -= dt;
    if (nextChat > 0) return;
    nextChat = rand(...CHAT_PAUSE);
    if (!bubble && distanceTo(opa, p) < LOST_DISTANCE / 2) say(CHAT[Math.floor(rand(0, CHAT.length))]);
  }

  function swing(moving, dt) {
    if (moving) opa.time += dt * 8;
    const stride = moving ? Math.sin(opa.time) * SWING : 0;
    legs[0].rotation.z = stride;
    legs[1].rotation.z = -stride;
    arms[0].rotation.z = -stride;
    arms[1].rotation.z = stride;
  }

  return {
    position: opa,
    get chatting() { return bubble !== null; },
    save: () => ({ x: opa.x, z: opa.z, greeted }),
    load(data) {
      Object.assign(opa, { x: data.x, z: data.z });
      greeted = data.greeted;
    },
    // the first time you start playing, opa is glad you both made it
    greet() {
      if (!greeted) say(FIRST_WORDS);
      greeted = true;
    },
    // at night he puts his nightcap on, right over his hat
    set sleepy(yes) { nightcap.visible = yes; },
    // `mayChat`: nobody else is talking, and there is no job to do
    update(dt, playerPos, mayChat) {
      const moving = follow(dt, playerPos);
      swing(moving, dt);
      chat(dt, playerPos, mayChat);
      body.position.set(opa.x, heightAt(opa.x, opa.z), opa.z);
      body.rotation.y = opa.heading;
      bubble?.position.set(opa.x, body.position.y + BUBBLE_HEIGHT, opa.z);
    },
  };
}
