// Teaches the game step by step. Things are explained, and some things unlock,
// only when they make sense: hungry? then you hear about food. Bored? Then about building.
// Each tip is told once, and never more than one every few minutes... seconds.

const CHECK_SECONDS = 1;
const GAP_SECONDS = 25; // between two tips
const FIRST_TIP_AFTER = 20;
const SHOW_SECONDS = 9;
const FRIENDS_FOR_WINGS = 3;

// `when(state)` says when a tip is useful; `unlocks` opens a feature at that moment
const TIPS = [
  { id: 'hungry', when: (s) => s.hunger < 45,
    say: '🍗 Je buik knort! Vang een kip met je katapult (klik), een vis in het water, of schud kokosnoten uit een palm. Druk op Q om te eten.' },
  { id: 'thirsty', when: (s) => s.thirst < 50,
    say: '💧 Je krijgt dorst! Drink uit een beekje (druk op E) of eet een kokosnoot. Beekjes lopen van de heuvels naar zee.' },
  { id: 'bored', when: (s) => s.fun < 55, unlocks: 'build',
    say: '🎉 Plezier raakt op! Ga zwemmen, aai een vriendje (E) of bouw een zandkasteel op het strand (B)!' },
  { id: 'sticks', when: (s) => s.sticks > 0, unlocks: 'build',
    say: '🪵 Takken! Met 3 takken maak je een kampvuur (B). Met 8 takken bouw je een hutje tegen een boom.' },
  { id: 'fire', when: (s) => s.fires > 0 && s.raw,
    say: '🔥 Je hebt een kampvuur én eten! Loop naar het vuur en druk op E om te roosteren. Gebraden eten is lekkerder!' },
  { id: 'tired', when: (s) => s.sleep < 50 || s.night,
    say: '😴 Het is tijd om te slapen! Druk op Z. In een hutje of bij een kampvuur slaap je het lekkerst.' },
  { id: 'wings', when: (s) => s.friends >= FRIENDS_FOR_WINGS, unlocks: 'fly',
    say: '🪽 Wat veel vriendjes! Je hebt nu vleugels! Druk op V om te vliegen. Spatie = omhoog, Shift = omlaag.' },
  { id: 'adventure', when: (s) => s.friends >= 1,
    say: '🚀 Tip: vlakbij je strand is een raket-bouwplaats. En op het vasteland staat de hoogste berg van de wereld, met een touw! 🏔️' },
  { id: 'map', when: (s) => s.hasMap,
    say: '🗺️ Een schatkaart! Druk op K om hem te bekijken. Waar staat het rode kruis?' },
];
export const LOCKED_TEXT = {
  build: 'Bouwen kan nog niet. Als je je verveelt of takken vindt, leer je het!',
  fly: `Je vleugels zijn er nog niet. Word eerst vriendjes met ${FRIENDS_FOR_WINGS} dieren! 💛`,
};

// `read()` gives the state the tips look at
export function createGuide(hud, read) {
  const told = new Set();
  const unlocked = new Set();
  let sinceCheck = 0;
  let sinceTip = GAP_SECONDS - FIRST_TIP_AFTER;

  return {
    has: (feature) => unlocked.has(feature),
    update(dt, { busy }) {
      sinceCheck += dt;
      sinceTip += dt;
      if (sinceCheck < CHECK_SECONDS) return;
      sinceCheck = 0;
      const state = read();
      // unlocking does not wait for the gap between tips
      for (const tip of TIPS) if (tip.unlocks && tip.when(state)) unlocked.add(tip.unlocks);
      if (busy() || sinceTip < GAP_SECONDS) return;
      const tip = TIPS.find(({ id, when }) => !told.has(id) && when(state));
      if (!tip) return;
      told.add(tip.id);
      sinceTip = 0;
      hud.speak(tip.say, SHOW_SECONDS);
    },
  };
}
