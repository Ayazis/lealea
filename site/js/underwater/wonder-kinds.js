// What you can come across on the bottom of the sea. Add a new surprise here.
// `create()` gives { object, animate(time) }; the object stands on the sea floor.
import * as THREE from 'three';
import { crab, fish, octopus, seaTurtle } from '../animals/models.js';
import { discoBall, jellyfish, mermaid, rubberDuck, whale } from './creatures.js';
import { pufferfish, seahorse, shark, starfish } from './more-creatures.js';
import { clam, submarine, temple, wreck } from './ruins.js';

// `make(i)`: one animal, looking towards +x. They swim circles at some height;
// `move(animal, time, i)` wags what can wag.
const swimmers = (make, { count, size, height, radius, speed, bob = 0.5, move }) => () => {
  const object = new THREE.Group();
  const animals = Array.from({ length: count }, (_, i) => make(i));
  for (const { body } of animals) {
    body.scale.setScalar(size);
    object.add(body);
  }
  return {
    object,
    animate(time) {
      animals.forEach((animal, i) => {
        const angle = time * speed + (i / count) * Math.PI * 2;
        const away = radius * (1 + (i % 3) * 0.16);
        animal.body.position.set(Math.cos(angle) * away, height + Math.sin(time * 1.5 + i * 2) * bob, Math.sin(angle) * away);
        animal.body.rotation.y = -angle - Math.PI / 2;
        move?.(animal, time, i);
      });
    },
  };
};

const SCHOOL_COLORS = ['#ff8c1a', '#ffd21e', '#3ad0c8', '#ff5a5a'];
const wagTail = ({ tail }, time, i) => { tail.rotation.y = Math.sin(time * 9 + i) * 0.45; };

function flapFlippers({ body, legs }, time, i) {
  const beat = Math.sin(time * 1.6 + i);
  legs.forEach((leg, k) => { leg.rotation.x = (k % 2 ? 1 : -1) * beat * (k < 2 ? 0.55 : 0.25); });
  body.rotation.z = beat * 0.06;
}

function sway({ body, tail: [tail] }, time) {
  tail.rotation.z = Math.sin(time * 1.1) * 0.32;
  body.rotation.z = Math.sin(time * 1.1 + 1.2) * 0.05;
}

// blows itself up, and shrinks again
function puff({ body, tail: [tail] }, time, i) {
  body.scale.setScalar(1.1 + 0.55 * Math.max(0, Math.sin(time * 0.8 + i * 2)) ** 3);
  tail.rotation.y = Math.sin(time * 10 + i) * 0.5;
}

const fanTail = ({ tail: [tail] }, time, i) => { tail.rotation.y = Math.sin(time * 16 + i) * 0.4; };

function swish({ body, tail: [tail] }, time) {
  tail.rotation.y = Math.sin(time * 2.4) * 0.45;
  body.rotation.y += Math.sin(time * 2.4 + 1) * 0.06;
}

const AXIS = new THREE.Vector3();
function wriggle({ arms }, time) {
  arms.forEach((arm, i) => {
    const turn = ((i + 0.5) / arms.length) * Math.PI * 2;
    arm.quaternion.setFromAxisAngle(AXIS.set(-Math.sin(turn), 0, Math.cos(turn)), Math.sin(time * 1.4 + i * 1.7) * 0.22 + 0.1);
  });
}

function wave({ arm: [arm], tail: [tail] }, time) {
  arm.rotation.x = Math.sin(time * 4) * 0.35;
  tail.rotation.z = Math.sin(time * 2) * 0.35;
}

// the crabs hop to the music
function crabDisco() {
  const { object, animate } = swimmers(crab, {
    count: 7, size: 1.2, height: 0, radius: 2, speed: 0.35, bob: 0,
    move({ body, legs }, time, i) {
      body.position.y = Math.abs(Math.sin(time * 5 + i)) * 0.22;
      body.rotation.y += Math.PI / 2 + Math.sin(time * 2.5 + i) * 0.5;
      legs.forEach((leg, k) => { leg.rotation.x = Math.sin(time * 10 + k * 2) * 0.4; });
    },
  })();
  const ball = discoBall();
  ball.position.y = 2.7;
  object.add(ball);
  return { object, animate(time) { animate(time); ball.rotation.y = time * 0.9; } };
}

// something that stands still; `move(thing, time)` for the part that does not
const standing = (make, move) => () => {
  const thing = make();
  return { object: thing.body, animate: move && ((time) => move(thing, time)) };
};

function submarineTrip() {
  const object = new THREE.Group();
  const { body, propeller: [propeller] } = submarine();
  object.add(body);
  return {
    object,
    animate(time) { // round and round, like the animals
      const angle = time * 0.16;
      body.position.set(Math.cos(angle) * 6, 4 + Math.sin(time) * 0.3, Math.sin(angle) * 6);
      body.rotation.y = -angle - Math.PI / 2;
      propeller.rotation.x = time * 7;
    },
  };
}

export const KINDS = [
  { name: 'jellyfish', middle: 4, say: '🪼 Glibberige kwallen! Ze dansen op en neer.', create: swimmers(jellyfish, { count: 7, size: 1.1, height: 4, radius: 2.6, speed: 0.1 }) },
  { name: 'fish', middle: 3, say: '🐠 Een hele school vissen! Ze zwemmen rondjes.', create: swimmers((i) => fish(SCHOOL_COLORS[i % SCHOOL_COLORS.length]), { count: 18, size: 1.4, height: 3, radius: 3.4, speed: 0.6, move: wagTail }) },
  { name: 'turtles', middle: 3, say: '🐢 Zeeschildpadden! Wat zwemmen ze rustig.', create: swimmers(seaTurtle, { count: 3, size: 1.25, height: 3, radius: 4.4, speed: 0.15, move: flapFlippers }) },
  { name: 'whale', middle: 6, say: '🐋 WOW! Een reuzenwalvis! Hij zingt een liedje voor je.', create: swimmers(whale, { count: 1, size: 1.15, height: 6, radius: 9, speed: 0.12, move: sway }) },
  { name: 'octopus', middle: 1.5, say: '🐙 Een octopus! Hij zwaait met alle acht zijn armen.', create: swimmers(octopus, { count: 1, size: 1.6, height: 0.35, radius: 0.8, speed: 0.25, bob: 0.12, move: wriggle }) },
  { name: 'crabs', middle: 0.5, say: '🦀 Een krabbendisco! Klik-klak!', create: crabDisco },
  { name: 'mermaid', middle: 3, say: '🧜 Een zeemeermin! "Psst... op de hoogste berg wappert een vlag!"', create: swimmers(mermaid, { count: 1, size: 1.35, height: 3, radius: 3, speed: 0.3, move: wave }) },
  { name: 'ducks', middle: 1, say: '🦆 Badeendjes?! Op de bodem van de zee?', create: swimmers(rubberDuck, { count: 5, size: 1.1, height: 0.7, radius: 1.5, speed: 0.2, bob: 0.25 }) },
  { name: 'wreck', middle: 1.5, say: '⚓ Een gezonken boot! Zou er nog een kapitein zijn?', create: standing(wreck) },
  { name: 'clam', middle: 0.8, say: '🦪 Een reuzenschelp met een enorme parel!', create: standing(clam, ({ lid: [lid] }, time) => { lid.rotation.z = 0.75 + Math.sin(time * 0.8) * 0.3; }) },
  { name: 'temple', middle: 2, say: '🏛️ Een oude stad onder water! Wie woonde hier?', create: standing(temple) },
  { name: 'shark', middle: 4, say: '🦈 Dit is Haai Harrie. Hij eet alleen zeewier, en hij lacht naar je!', create: swimmers(shark, { count: 1, size: 1.25, height: 4, radius: 6, speed: 0.22, move: swish }) },
  { name: 'seahorses', middle: 1.5, say: '🐴 Zeepaardjes! Hopla, hop, hop!', create: swimmers(seahorse, { count: 6, size: 1.5, height: 1.6, radius: 1.8, speed: 0.16, bob: 0.4, move: fanTail }) },
  { name: 'pufferfish', middle: 2, say: '🐡 Kogelvissen! Pffff... ze blazen zichzelf op als een ballon!', create: swimmers(pufferfish, { count: 4, size: 1.1, height: 2, radius: 2.4, speed: 0.25, move: puff }) },
  { name: 'starfish', middle: 0.5, say: '⭐ Zeesterren! Ze houden een kringgesprek.', create: swimmers(starfish, { count: 7, size: 1.2, height: 0.03, radius: 1.5, speed: 0.03, bob: 0 }) },
  { name: 'submarine', middle: 4, say: '🟡 Een gele duikboot! Toet toet!', create: submarineTrip },
];
