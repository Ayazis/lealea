// The jobs that lie in the hollow tree, one at a time. Add a new one here.
// `done(game)` looks at what you did since you read the note: `start(game)` remembers how it was then.
// `gift`: what the owl has for you when you come back.

const more = (count, wanted) => ({ start: count, done: (game, before) => count(game) >= before + wanted });
const reach = (count, wanted) => ({ start: () => 0, done: (game) => count(game) >= wanted });

export const MISSIONS = [
  { id: 'treetop', note: 'Klim helemaal BOVENOP een boom. Kijk goed om je heen!', goal: '🌳 Klim bovenop een boom (G)', ...more(({ treeTops }) => treeTops.visits, 1), gift: '🪶', giftName: 'een magische uilenveer' },
  { id: 'fruit', note: 'Pluk 3 verschillende soorten fruit.', goal: '🍓 Pluk 3 soorten fruit', ...reach(({ fruit }) => fruit.kindsFound, 3), gift: '🧃', giftName: 'een pakje vruchtensap van goud' },
  { id: 'bomb', note: 'Maak een bommetje van de duikplank of van de rotsen!', goal: '💣 Maak een bommetje (G)', ...more(({ diving }) => diving.bombs, 1), gift: '🥇', giftName: 'een zwemmedaille' },
  { id: 'castle', note: 'Bouw een zandkasteel. Een krab zoekt een huis!', goal: '🏰 Bouw een zandkasteel (B)', ...more(({ building }) => building.castleCount, 1), gift: '🐚', giftName: 'een schelp waarin je de zee hoort' },
  { id: 'read', note: 'Bouw een huisje van baksteen en lees er een boek.', goal: '📖 Lees een boek in je eigen huisje', ...more(({ house }) => house.booksRead, 1), gift: '🔖', giftName: 'een boekenlegger van zilver' },
  { id: 'maze', note: 'Ver weg op het vasteland is een doolhof van maïs. Zoek het midden!', goal: '🌽 Zoek het midden van een maïsdoolhof', ...reach(({ farms }) => farms.mazesSolved, 1), gift: '🧭', giftName: 'een kompas dat altijd naar pannenkoeken wijst' },
  { id: 'planet', note: 'Vlieg met je raket via de maan naar een andere planeet.', goal: '🪐 Vlieg via de maan naar een planeet', ...reach(({ space }) => space.planetsVisited, 1), gift: '🌟', giftName: 'een echte ster, nog een beetje warm' },
];
