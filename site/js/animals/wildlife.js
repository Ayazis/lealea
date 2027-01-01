// Animals spread over the whole island: monkeys in the palms, pigs and
// chickens in the meadows, crabs and turtles on every beach, birds over the
// trees, and fish and dolphins all around the coast.
// A few of them have a name and can become your friend; the rest live their lives.
import { rand } from '../noise.js';
import { bat, butterfly, chicken, crab, dolphin, firefly, fish, flamingo, frog, gull, monkey, parrot, pig, seal, snail, turtle, unicorn } from './models.js';

const FISH_COLORS = ['#ff8c1a', '#ffd21e', '#3ad0c8', '#ff5a5a'];
const BUTTERFLY_COLORS = ['#ffd21e', '#b45cf0', '#30b8f0', '#ff5fa0', '#ff8a1e'];
const PARROT_COLORS = [['#e03a2c', '#2b6fd6'], ['#2fb34a', '#f2d030'], ['#2b6fd6', '#f2d030']];

// heights in metres above the sea
const HILLS = [5, 20];
const MEADOWS = [1.5, 8];
const COUNTS = { monkeys: 6, pigs: 8, chickens: 20, parrots: 6, gulls: 8, butterflies: 20, crabs: 12, turtles: 5, schools: 10, frogs: 10, flamingos: 8, snails: 12, seals: 3, bats: 18 };
const FISH_PER_SCHOOL = 5;
const DOLPHINS = 2;
const DOLPHIN_OFFSHORE = -17; // negative = out at sea

// a bigger or smaller island has more or fewer animals
const scaled = (places, count) => Math.max(1, Math.round(count * (places.scale ?? 1)));
const around = (count, i) => (i / count) * Math.PI * 2 + rand(-0.2, 0.2); // evenly spread directions

// A monkey that lives up in a palm and climbs down when you come close (see behaviours.js).
export function addTreeMonkey(add, palm, options) {
  add('treeMonkey', monkey(), { x: palm.x, z: palm.z }, { species: 'monkey', palm, voice: 'monkey', side: rand(0, Math.PI * 2), speed: 3.6, size: 1.2, ...options });
}

function addHillAndMeadowWalkers(add, places) {
  const { land } = places;
  const count = (key) => scaled(places, COUNTS[key]);
  // on the starting island monkeys live up in the palms; elsewhere they roam the hills
  for (let i = 0; i < count('monkeys'); i++) {
    if (places.palm) addTreeMonkey(add, places.palm());
    else add('walker', monkey(), land(...HILLS), { species: 'monkey', speed: 3.6, size: 1.2 });
  }
  for (let i = 0; i < count('pigs'); i++) add('walker', pig(), land(...MEADOWS), { species: 'pig', speed: 3 });
  for (let i = 0; i < count('chickens'); i++) add('chicken', chicken(), land(...MEADOWS), { voice: 'chicken', speed: 5.2, size: 1.1 });
}

// frogs by the water, flamingos in the shallows, snails in the meadows
function addNewSpecies(add, places) {
  const { land, shore } = places;
  const count = (key) => scaled(places, COUNTS[key]);
  for (let i = 0; i < count('frogs'); i++) add('walker', frog(), land(1.2, 4), { species: 'frog', speed: 2.4, size: 1.3, wet: true });
  for (let i = 0; i < count('flamingos'); i++) add('walker', flamingo(), shore(around(count('flamingos'), i) + 0.8, rand(-0.4, 0.8)), { species: 'flamingo', speed: 1.6, wet: true });
  for (let i = 0; i < count('snails'); i++) add('walker', snail(), land(...MEADOWS), { species: 'snail', speed: 0.35, size: 1.4 });
}

function addBeachWalkers(add, places) {
  const { shore } = places;
  const count = (key) => scaled(places, COUNTS[key]);
  for (let i = 0; i < count('crabs'); i++) {
    add('walker', crab(), shore(around(count('crabs'), i), rand(0.5, 3)), { species: 'crab', speed: 2.2, size: 1.2, sideways: true, wet: true });
  }
  for (let i = 0; i < count('turtles'); i++) {
    add('walker', turtle(), shore(around(count('turtles'), i) + 0.4, rand(0, 2)), { species: 'turtle', speed: 1.3, size: 1.2, wet: true });
  }
}

function addBirdsAndButterflies(add, places) {
  const { land, shore } = places;
  const count = (key) => scaled(places, COUNTS[key]);
  for (let i = 0; i < count('parrots'); i++) {
    const [body, wing] = PARROT_COLORS[i % PARROT_COLORS.length];
    add('flyer', parrot(body, wing, '#f2c230'), land(...HILLS), { species: 'parrot', radius: rand(4, 8), height: rand(3, 6), pace: 0.5, flap: 9, size: 1.2 });
  }
  for (let i = 0; i < count('gulls'); i++) {
    add('flyer', gull(), shore(around(count('gulls'), i), -rand(2, 8)), { species: 'gull', radius: rand(10, 16), height: rand(5, 8), pace: 0.3, flap: 4 });
  }
  for (let i = 0; i < count('butterflies'); i++) {
    add('flyer', butterfly(BUTTERFLY_COLORS[i % BUTTERFLY_COLORS.length]), land(...MEADOWS), { species: 'butterfly', radius: rand(1.5, 3.5), height: rand(1, 2), pace: 0.8, flap: 15 });
  }
}

function addSeaLife(add, places) {
  const { shore } = places;
  const count = (key) => scaled(places, COUNTS[key]);
  for (let school = 0; school < count('schools'); school++) {
    const color = FISH_COLORS[school % FISH_COLORS.length];
    const middle = shore(around(count('schools'), school), -rand(4, 8));
    for (let i = 0; i < FISH_PER_SCHOOL; i++) {
      add('fish', fish(color), { x: middle.x + rand(-2, 2), z: middle.z + rand(-2, 2) }, { speed: 2, depth: rand(0, 2.5) });
    }
  }
  for (let i = 0; i < DOLPHINS; i++) {
    add('swimmer', dolphin(), shore(around(DOLPHINS, i) + 1.5, DOLPHIN_OFFSHORE), { species: 'dolphin', radius: rand(6, 8), pace: 0.45, reach: 24, range: 170 });
  }
}

// seals that doze on the sand, right at the water
function addSeals(add, places) {
  const count = scaled(places, COUNTS.seals);
  for (let i = 0; i < count; i++) add('walker', seal(), places.shore(around(count, i) + 2.2, rand(-0.5, 1)), { species: 'seal', voice: 'seal', speed: 0.9, wet: true });
}

// at night they flutter between the trees
function addBats(add, places) {
  for (let i = 0; i < scaled(places, COUNTS.bats); i++) {
    add('flyer', bat(), places.land(2, 14), { species: 'bat', voice: 'bat', nocturnal: true, radius: rand(4, 9), height: rand(2.5, 5), pace: rand(0.7, 1.1), flap: 17, size: 1.3 });
  }
}

// Friends far away from where you start: there is something to find everywhere.
function addFarAwayFriends(add, { land, shore, palm }) {
  addTreeMonkey(add, palm(), { name: 'Aapje Bobo', hello: 'Oe oe aa aa! Hoi {naam}!' });
  add('walker', pig(), land(...MEADOWS), { name: 'Varkentje Roos', voice: 'pig', hello: 'Knorrr! Wil je met me spelen?', speed: 3 });
  add('walker', turtle(), shore(3.5, rand(0, 2)), { name: 'Schildpad Sara', voice: 'turtle', hello: 'Ik ben niet langzaam, ik ben rustig...', speed: 1.3, size: 1.2, wet: true });
  add('flyer', parrot('#2fb34a', '#f2d030', '#e03a2c'), land(...HILLS), { name: 'Papegaai Kiwi', voice: 'parrot', hello: 'Kiwi kan praten! Hoi {naam}!', radius: 6, height: 4, pace: 0.5, flap: 9, size: 1.2 });
  add('flyer', gull(), shore(5.5, -5), { name: 'Meeuw Max', voice: 'gull', hello: 'Kriii! Ik zag een schat! Echt waar!', radius: 13, height: 6, pace: 0.3, flap: 4 });
  add('walker', frog(), land(1.2, 4), { name: 'Kikker Kwak', voice: 'frog', hello: 'Kwaak! Ik kan heel hoog springen!', speed: 2.4, size: 1.5, wet: true });
  add('walker', flamingo(), shore(1.2, rand(-0.4, 0.8)), { name: 'Flamingo Flora', voice: 'flamingo', hello: 'Ik sta op één been, kijk eens!', speed: 1.6, size: 1.2, wet: true });
  add('walker', seal(), shore(2.9, 0.5), { name: 'Zeehond Zoef', voice: 'seal', hello: 'Ork ork! Gooi je een visje, {naam}?', speed: 1.6, size: 1.1, wet: true });
  add('walker', snail(), land(...MEADOWS), { name: 'Slak Slofje', voice: 'snail', hello: 'Hoi... ik... ben... Slofje...', speed: 0.35, size: 1.8 });
  add('swimmer', dolphin(), shore(4.5, DOLPHIN_OFFSHORE), { name: 'Dolfijn Daan', voice: 'dolphin', hello: 'Klik klik! Kun jij ook zo hoog springen?', radius: 7, pace: 0.45, reach: 24, range: 170 });
}

// Secret animals: they are not counted and only show up at the right moment (see secret-animals.js).
function addSecretAnimals(add, { land }) {
  add('flyer', firefly(), land(2, 8), { name: 'Vuurvliegje Lumi', voice: 'firefly', hello: 'Ik schijn alleen in het donker! Hoi {naam}!', radius: 3, height: 1.6, pace: 0.6, flap: 30, size: 1.6, secret: 'firefly' });
  add('walker', unicorn(), land(2, 8), { name: 'Eenhoorn Ella', voice: 'unicorn', hello: 'Ik kom van de regenboog! Hoi {naam}!', speed: 3.5, size: 1.1, secret: 'unicorn' });
  add('flyer', bat(), land(2, 8), { name: 'Vleermuis Vlekje', voice: 'bat', hello: 'Piep! Ik slaap op mijn kop. Jij ook, {naam}?', radius: 4, height: 1.8, pace: 0.7, flap: 17, size: 1.5, secret: 'bat', nocturnal: true });
}

// The named friends of the other islands. `places.friends` says who lives there.
function addIslandFriends(add, { land, shore, friends }) {
  const where = { hills: () => land(...HILLS), meadow: () => land(...MEADOWS), beach: () => shore(rand(0, 7), rand(0, 2)), sea: () => shore(rand(0, 7), DOLPHIN_OFFSHORE) };
  const models = { monkey, pig, crab, turtle, frog, flamingo, snail, seal, dolphin, parrot: () => parrot('#e8742c', '#2fa8d6', '#222222'), gull };
  for (const { model, place, name, voice, hello, ...options } of friends) {
    const type = model === 'dolphin' ? 'swimmer' : model === 'parrot' || model === 'gull' ? 'flyer' : 'walker';
    add(type, models[model](), where[place](), { name, voice, hello, ...options });
  }
}

export function addWildlife(add, places) {
  const everywhere = [addHillAndMeadowWalkers, addNewSpecies, addBeachWalkers, addBirdsAndButterflies, addSeaLife, addSeals, addBats];
  const only = places.friends ? [addIslandFriends] : [addSecretAnimals, addFarAwayFriends];
  for (const addSome of [...everywhere, ...only]) addSome(add, places);
}
