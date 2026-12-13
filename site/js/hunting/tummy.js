// The tummy meter and the food in your bag.

const HUNGRY_EVERY = 6; // seconds per point of tummy
const FULL = 100;
const TOO_FULL_TO_EAT = 95;
const GROWL_BELOW = 25;
const CHICKEN_LEG_FILLS = 30;
const FISH_FILLS = 20;
const COCONUT_FILLS = 12;
const ROASTED_LEG_FILLS = 50;
const ROASTED_FISH_FILLS = 35;
const COCONUT_WATER = 25; // the coconut milk is good against thirst too
const GOLDEN_COCONUT_WORTH = 3; // in normal coconuts

export function createTummy(hud, sound, needs) {
  let tummy = 60, chickenLegs = 0, fishes = 0, coconuts = 0, roastedLegs = 0, roastedFishes = 0;
  let sinceHungry = 0;

  const show = () => hud.showFood({ tummy, chickenLegs, fishes, coconuts, roastedLegs, roastedFishes });
  show();

  // the filling food goes first; returns how much it fills and what to say
  function takeFood() {
    if (roastedLegs) { roastedLegs--; return { fills: ROASTED_LEG_FILLS, cheer: 'Mmm, een heerlijk gebraden kippenboutje! 😋' }; }
    if (roastedFishes) { roastedFishes--; return { fills: ROASTED_FISH_FILLS, cheer: 'Mmm, heerlijke gegrilde vis! 😋' }; }
    if (chickenLegs) { chickenLegs--; return { fills: CHICKEN_LEG_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    if (fishes) { fishes--; return { fills: FISH_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    coconuts--;
    needs.add('thirst', COCONUT_WATER);
    return { fills: COCONUT_FILLS, cheer: 'Slurp! Lekker kokoswater! 🥥' };
  }

  function getHungrier() {
    tummy = Math.max(0, tummy - 1);
    if (tummy < GROWL_BELOW && tummy % 8 === 0) {
      sound.play('growl');
      hud.tell('Grrr... je buik knort!');
    }
    show();
  }

  return {
    addChickenLeg() { chickenLegs++; show(); },
    addFish() { fishes++; show(); },
    // raw food that can go on the fire: a drumstick first, then a fish; null if there is none
    takeRaw() {
      const kind = chickenLegs ? 'leg' : fishes ? 'fish' : null;
      if (kind === 'leg') chickenLegs--; else if (kind === 'fish') fishes--;
      show();
      return kind;
    },
    addRoasted(kind) {
      if (kind === 'leg') roastedLegs++; else roastedFishes++;
      show();
    },
    get level() { return tummy; },
    get hasRaw() { return chickenLegs + fishes > 0; },
    addCoconut(golden) { coconuts += golden ? GOLDEN_COCONUT_WORTH : 1; show(); },
    eat() {
      if (!chickenLegs && !fishes && !coconuts && !roastedLegs && !roastedFishes) {
        hud.tell('Je hebt nog niks te eten. Zoek een kip, een vis of een kokosnoot!');
        return;
      }
      if (tummy > TOO_FULL_TO_EAT) { hud.tell('Je buik zit helemaal vol!'); return; }
      const { fills, cheer } = takeFood();
      tummy = Math.min(FULL, tummy + fills);
      // surprise: sometimes a very loud burp
      const burps = Math.random() < 0.25;
      sound.play(burps ? 'burp' : 'eat');
      hud.tell(burps ? 'BUUURP! 😳 Oeps, pardon!' : cheer);
      show();
    },
    update(dt) {
      sinceHungry += dt;
      if (sinceHungry <= HUNGRY_EVERY) return;
      sinceHungry = 0;
      getHungrier();
    },
  };
}
