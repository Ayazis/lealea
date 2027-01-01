// The people of the city: they stroll over the pavements, children play on the
// school yard, and everyone says hello when you come close.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { withName } from '../name.js';
import { rand } from '../noise.js';
import { SCHOOL_YARD, STREETS_X, STREETS_Z } from './layout.js';
import { createPainter } from './painter.js';

const GROWN_UPS = 28, CHILDREN = 10;
const HIP = 0.85;
const TALK_DISTANCE = 3.5;
const SEEN_FROM = 130; // metres
const PAVEMENT = 6.5; // metres from the middle of a street

const SKINS = ['#f2c9a0', '#e0a878', '#b57a50', '#7a4a30'];
const SHIRTS = ['#e0503c', '#2b6fd6', '#3faf5a', '#f2c230', '#9a4fc4', '#ff7faa', '#30c4c0', '#f4f4f4'];
const TROUSERS = ['#2b3a55', '#5a4a3a', '#3c4046', '#6a7f9a'];
const HAIR = ['#2a1c12', '#6b4222', '#d9a84a', '#a8432a'];
const GREY_HAIR = '#c8c8c8'; // only for grown-ups

const HELLOS = [
  'Hoi {naam}! Welkom in de stad!', 'Wat een mooie dag, hè?', 'Ik ga een ijsje halen bij Smul! 🍦', 'Heb je de trein al gezien? 🚆',
  'Met de bus kun je een rondje rijden! 🚌', 'Ben jij van dat eiland? Wat stoer!', 'De bakker heeft verse broodjes! 🥐', 'Buiten de stad wonen koeien! 🐮', 'Heb je al een burger gegeten bij Mc Smikkel? 🍔',
];
const CHILD_HELLOS = ['Kom je meespelen? 🤸', 'Tikkie! Jij bent hem!', 'Ik kan al hinkelen!', 'Juf zegt dat er een aap op het dak zat!', 'Hoi {naam}! Ik ben ook acht!'];

const pick = (list) => list[Math.floor(Math.random() * list.length)];

function leg(color) {
  const paint = createPainter();
  paint.box(0.22, HIP, 0.22, color, 0, -HIP, 0);
  return paint.mesh();
}

// a little person that looks towards +x
function personModel(hairColors) {
  const skin = pick(SKINS), shirt = pick(SHIRTS), trousers = pick(TROUSERS), hair = pick(hairColors);
  const paint = createPainter();
  paint.box(0.3, 0.65, 0.55, shirt, 0, HIP, 0);
  for (const z of [-0.36, 0.36]) paint.box(0.16, 0.6, 0.14, shirt, 0, HIP, z);
  paint.ball(0.23, skin, 0, HIP + 0.9, 0);
  paint.ball(0.23, hair, -0.06, HIP + 0.99, 0);
  for (const z of [-0.08, 0.08]) paint.ball(0.03, '#222222', 0.22, HIP + 0.93, z);
  const body = new THREE.Group();
  const legs = [-0.14, 0.14].map((z) => {
    const limb = leg(trousers);
    limb.position.set(0, HIP, z);
    return limb;
  });
  body.add(paint.mesh(), ...legs);
  return { body, legs };
}

// the pavements around the blocks: a walk that never crosses a street
function blockWalks() {
  const walks = [];
  for (let i = 0; i < STREETS_Z.length - 1; i++) {
    for (let j = 0; j < STREETS_X.length - 1; j++) {
      const x1 = STREETS_Z[i] + PAVEMENT, x2 = STREETS_Z[i + 1] - PAVEMENT;
      const z1 = STREETS_X[j] + PAVEMENT, z2 = STREETS_X[j + 1] - PAVEMENT;
      walks.push([{ x: x1, z: z1 }, { x: x2, z: z1 }, { x: x2, z: z2 }, { x: x1, z: z2 }]);
    }
  }
  return walks;
}

function stroller(walk) {
  let next = Math.floor(rand(0, walk.length));
  const from = walk[(next + walk.length - 1) % walk.length], to = walk[next], t = Math.random();
  return {
    start: { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t },
    speed: rand(1, 1.6),
    size: rand(0.95, 1.08),
    lines: HELLOS,
    hair: [...HAIR, GREY_HAIR],
    target: () => walk[next],
    arrived() { next = (next + 1) % walk.length; },
  };
}

// someone who walks to and fro in a rectangle { x1, x2, z1, z2 }
export function wanderer({ x1, x2, z1, z2 }, look) {
  const spot = () => ({ x: rand(x1, x2), z: rand(z1, z2) });
  let goal = spot();
  return { start: spot(), hair: HAIR, ...look, target: () => goal, arrived() { goal = spot(); } };
}

function player() {
  const { x1, x2, z1, z2 } = SCHOOL_YARD;
  return wanderer({ x1: x1 + 1, x2: x2 - 8, z1: z1 + 1, z2: z2 - 1 }, { speed: rand(2, 3.2), size: rand(0.65, 0.75), lines: CHILD_HELLOS });
}

export function cityPeople() {
  const walks = blockWalks();
  return [
    ...Array.from({ length: GROWN_UPS }, (_, i) => stroller(walks[i % walks.length])),
    ...Array.from({ length: CHILDREN }, player),
  ];
}

// `plans`: how each of them walks, looks and talks (see stroller and wanderer)
export function createPeople(group, plans) {
  const people = plans.map((plan) => {
    const model = personModel(plan.hair);
    model.body.scale.setScalar(plan.size);
    group.add(model.body);
    return { ...plan, ...model, x: plan.start.x, z: plan.start.z, step: rand(0, 6), bubble: null };
  });

  function talk(person, near) {
    if (near === Boolean(person.bubble)) return;
    if (!near) {
      group.remove(person.bubble);
      person.bubble = null;
      return;
    }
    person.bubble = textSprite(withName(pick(person.lines)), 0.32);
    person.bubble.position.set(person.x, 2.4 * person.size, person.z);
    group.add(person.bubble);
  }

  function walk(person, dt) {
    const goal = person.target();
    const dx = goal.x - person.x, dz = goal.z - person.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.3) { person.arrived(); return 0; }
    const stride = Math.min(distance, person.speed * dt);
    person.x += (dx / distance) * stride;
    person.z += (dz / distance) * stride;
    person.body.rotation.y = Math.atan2(-dz, dx);
    person.step += stride * 4;
    return Math.sin(person.step) * 0.6;
  }

  return {
    // `you`: your place in the city, or null when you are not on foot near the ground; `eye`: the same, but always
    update(dt, you, eye) {
      for (const person of people) {
        person.body.visible = Math.hypot(eye.x - person.x, eye.z - person.z) < SEEN_FROM;
        const near = Boolean(you) && Math.hypot(you.x - person.x, you.z - person.z) < TALK_DISTANCE;
        let swing = 0;
        if (near) person.body.rotation.y = Math.atan2(-(you.z - person.z), you.x - person.x);
        else swing = walk(person, dt);
        person.legs[0].rotation.z = swing;
        person.legs[1].rotation.z = -swing;
        person.body.position.set(person.x, 0, person.z);
        talk(person, near);
      }
    },
  };
}
