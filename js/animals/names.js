// Every animal has a name. The ones with a story of their own get it in the zoo;
// all others pick one from this list, like "Varkentje Stip".

const KINDS = {
  monkey: 'Aapje', pig: 'Varkentje', frog: 'Kikker', flamingo: 'Flamingo', snail: 'Slak', crab: 'Krab', turtle: 'Schildpad', parrot: 'Papegaai',
  gull: 'Meeuw', butterfly: 'Vlinder', dolphin: 'Dolfijn', seal: 'Zeehond', bat: 'Vleermuis', cow: 'Koe', sheep: 'Schaap',
};
const NAMES = [
  'Stip', 'Bolle', 'Pluk', 'Flip', 'Snoes', 'Binkie', 'Toet', 'Dribbel', 'Moppie', 'Puk', 'Zazoe', 'Fluffie', 'Kruimel', 'Bonkie', 'Sproet', 'Loetje', 'Noedel', 'Pip', 'Wiebel', 'Zoef',
  'Babbel', 'Muis', 'Tummie', 'Koekie', 'Hopsa', 'Knuffel', 'Sjimmie', 'Bikkel', 'Pindakaas', 'Rozijn', 'Donder', 'Ukkie', 'Poffer', 'Spekkie', 'Frummel', 'Jip', 'Mazzel', 'Tijger', 'Vlekje', 'Wolkje',
  'Banjer', 'Drop', 'Sambal', 'Sterre', 'Tante Truus', 'Ome Joop', 'Meneer Snor', 'Prinses', 'Kapitein', 'Professor',
];
const HELLOS = ['Hoi {naam}! Ik heet {dier}!', 'Joepie, een vriendje!', 'Ik ben {dier}. Leuk dat je er bent!', '{dier} is mijn naam. Kom je vaker?', 'Hihi, hallo {naam}!'];

let given = Math.floor(Math.random() * NAMES.length);

// { name, hello } for an ordinary animal of this kind
export function pickName(kind) {
  const own = NAMES[given++ % NAMES.length];
  return { name: `${KINDS[kind]} ${own}`, hello: HELLOS[given % HELLOS.length].replace('{dier}', own) };
}
