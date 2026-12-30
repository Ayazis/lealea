// The story, one job at a time. Add a new chapter by adding an entry here.
// `say`: what opa explains: one short sentence or two, and one button; `say(game)` if it depends on what you did.
// `goal(game)`: the short line that stays on screen. `enter(game)`: set the scene.
// `done(game)`: finished? Must stay true once you did it, also when you did it before opa asked.
// `leave(game)`: what starts once you know how it works, like a meter.
// `target(game)`: {x, z} to point at with the star, or null. Only for something
// you learn for the first time: never for doing it again.

const HARD_TO_REACH = 100; // metres a bird counts as further away

const atMost = (needs, need, level) => needs.add(need, Math.min(0, level - needs.level(need)));
const count = (have, wanted) => `(${Math.min(have, wanted)}/${wanted})`;

// an animal on the ground first: a bird that circles around is hard to walk up to
function nearestNewAnimal({ animals, player }) {
  const distance = (animal) => Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z) + (animal.type === 'walker' ? 0 : HARD_TO_REACH);
  return animals.list
    .filter((animal) => animal.name && !animal.friend && !animal.secret && animal.present)
    .sort((a, b) => distance(a) - distance(b))[0];
}

function nearestChicken({ animals, player }) {
  const distance = (animal) => Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z);
  return animals.list
    .filter((animal) => animal.type === 'chicken' && animal.gone <= 0)
    .sort((a, b) => distance(a) - distance(b))[0];
}

function nearestStream({ streams, player }) {
  const distance = (point) => Math.hypot(point.x - player.pos.x, point.z - player.pos.z);
  return streams.paths.flat().sort((a, b) => distance(a) - distance(b))[0];
}

export const QUESTS = [
  {
    say: 'Loop naar een dier en sta even stil. Dan wordt het je vriendje!',
    goal: () => '💛 Maak een vriendje',
    done: ({ animals }) => animals.friendCount >= 1,
    target: nearestNewAnimal,
  },
  {
    say: 'Nu maken we vuur! Zoek 3 takken onder de bomen. Loop er gewoon overheen.',
    goal: ({ inventory }) => `🪵 Zoek 3 takken ${count(inventory.sticks, 3)}`,
    done: ({ inventory, campfires }) => inventory.sticks >= 3 || campfires.count > 0,
    target: ({ inventory, sticks, player }) => (inventory.sticks === 0 ? sticks.nearest(player.pos) : null),
  },
  {
    say: 'Knap! Druk op B en kies het kampvuur.',
    // sticks spent on something else? then look for new ones first
    goal: ({ inventory }) => (inventory.sticks >= 3 ? '🔥 Maak een kampvuur (B)' : `🪵 Zoek 3 takken voor je vuur ${count(inventory.sticks, 3)}`),
    done: ({ campfires }) => campfires.count > 0,
  },
  {
    say: 'Ik heb honger! Loop naar een kip en vang hem met je katapult (klik).',
    goal: () => '🍗 Vang een kip (klik)',
    // food that is roasting on the fire is caught too
    done: ({ tummy, campfires }) => tummy.hasFood || tummy.meals > 0 || campfires.spots.some((fire) => fire.jobs.length > 0),
    target: nearestChicken,
  },
  {
    say: 'Mmm, lekker! Druk op Q om te eten.',
    goal: () => '🍗 Eet je eten op (Q)',
    done: ({ tummy }) => tummy.meals > 0 || tummy.full, // a full tummy cannot eat
    leave: ({ tummy }) => tummy.start(),
  },
  {
    say: 'Van eten krijg je dorst! Loop naar de ster en druk op E.',
    goal: () => '💧 Drink uit een beekje (E)',
    enter: ({ needs }) => atMost(needs, 'thirst', 50),
    done: ({ streams }) => streams.drinks > 0,
    leave: ({ needs }) => needs.start('thirst'),
    target: nearestStream,
  },
  {
    say: 'Gaaaap... ik ben moe. Druk op Z om te slapen.',
    goal: () => '😴 Ga slapen (Z)',
    enter: ({ needs, cycle }) => { atMost(needs, 'sleep', 35); cycle.letNightCome(); },
    done: ({ sleep }) => sleep.rests > 0,
    leave: ({ needs, cycle }) => { needs.start('sleep'); cycle.letNightCome(); },
  },
  {
    say: 'Van vriendjes word je blij! Maak er maar 3.',
    goal: ({ animals }) => `💛 Maak 3 vriendjes ${count(animals.friendCount, 3)}`,
    done: ({ animals }) => animals.friendCount >= 3,
    leave: ({ needs }) => needs.start('fun'),
  },
  {
    say: 'Je hebt vleugels! Druk op V om te vliegen.',
    goal: () => '🪽 Vlieg een rondje en land weer (V)',
    done: ({ flight }) => flight.landed,
  },
  {
    say: 'Kijk, er glinstert iets op het strand. Volg de ster!',
    goal: () => '🍾 Zoek de flessenpost op het strand',
    done: ({ inventory, chest }) => inventory.hasMap || chest.found, // no map needed for a treasure you have
    target: ({ bottle }) => bottle.spot,
  },
  {
    say: 'Een schat! Volg de ster en druk op E om te graven.',
    goal: () => '🏴‍☠️ Zoek de schat (K = kaart)',
    done: ({ chest }) => chest.found,
    target: ({ chest }) => chest.spot,
  },
  {
    say: ({ rocket }) => (rocket.complete ? 'Nu naar de maan! Je raket is klaar. Stap maar in!' : 'Nu naar de maan! Zoek takken en bouw een raket bij de ster.'),
    goal: ({ inventory, rocket }) => (rocket.complete ? '🚀 Stap in de raket (E)' : `🚀 Bouw de raket: 4 takken per stuk (je hebt er ${inventory.sticks})`),
    enter: ({ rocket }) => rocket.tell(), // until now that place was a riddle
    done: ({ moon }) => moon.visited && !moon.active, // finished once you are home again
    target: ({ rocket }) => rocket.site,
  },
  {
    say: 'Ver weg staat de hoogste berg van de wereld. Vlieg naar de ster!',
    goal: () => '🏔️ Klim met het touw naar de top (G)',
    done: ({ mountain }) => mountain.conquered,
    target: ({ mountain }) => mountain.foot,
  },
];

export const THE_END = 'Ik ben trots op je, {naam}! Nu mag je doen wat je leuk vindt. 💛';
