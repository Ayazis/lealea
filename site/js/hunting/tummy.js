// The tummy meter and the food in your bag.

const HUNGRY_EVERY = 6; // seconds per point of tummy
const FULL = 100;
const TOO_FULL_TO_EAT = 95;
const GROWL_BELOW = 25;
const CHICKEN_LEG_FILLS = 30;
const FISH_FILLS = 20;
const COCONUT_FILLS = 12;
const GOLDEN_COCONUT_WORTH = 3; // in normal coconuts
const WAKE_UP_TUMMY = 40;

// onEmpty() is called every hungry tick while the tummy is completely empty
export function createTummy(hud, sound, onEmpty) {
  let tummy = 60, chickenLegs = 0, fishes = 0, coconuts = 0;
  let sinceHungry = 0;

  const show = () => hud.showFood({ tummy, chickenLegs, fishes, coconuts });
  show();

  // the filling food goes first; returns how much it fills and what to say
  function takeFood() {
    if (chickenLegs) { chickenLegs--; return { fills: CHICKEN_LEG_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    if (fishes) { fishes--; return { fills: FISH_FILLS, cheer: 'Mmm, smullen! 😋' }; }
    coconuts--;
    return { fills: COCONUT_FILLS, cheer: 'Slurp! Lekker kokoswater! 🥥' };
  }

  const hasFood = () => chickenLegs + fishes + coconuts > 0;

  function getHungrier() {
    if (tummy === 0) { onEmpty(); return; }
    tummy--;
    if (tummy < GROWL_BELOW && tummy % 8 === 0) {
      sound.play('growl');
      hud.warnHungry(hasFood());
    }
    show();
  }

  return {
    addChickenLeg() { chickenLegs++; show(); },
    addFish() { fishes++; show(); },
    addCoconut(golden) { coconuts += golden ? GOLDEN_COCONUT_WORTH : 1; show(); },
    eat() {
      if (!hasFood()) {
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
    wakeUp() {
      tummy = Math.max(tummy, WAKE_UP_TUMMY);
      coconuts++;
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
