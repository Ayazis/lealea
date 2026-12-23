// The story, one job at a time. Add a new chapter by adding an entry here.
// `say`: what opa explains. `goal(game)`: the short line that stays on screen.
// `done(game)`: finished? `enter(game)`: set the scene.
// `target(game)`: {x, z} to point at with the star, or null. Only for something
// you learn for the first time: never for doing it again.

const atMost = (needs, need, level) => needs.add(need, Math.min(0, level - needs.level(need)));
const count = (have, wanted) => `(${Math.min(have, wanted)}/${wanted})`;

function nearestNewAnimal({ animals, player }) {
  const distance = (animal) => Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z);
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
    say: '{naam}, wat fijn dat je er bent! Kijk, we zijn hier niet alleen. Loop rustig naar een dier en blijf even stilstaan. Dan wordt het je vriendje!',
    goal: () => '💛 Maak een vriendje',
    done: ({ animals }) => animals.friendCount >= 1,
    target: nearestNewAnimal,
  },
  {
    say: 'Wat een lief vriendje! Nu maken we een vuurtje. Zoek 3 takken: ze liggen onder de bomen. Loop er gewoon overheen.',
    goal: ({ inventory }) => `🪵 Zoek 3 takken ${count(inventory.sticks, 3)}`,
    done: ({ inventory, campfires }) => inventory.sticks >= 3 || campfires.count > 0,
    target: ({ inventory, sticks, player }) => (inventory.sticks === 0 ? sticks.nearest(player.pos) : null),
  },
  {
    say: 'Knap! Nu het kampvuur. Ga op droog land staan, druk op B en kies Kampvuur.',
    goal: () => '🔥 Maak een kampvuur (B)',
    done: ({ campfires }) => campfires.count > 0,
  },
  {
    say: 'Mijn buik knort, en die van jou vast ook. Zoek eten: klik op een kip (katapult) of een vis, of klim in een palm (G). Druk dan op Q om te eten.',
    goal: () => '🍗 Zoek eten en eet het op (Q)',
    done: ({ tummy }) => tummy.meals > 0,
    target: (game) => (game.tummy.hasFood ? null : nearestChicken(game)),
  },
  {
    say: 'Van eten krijg je dorst! Er stromen beekjes van de heuvels. Volg de ster, en druk op E om te drinken.',
    goal: () => '💧 Drink uit een beekje (E)',
    enter: ({ needs }) => atMost(needs, 'thirst', 50),
    done: ({ streams }) => streams.drinks > 0,
    target: nearestStream,
  },
  {
    say: 'Gaaaap... wat een dag. Ik ben moe, jij ook? Druk op Z om te slapen. Bij het vuur slaap je lekker warm.',
    goal: () => '😴 Ga slapen (Z)',
    enter: ({ needs }) => atMost(needs, 'sleep', 35),
    done: ({ sleep }) => sleep.rests > 0,
  },
  {
    say: 'Ik heb gedroomd: wie 3 vriendjes heeft, krijgt vleugels! Ga nog meer dieren opzoeken.',
    goal: ({ animals }) => `💛 Maak 3 vriendjes ${count(animals.friendCount, 3)}`,
    done: ({ animals }) => animals.friendCount >= 3,
  },
  {
    say: 'Vleugels! Druk op V om te vliegen. Maar kijk eerst: er glinstert iets op het strand. Volg de ster!',
    goal: () => '🍾 Zoek de flessenpost op het strand',
    done: ({ inventory }) => inventory.hasMap,
    target: ({ bottle }) => bottle.spot,
  },
  {
    say: 'Een schatkaart! Druk op K om te kijken. Ga naar het rode kruis en druk op E om te graven.',
    goal: () => '🏴‍☠️ Zoek de schat (K = kaart)',
    done: ({ chest }) => chest.found,
    target: ({ chest }) => chest.spot,
  },
  {
    say: 'Weet je wat ik altijd al wilde? Naar de maan! Bij de bouwplaats kun je een raket bouwen. Je hebt 12 takken nodig: 4 voor elk stuk.',
    goal: ({ inventory, rocket }) => (rocket.complete ? '🚀 Stap in de raket (E)' : `🚀 Bouw de raket: 4 takken per stuk (je hebt er ${inventory.sticks})`),
    done: ({ moon }) => moon.visited,
    target: ({ rocket }) => rocket.site,
  },
  {
    say: 'Nog één groot avontuur: ver weg staat de hoogste berg van de wereld. Vlieg erheen (V), pak het touw (G) en klim naar de vlag!',
    goal: () => '🏔️ Klim naar de top van de grote berg',
    done: ({ mountain }) => mountain.conquered,
    target: ({ mountain }) => mountain.foot,
  },
];

export const THE_END = 'Wat een ontdekker ben jij, {naam}! Nu mag je alles doen wat je leuk vindt: zwemmen, graven, een zwembad maken, geheime dieren zoeken... Ik ben trots op je! 👴💛';
