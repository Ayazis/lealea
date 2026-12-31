// Teaches the game step by step. Things are explained only when they make sense: hungry? then you hear about food. Bored? Then about building.
// Each tip is told once, with a good pause in between.

const CHECK_SECONDS = 1;
const GAP_SECONDS = 60; // between two tips
const FIRST_TIP_AFTER = 20;
const FRIENDS_FOR_WINGS = 3;

// `when(state)` says when a tip is useful
const TIPS = [
  { id: 'hungry', when: (s) => s.hunger < 45,
    say: '🍗 Je krijgt honger! Zoek een kip, een vis of een kokosnoot.' },
  { id: 'thirsty', when: (s) => s.thirst < 50,
    say: '💧 Je krijgt dorst! Zoek een beekje en druk op E.' },
  { id: 'bored', when: (s) => s.fun < 55,
    say: '🎉 Tijd voor iets leuks! Bouw een zandkasteel op het strand (B).' },
  { id: 'balloon', when: () => true,
    say: '🎈 Zie je de grote rode ballon? Daar kun je een raket bouwen!' },
  { id: 'sticks', when: (s) => s.sticks > 0,
    say: '🪵 Met 8 takken bouw je een hutje tegen een boom (B).' },
  { id: 'boat', when: (s) => s.sticks > 0,
    say: '⛵ Op het strand ligt een kapot bootje. Kun jij het repareren?' },
  { id: 'bricks', when: (s) => s.bricks > 0,
    say: '🧱 Van bakstenen bouw je een echt huisje met een dak en een leeskamer (B).' },
  { id: 'diving', when: () => true,
    say: '🤿 Er staat een duikplank op het strand. Durf jij een bommetje te maken (G)?' },
  { id: 'hollow', when: (s) => !s.hollowTree,
    say: '🌳 Er staat hier ergens een oude boom met een gat erin. Wat zou erin zitten?' },
  { id: 'fire', when: (s) => s.fires > 0 && s.raw,
    say: '🔥 Loop met je eten naar het vuur en druk op E om te roosteren.' },
  { id: 'tired', when: (s) => s.sleep < 50 || s.night,
    say: '😴 Tijd om te slapen! Druk op Z.' },
  { id: 'wings', when: (s) => s.friends >= FRIENDS_FOR_WINGS,
    say: '🪽 Je hebt vleugels! Druk op V om te vliegen.' },
  { id: 'mainland', when: (s) => s.friends >= FRIENDS_FOR_WINGS,
    say: '🪧 Op het strand staat een wegwijzer. Aan de overkant is het vasteland, met een stad, boerderijen en Mc Smikkel! 🍔' },
  { id: 'map', when: (s) => s.hasMap,
    say: '🗺️ Een schatkaart! Druk op K om te kijken.' },
];

// `read()` gives the state the tips look at
export function createGuide(hud, read) {
  const told = new Set();
  let sinceCheck = 0;
  let sinceTip = GAP_SECONDS - FIRST_TIP_AFTER;

  return {
    save: () => [...told],
    load(ids) { ids.forEach((id) => told.add(id)); },
    update(dt, { busy }) {
      sinceCheck += dt;
      sinceTip += dt;
      if (sinceCheck < CHECK_SECONDS) return;
      sinceCheck = 0;
      const state = read();
      if (busy() || sinceTip < GAP_SECONDS) return;
      const tip = TIPS.find(({ id, when }) => !told.has(id) && when(state));
      if (!tip) return;
      told.add(tip.id);
      sinceTip = 0;
      hud.speak(tip.say);
    },
  };
}
