// The tummy meter and the food in your bag.

const HUNGRY_EVERY = 6; // seconds per point of tummy
const FULL = 100;
const TOO_FULL_TO_EAT = 95;
const GROWL_BELOW = 25;
const CHICKEN_LEG_FILLS = 30;
const FISH_FILLS = 20;

export function createTummy(hud) {
  let tummy = 60, chickenLegs = 0, fishes = 0;
  let sinceHungry = 0;

  const show = () => hud.showFood({ tummy, chickenLegs, fishes });
  show();

  // chicken first; returns how much it fills
  function takeFood() {
    if (chickenLegs) { chickenLegs--; return CHICKEN_LEG_FILLS; }
    fishes--;
    return FISH_FILLS;
  }

  function getHungrier() {
    tummy = Math.max(0, tummy - 1);
    if (tummy < GROWL_BELOW && tummy % 8 === 0) hud.tell('Grrr... je buik knort!');
    show();
  }

  return {
    addChickenLeg() { chickenLegs++; show(); },
    addFish() { fishes++; show(); },
    eat() {
      if (!chickenLegs && !fishes) { hud.tell('Je hebt nog niks te eten. Zoek een kip of een vis!'); return; }
      if (tummy > TOO_FULL_TO_EAT) { hud.tell('Je buik zit helemaal vol!'); return; }
      tummy = Math.min(FULL, tummy + takeFood());
      // surprise: sometimes a very loud burp
      hud.tell(Math.random() < 0.25 ? 'BUUURP! 😳 Oeps, pardon!' : 'Mmm, smullen! 😋');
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
