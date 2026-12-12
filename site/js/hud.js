// All texts and meters on the screen. The rest of the game says *what*
// happened; only this file knows which element shows it.
import { IS_TOUCH } from './device.js';

const PARTY_MS = 7000;
const HUNGRY_BELOW = 25;

const KEY = IS_TOUCH
  ? { befriend: 'Tik op 💛', climb: 'Tik op 🌴', up: '⤴️', down: '⤵️', eat: '' }
  : { befriend: 'Druk op E', climb: 'Druk op C', up: 'Spatie', down: 'Shift', eat: '   (Q = eten)' };

export function createHud(root) {
  const find = (id) => root.querySelector(`#${id}`);
  const friends = find('friends');
  const hint = find('hint');
  const party = find('party');
  const dive = find('dive');
  const tummyFill = find('tummy-fill');
  const bag = find('bag');
  const message = find('message');
  let messageTime = 0;
  let partyTimer = null;

  return {
    // a short message that goes away by itself
    tell(text, seconds = 2.5) {
      message.textContent = text;
      message.hidden = false;
      messageTime = seconds;
    },
    // a big banner for something really special
    celebrate(text) {
      party.textContent = text;
      party.classList.add('show');
      clearTimeout(partyTimer);
      partyTimer = setTimeout(() => party.classList.remove('show'), PARTY_MS);
    },
    showFriends(count, total) {
      friends.textContent = `💛 Vriendjes: ${count} / ${total}`;
    },
    // name of the animal you can befriend right now, if any
    showBefriendHint(name) {
      hint.textContent = name ? `${KEY.befriend}: word vriendjes met ${name}` : '';
      hint.hidden = !name;
    },
    hintClimb() {
      this.tell(`🌴 ${KEY.climb} om in de palm te klimmen!`, 3);
    },
    showDiveHint({ swimming, under }) {
      dive.hidden = !swimming;
      dive.textContent = under
        ? `🫧 ${KEY.up} = omhoog · ${KEY.down} = omlaag`
        : `🤿 Houd ${KEY.down} ingedrukt om te duiken`;
    },
    showFood({ tummy, chickenLegs, fishes, coconuts }) {
      tummyFill.style.width = `${tummy}%`;
      tummyFill.style.background = tummy < HUNGRY_BELOW ? '#e2553d' : '#f2a01e';
      const anything = chickenLegs + fishes + coconuts > 0;
      bag.textContent = `🍗 ${chickenLegs}   🐟 ${fishes}   🥥 ${coconuts}${anything ? KEY.eat : ''}`;
    },
    update(dt) {
      if (messageTime <= 0) return;
      messageTime -= dt;
      if (messageTime <= 0) message.hidden = true;
    },
  };
}
