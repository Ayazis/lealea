// All the fruit you can pick. Add a new one here (and what its plant looks like in plants.js).
// `fills`: how much of your tummy; `water`: how much of your thirst; `amount`: how many you pick at once;
// `heights`: metres above the sea where it grows wild, `perIsland`: how many plants on the first island.

export const FRUITS = {
  banana: { icon: '🍌', one: 'een banaan', fills: 16, water: 0, amount: 2, cheer: 'Mmm, een zachte, zoete banaan! 🍌', heights: [2, 9], perIsland: 9 },
  pineapple: { icon: '🍍', one: 'een ananas', fills: 22, water: 15, amount: 1, cheer: 'Zoet en zuur tegelijk! Wat een lekkere ananas! 🍍', heights: [1.8, 6], perIsland: 10 },
  strawberry: { icon: '🍓', one: 'aardbeien', fills: 6, water: 6, amount: 3, cheer: 'Een aardbei! Nu is je mond helemaal rood! 🍓', heights: [2.5, 14], perIsland: 12 },
  mango: { icon: '🥭', one: 'een mango', fills: 18, water: 12, amount: 1, cheer: 'Het sap van de mango loopt over je kin! 🥭', heights: [3, 14], perIsland: 7 },
  orange: { icon: '🍊', one: 'een sinaasappel', fills: 12, water: 20, amount: 1, cheer: 'Spetter! Wat een sappige sinaasappel! 🍊', heights: [3, 14], perIsland: 6 },
  apple: { icon: '🍎', one: 'een appel', fills: 14, water: 8, amount: 1, cheer: 'Krak! Een lekkere knapperige appel! 🍎', heights: null, perIsland: 0 }, // only at the farms
  corn: { icon: '🌽', one: 'een maïskolf', fills: 18, water: 0, amount: 1, cheer: 'Knabbel knabbel, zoete maïs! 🌽', heights: null, perIsland: 0 }, // in the corn fields
};
