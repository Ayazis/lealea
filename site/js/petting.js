// Petting your friends, and talking to the parrots.
import { rand } from './noise.js';

const PET_COOLDOWN = 4; // seconds before the same friend likes another stroke
const PET_JOY = 8;
const BORED_BELOW = 70; // the pet hint only shows when a stroke would cheer you up
const PARROT_PAUSE = 45; // seconds before the parrot hint shows again
const PURRS = ['Hihi, dat kriebelt!', 'Oooh, lekker!', 'Nog een keertje!', 'Je bent de liefste!'];
const isParrot = (animal) => animal.voice === 'parrot';

// `talkToParrot(parrot)` is what a parrot does when you talk to it (see parrot.js)
export function createPetting(animals, player, sound, needs, hud, talkToParrot) {
  const lastPet = new Map(); // animal -> time of its last stroke
  let now = 0;
  let lastTalk = -Infinity;
  const friend = () => animals.friendNear(player.pos);

  return {
    source: {
      prompt() {
        const animal = friend();
        if (!animal) return null;
        if (isParrot(animal)) return now - lastTalk > PARROT_PAUSE ? `praten met ${animal.name} 🦜` : null;
        const rested = now - (lastPet.get(animal) ?? -Infinity) >= PET_COOLDOWN;
        return rested && needs.level('fun') < BORED_BELOW ? `${animal.name} aaien 🤗` : null;
      },
      act() {
        const animal = friend();
        if (!animal) return;
        if (isParrot(animal)) { lastTalk = now; talkToParrot(animal); return; }
        if (now - (lastPet.get(animal) ?? -Infinity) < PET_COOLDOWN) { hud.tell(`${animal.name} vindt het nog steeds fijn! 💛`, 1.5); return; }
        lastPet.set(animal, now);
        animals.cheer(animal);
        animals.say(animal, PURRS[Math.floor(rand(0, PURRS.length))], 2.5);
        sound.say(animal.voice);
        needs.delight(PET_JOY);
      },
    },
    update(dt) { now += dt; },
  };
}
