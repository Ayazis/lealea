// The tummy meter and the food in your bag.
import { FRUITS } from '../fruit/kinds.js';

const HUNGRY_EVERY = 18; // seconds per point of tummy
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
const WAKE_UP_TUMMY = 40;

// onEmpty() is called every hungry tick while the tummy is completely empty
export function createTummy(hud, sound, needs, onEmpty) {
  let tummy = 60, chickenLegs = 0, fishes = 0, coconuts = 0, roastedLegs = 0, roastedFishes = 0;
  let fruits = {}; // kind -> how many
  let sinceHungry = 0;
  let meals = 0;
  let started = false; // you do not get hungry before opa told about eating

  const show = () => hud.showFood({ tummy, chickenLegs, fishes, coconuts, roastedLegs, roastedFishes, ...fruits });
  show();

  // the filling food goes first; returns how much it fills and what to say
  function takeFood() {
    if (roastedLegs) { roastedLegs--; return { fills: ROASTED_LEG_FILLS, cheer: 'Mmm, een heerlijk gebraden kippenboutje! 😋' }; }
    if (roastedFishes) { roastedFishes--; return { fills: ROASTED_FISH_FILLS, cheer: 'Mmm, heerlijke gegrilde vis! 😋' }; }
    if (chickenLegs) { chickenLegs--; return { fills: CHICKEN_LEG_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    if (fishes) { fishes--; return { fills: FISH_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    const fruit = Object.keys(FRUITS).find((kind) => fruits[kind]);
    if (fruit) { fruits[fruit]--; needs.add('thirst', FRUITS[fruit].water); return FRUITS[fruit]; }
    coconuts--;
    needs.add('thirst', COCONUT_WATER);
    return { fills: COCONUT_FILLS, cheer: 'Slurp! Lekker kokoswater! 🥥' };
  }

  const fruitCount = () => Object.values(fruits).reduce((sum, count) => sum + count, 0);
  const hasFood = () => chickenLegs + fishes + coconuts + roastedLegs + roastedFishes + fruitCount() > 0;

  function getHungrier() {
    if (tummy === 0) { onEmpty(); return; }
    tummy--;
    if (tummy < GROWL_BELOW && tummy % 8 === 0) {
      if (hud.warnHungry(hasFood())) sound.play('growl');
    }
    show();
  }

  return {
    // from now on the tummy is on screen and you get hungry
    start() {
      started = true;
      hud.revealNeed('hunger');
    },
    save: () => ({ tummy, chickenLegs, fishes, coconuts, roastedLegs, roastedFishes, fruits, meals, started }),
    load(data) {
      ({ tummy, chickenLegs, fishes, coconuts, roastedLegs, roastedFishes, fruits = {}, meals, started } = data);
      if (started) hud.revealNeed('hunger');
      show();
    },
    addChickenLeg() { chickenLegs++; show(); },
    // a bite that does not come out of your bag
    snack(fills) { tummy = Math.min(FULL, tummy + fills); show(); },
    addFruit(kind, count) { fruits[kind] = (fruits[kind] ?? 0) + count; show(); },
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
    get meals() { return meals; },
    get full() { return tummy > TOO_FULL_TO_EAT; },
    // after fainting from hunger: a little bit full again, and a coconut as a present
    wakeUp() {
      tummy = Math.max(tummy, WAKE_UP_TUMMY);
      coconuts++;
      show();
    },
    get hasFood() { return hasFood(); },
    get hasRaw() { return chickenLegs + fishes > 0; },
    addCoconut(golden) { coconuts += golden ? GOLDEN_COCONUT_WORTH : 1; show(); },
    eat() {
      if (!hasFood()) {
        hud.tell('Je hebt nog niks te eten. Zoek een kip!');
        return;
      }
      if (tummy > TOO_FULL_TO_EAT) { hud.tell('Je buik zit helemaal vol!'); return; }
      const { fills, cheer } = takeFood();
      tummy = Math.min(FULL, tummy + fills);
      meals++;
      // surprise: sometimes a very loud burp
      const burps = Math.random() < 0.25;
      sound.play(burps ? 'burp' : 'eat');
      hud.tell(burps ? 'BUUURP! 😳 Oeps, pardon!' : cheer);
      show();
    },
    update(dt) {
      if (!started) return;
      sinceHungry += dt;
      if (sinceHungry <= HUNGRY_EVERY) return;
      sinceHungry = 0;
      getHungrier();
    },
  };
}
