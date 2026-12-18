// Who lives on the island, and where. Add a new animal here.
import { rand } from '../noise.js';
import { distanceToHeight, heightAt, ISLAND, ISLANDS, islandAt, pointAt, WATER_LEVEL } from '../world.js';
import { bird, butterfly, chicken, crab, dolphin, fish, pig, turtle } from './models.js';
import { addTreeMonkey, addWildlife } from './wildlife.js';

const BUTTERFLY_COLORS = ['#ffd21e', '#b45cf0', '#30b8f0', '#ff5fa0'];
const FISH_COLORS = ['#ff8c1a', '#ffd21e', '#3ad0c8', '#ff5a5a'];
const CHICKENS = 5;
const FISH_SCHOOLS = 5;
const FISH_PER_SCHOOL = 6;
const LAND_TRIES = 300;

const distanceBetween = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Places around the stretch of beach where the player starts.
function createPlaces({ pos, yaw }, trees) {
  const spawnAngle = Math.atan2(pos.z, pos.x);
  const spawnDistance = Math.hypot(pos.x, pos.z);
  // `inland` metres from the shore in direction `angle` (negative = out at sea)
  const shore = (angle, inland) => pointAt(angle, distanceToHeight(angle, WATER_LEVEL) - inland);
  // `ahead` metres in front of the player, `right` metres to the side
  function start(ahead, right) {
    let x = pos.x - Math.sin(yaw) * ahead + Math.cos(yaw) * right;
    let z = pos.z - Math.cos(yaw) * ahead - Math.sin(yaw) * right;
    // in the sea? move back towards the player until it is dry
    while (heightAt(x, z) < 0.4) { x += (pos.x - x) * 0.1; z += (pos.z - z) * 0.1; }
    return { x, z };
  }
  // each palm holds at most one monkey; picks the free palm closest to `near`, or any free one
  const freePalms = trees.filter((tree) => tree.crown && islandAt(tree.x, tree.z) === ISLAND); // palms on this island
  function palm(near) {
    const pick = near
      ? freePalms.reduce((best, tree) => (distanceBetween(tree, near) < distanceBetween(best, near) ? tree : best))
      : freePalms[Math.floor(Math.random() * freePalms.length)];
    freePalms.splice(freePalms.indexOf(pick), 1);
    return pick;
  }
  return {
    palm,
    shore,
    start,
    // `along` metres along the beach where the player starts
    beach: (along, inland) => shore(spawnAngle + along / spawnDistance, inland),
    // a random dry spot anywhere on the island, between these two heights
    land(lowest, highest) {
      for (let tries = 0; tries < LAND_TRIES; tries++) {
        const spot = pointAt(rand(0, Math.PI * 2), Math.sqrt(Math.random()) * ISLAND.radius);
        const height = heightAt(spot.x, spot.z);
        if (height >= lowest && height <= highest) return spot;
      }
      return start(10, 0); // no such place: stay close to the player
    },
  };
}

function addLandAnimals(add, { start, palm }) {
  addTreeMonkey(add, palm(start(8, 1)), { name: 'Aapje Koko', hello: 'Oe oe! Hoi {naam}!' });
  add('walker', pig(), start(11, -5), { name: 'Varkentje Knor', voice: 'pig', hello: 'Knor knor! Vriendjes!', speed: 3 });
  add('walker', crab(), start(7, 3.5), { name: 'Krab Karel', voice: 'crab', hello: 'Mooi hoedje, hè?', speed: 2.2, size: 1.2, sideways: true, wet: true });
  add('walker', turtle(), start(10, 5), { name: 'Schildpad Sjors', voice: 'turtle', hello: 'Haaalloooo... {naam}...', speed: 1.3, size: 1.2, wet: true });
}

function addFlyers(add, { start, beach }) {
  add('flyer', bird('#e03a2c', '#2b6fd6', '#f2c230', 0.45), start(12, 0), { name: 'Papegaai Pip', voice: 'parrot', hello: 'Koekje? Koekje? Hoi!', radius: 5, height: 2.6, pace: 0.5, flap: 9, size: 1.2 });
  add('flyer', bird('#f4f6f8', '#aab4be', '#f2a01e', 0.75), beach(-6, -4), { name: 'Meeuw Mia', voice: 'gull', hello: 'Kriii! Leuk je te zien!', radius: 13, height: 6, pace: 0.3, flap: 4 });
  add('flyer', butterfly('#ff8a1e'), start(6, -2), { name: 'Vlinder Fien', voice: 'butterfly', hello: '*kriebel kriebel*', radius: 2.5, height: 1.5, pace: 0.7, flap: 16, size: 1.3 });
  // more butterflies, just for the view
  BUTTERFLY_COLORS.forEach((color, i) => {
    add('flyer', butterfly(color), beach(-20 + i * 13, 11), { radius: 2 + i * 0.5, height: 1.2 + i * 0.2, pace: 0.8, flap: 15 });
  });
}

function addDolphin(add, { beach }) {
  add('swimmer', dolphin(), beach(4, -17), { name: 'Dolfijn Dot', voice: 'dolphin', hello: 'Klik klik! Zwem je mee?', radius: 7, pace: 0.45, reach: 24 });
}

function addChickens(add, { start }) {
  for (let i = 0; i < CHICKENS; i++) {
    add('chicken', chicken(), start(22 + rand(-3, 3), rand(-6, 4)), { voice: 'chicken', speed: 5.2, size: 1.1 });
  }
}

function addFish(add, { beach }) {
  for (let school = 0; school < FISH_SCHOOLS; school++) {
    const color = FISH_COLORS[school % FISH_COLORS.length];
    const middle = beach(-30 + school * 15, -rand(4, 7));
    for (let i = 0; i < FISH_PER_SCHOOL; i++) {
      const home = { x: middle.x + rand(-2, 2), z: middle.z + rand(-2, 2) };
      add('fish', fish(color), home, { speed: 2, depth: rand(0, 2.5) });
    }
  }
}

// Who lives on each of the other islands: more animals on a bigger island, and a few named friends.
const OTHER_ISLANDS = [
  null, // the first island is the one you start on
  { scale: 0.55, friends: [
    { model: 'crab', place: 'beach', name: 'Krab Klaas', voice: 'crab', hello: 'Welkom op het Koraaleiland!', speed: 2.2, size: 1.3, sideways: true, wet: true },
    { model: 'flamingo', place: 'beach', name: 'Flamingo Fleur', voice: 'flamingo', hello: 'Ik ben roze van de garnalen!', speed: 1.6, wet: true },
    { model: 'turtle', place: 'beach', name: 'Schildpad Stef', voice: 'turtle', hello: 'Je hebt ver gezwommen...', speed: 1.3, size: 1.2, wet: true },
    { model: 'dolphin', place: 'sea', name: 'Dolfijn Dex', voice: 'dolphin', hello: 'Klik! Dit is mijn eiland!', radius: 7, pace: 0.45, reach: 24 },
  ] },
  { scale: 0.75, friends: [
    { model: 'monkey', place: 'hills', name: 'Aapje Mo', voice: 'monkey', hello: 'Oe oe! Welkom in Bosland!', speed: 3.6, size: 1.2 },
    { model: 'pig', place: 'meadow', name: 'Varkentje Pluis', voice: 'pig', hello: 'Knor! Het bos is mijn huis!', speed: 3 },
    { model: 'frog', place: 'beach', name: 'Kikker Kees', voice: 'frog', hello: 'Kwaak! Ik zit in het mos!', speed: 2.4, size: 1.5, wet: true },
    { model: 'parrot', place: 'hills', name: 'Papegaai Pepper', voice: 'parrot', hello: 'Pepper kan ook praten! Kraak!', radius: 6, height: 4, pace: 0.5, flap: 9, size: 1.2 },
  ] },
  { scale: 1.6, friends: [
    { model: 'monkey', place: 'hills', name: 'Aapje Max', voice: 'monkey', hello: 'Oe oe! Het Vasteland is groot hè?', speed: 3.6, size: 1.2 },
    { model: 'pig', place: 'meadow', name: 'Varkentje Bram', voice: 'pig', hello: 'Knor! Ben je helemaal hierheen gevlogen?', speed: 3 },
    { model: 'snail', place: 'meadow', name: 'Slak Sien', voice: 'snail', hello: 'Ik... woon... hier... al... heel... lang...', speed: 0.35, size: 1.8 },
    { model: 'gull', place: 'beach', name: 'Meeuw Mees', voice: 'gull', hello: 'Kriii! Je bent een echte ontdekker!', radius: 13, height: 6, pace: 0.3, flap: 4 },
    { model: 'flamingo', place: 'beach', name: 'Flamingo Fien', voice: 'flamingo', hello: 'Zie je mijn lange pootjes?', speed: 1.6, wet: true },
  ] },
];

// places on any other island, around its middle
function createIslandPlaces(island, { scale, friends }) {
  const shore = (angle, inland) => pointAt(angle, distanceToHeight(angle, WATER_LEVEL, { island, max: island.radius * 1.8 }) - inland, island);
  return {
    scale, friends, shore,
    land(lowest, highest) {
      for (let tries = 0; tries < LAND_TRIES; tries++) {
        const spot = pointAt(rand(0, Math.PI * 2), Math.sqrt(Math.random()) * island.radius, island);
        const height = heightAt(spot.x, spot.z);
        if (height >= lowest && height <= highest) return spot;
      }
      return shore(0, 4);
    },
  };
}

// add(type, model, home, options): `type` picks the behaviour (behaviours.js);
// an animal with a `name` can become a friend
export function populate(add, player, trees) {
  const places = createPlaces(player, trees);
  for (const addSome of [addLandAnimals, addFlyers, addDolphin, addChickens, addFish, addWildlife]) addSome(add, places);
  ISLANDS.forEach((island, i) => {
    if (OTHER_ISLANDS[i]) addWildlife(add, createIslandPlaces(island, OTHER_ISLANDS[i]));
  });
}
