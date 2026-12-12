// Animals spread over the whole island: monkeys in the palms, pigs and
// chickens in the meadows, crabs and turtles on every beach, birds over the
// trees, and fish and dolphins all around the coast.
// A few of them have a name and can become your friend; the rest live their lives.
import { rand } from '../noise.js';
import { bird, butterfly, chicken, crab, dolphin, fish, monkey, pig, turtle } from './models.js';

const FISH_COLORS = ['#ff8c1a', '#ffd21e', '#3ad0c8', '#ff5a5a'];
const BUTTERFLY_COLORS = ['#ffd21e', '#b45cf0', '#30b8f0', '#ff5fa0', '#ff8a1e'];
const PARROT_COLORS = [['#e03a2c', '#2b6fd6'], ['#2fb34a', '#f2d030'], ['#2b6fd6', '#f2d030']];

// heights in metres above the sea
const HILLS = [5, 20];
const MEADOWS = [1.5, 8];
const COUNTS = { monkeys: 6, pigs: 8, chickens: 20, parrots: 6, gulls: 8, butterflies: 20, crabs: 12, turtles: 5, schools: 10 };
const FISH_PER_SCHOOL = 5;
const DOLPHINS = 2;
const DOLPHIN_OFFSHORE = -17; // negative = out at sea

const around = (count, i) => (i / count) * Math.PI * 2 + rand(-0.2, 0.2); // evenly spread directions

// A monkey that lives up in a palm and climbs down when you come close (see behaviours.js).
export function addTreeMonkey(add, palm, options) {
  const foot = { x: palm.x, z: palm.z };
  add('treeMonkey', monkey(), foot, { palm, voice: 'monkey', side: rand(0, Math.PI * 2), speed: 3.6, size: 1.2, ...options });
}

function addMeadowWalkers(add, { land }) {
  for (let i = 0; i < COUNTS.pigs; i++) add('walker', pig(), land(...MEADOWS), { speed: 3 });
  for (let i = 0; i < COUNTS.chickens; i++) add('chicken', chicken(), land(...MEADOWS), { voice: 'chicken', speed: 5.2, size: 1.1 });
}

function addMonkeysInPalms(add, { palm }) {
  for (let i = 0; i < COUNTS.monkeys; i++) addTreeMonkey(add, palm());
}

function addBeachWalkers(add, { shore }) {
  for (let i = 0; i < COUNTS.crabs; i++) {
    add('walker', crab(), shore(around(COUNTS.crabs, i), rand(0.5, 3)), { speed: 2.2, size: 1.2, sideways: true, wet: true });
  }
  for (let i = 0; i < COUNTS.turtles; i++) {
    add('walker', turtle(), shore(around(COUNTS.turtles, i) + 0.4, rand(0, 2)), { speed: 1.3, size: 1.2, wet: true });
  }
}

function addBirdsAndButterflies(add, { land, shore }) {
  for (let i = 0; i < COUNTS.parrots; i++) {
    const [body, wing] = PARROT_COLORS[i % PARROT_COLORS.length];
    add('flyer', bird(body, wing, '#f2c230', 0.45), land(...HILLS), { radius: rand(4, 8), height: rand(3, 6), pace: 0.5, flap: 9, size: 1.2 });
  }
  for (let i = 0; i < COUNTS.gulls; i++) {
    add('flyer', bird('#f4f6f8', '#aab4be', '#f2a01e', 0.75), shore(around(COUNTS.gulls, i), -rand(2, 8)), { radius: rand(10, 16), height: rand(5, 8), pace: 0.3, flap: 4 });
  }
  for (let i = 0; i < COUNTS.butterflies; i++) {
    add('flyer', butterfly(BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]), land(...MEADOWS), { radius: rand(1.5, 3.5), height: rand(1, 2), pace: 0.8, flap: 15 });
  }
}

function addSeaLife(add, { shore }) {
  for (let school = 0; school < COUNTS.schools; school++) {
    const color = FISH_COLORS[school % FISH_COLORS.length];
    const middle = shore(around(COUNTS.schools, school), -rand(4, 8));
    for (let i = 0; i < FISH_PER_SCHOOL; i++) {
      add('fish', fish(color), { x: middle.x + rand(-2, 2), z: middle.z + rand(-2, 2) }, { speed: 2, depth: rand(0, 2.5) });
    }
  }
  for (let i = 0; i < DOLPHINS; i++) {
    add('swimmer', dolphin(), shore(around(DOLPHINS, i) + 1.5, DOLPHIN_OFFSHORE), { radius: rand(6, 8), pace: 0.45, reach: 24 });
  }
}

// Friends far away from where you start: there is something to find everywhere.
function addFarAwayFriends(add, { land, shore, palm }) {
  addTreeMonkey(add, palm(), { name: 'Aapje Bobo', hello: 'Oe oe aa aa! Hoi {naam}!' });
  add('walker', pig(), land(...MEADOWS), { name: 'Varkentje Roos', voice: 'pig', hello: 'Knorrr! Wil je met me spelen?', speed: 3 });
  add('walker', turtle(), shore(3.5, rand(0, 2)), { name: 'Schildpad Sara', voice: 'turtle', hello: 'Ik ben niet langzaam, ik ben rustig...', speed: 1.3, size: 1.2, wet: true });
  add('flyer', bird('#2fb34a', '#f2d030', '#e03a2c', 0.45), land(...HILLS), { name: 'Papegaai Kiwi', voice: 'parrot', hello: 'Kiwi kan praten! Hoi {naam}!', radius: 6, height: 4, pace: 0.5, flap: 9, size: 1.2 });
  add('flyer', bird('#f4f6f8', '#aab4be', '#f2a01e', 0.75), shore(5.5, -5), { name: 'Meeuw Max', voice: 'gull', hello: 'Kriii! Ik zag een schat! Echt waar!', radius: 13, height: 6, pace: 0.3, flap: 4 });
  add('swimmer', dolphin(), shore(4.5, DOLPHIN_OFFSHORE), { name: 'Dolfijn Daan', voice: 'dolphin', hello: 'Klik klik! Kun jij ook zo hoog springen?', radius: 7, pace: 0.45, reach: 24 });
}

export function addWildlife(add, places) {
  for (const addSome of [addMeadowWalkers, addMonkeysInPalms, addBeachWalkers, addBirdsAndButterflies, addSeaLife, addFarAwayFriends]) {
    addSome(add, places);
  }
}
