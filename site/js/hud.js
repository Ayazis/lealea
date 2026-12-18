// All texts and meters on the screen. The rest of the game says *what*
// happened; only this file knows which element shows it.
import { IS_TOUCH } from './device.js';

const PARTY_MS = 7000;
const HUNGRY_BELOW = 25;
const FOODS = ['chickenLegs', 'fishes', 'coconuts'];
const FOOD_ICONS = { chickenLegs: '🍗', fishes: '🐟', coconuts: '🥥' };

const KEY = IS_TOUCH
  ? { befriend: 'Tik op 💛', up: '⤴️', down: '⤵️', eat: 'Tik op 🍗 om te eten!' }
  : { befriend: 'Druk op E', up: 'Spatie', down: 'Shift', eat: 'Druk op Q om te eten!' };

// restart a CSS animation, even if it is still running
function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

function createBag(bag) {
  const counts = {};
  for (const food of FOODS) {
    const item = document.createElement('span');
    item.className = 'item';
    bag.append(item);
    counts[food] = { item, value: null };
  }
  return (food) => {
    for (const name of FOODS) {
      const count = counts[name];
      if (count.value !== null && food[name] > count.value) replay(count.item, 'bump');
      count.value = food[name];
      count.item.textContent = `${FOOD_ICONS[name]} ${food[name]}`;
      count.item.classList.toggle('empty', food[name] === 0);
    }
  };
}

export function createHud(root, onCelebrate) {
  const find = (id) => root.querySelector(`#${id}`);
  const friends = find('friends');
  const hint = find('hint');
  const party = find('party');
  const dive = find('dive');
  const food = find('food');
  const tummyFill = find('tummy-fill');
  const message = find('message');
  const crosshair = find('crosshair');
  const aimLabel = find('aim');
  const dream = find('dream');
  const album = find('album');
  const showBag = createBag(find('bag'));
  let messageTime = 0;
  let partyTimer = null;
  let aimShown = null;

  return {
    // a short message that goes away by itself
    tell(text, seconds = 2.5) {
      message.textContent = text;
      message.hidden = false;
      replay(message, 'pop');
      messageTime = seconds;
    },
    // a big banner for something really special
    celebrate(text) {
      onCelebrate();
      party.textContent = text;
      party.classList.add('show');
      clearTimeout(partyTimer);
      partyTimer = setTimeout(() => party.classList.remove('show'), PARTY_MS);
    },
    showFriends(count, total) {
      friends.textContent = `💛 Vriendjes: ${count} / ${total}`;
      replay(friends, 'bump');
    },
    // name of the animal you can befriend right now, if any
    showBefriendHint(name) {
      hint.textContent = name ? `${KEY.befriend}: word vriendjes met ${name}` : '';
      hint.hidden = !name;
    },
    showDiveHint({ swimming, under }) {
      dive.hidden = !swimming;
      dive.textContent = under
        ? `🫧 ${KEY.up} = omhoog · ${KEY.down} = omlaag`
        : `🤿 Houd ${KEY.down} ingedrukt om te duiken`;
    },
    showFood({ tummy, ...bag }) {
      tummyFill.style.width = `${tummy}%`;
      food.classList.toggle('hungry', tummy < HUNGRY_BELOW);
      showBag(bag);
    },
    warnHungry(hasFood) {
      this.tell(`Grrr... je buik knort! ${hasFood ? KEY.eat : 'Zoek een kip, een vis of een kokosnoot!'}`, 4);
    },
    // what a click does right now: { icon, text }, or null for nothing special
    showAim(aim) {
      if (aim === aimShown) return;
      aimShown = aim;
      crosshair.classList.toggle('active', Boolean(aim));
      aimLabel.hidden = !aim;
      if (aim) aimLabel.textContent = `${aim.icon} ${aim.text}`;
    },
    // a dark, dreamy screen while you sleep; null wakes you up
    dream(html) {
      if (html) dream.innerHTML = html;
      dream.classList.toggle('show', Boolean(html));
    },
    // the friends you made, and the ones still to find: [{ name, emoji, friend }]
    showAlbum(animals) {
      album.parentElement.hidden = false;
      album.replaceChildren(...animals.map(({ name, emoji, friend }) => {
        const card = document.createElement('div');
        card.className = friend ? 'card friend' : 'card';
        const picture = document.createElement('span');
        picture.className = 'emoji';
        picture.textContent = emoji;
        card.append(picture, friend ? name : '???');
        return card;
      }));
    },
    update(dt) {
      if (messageTime <= 0) return;
      messageTime -= dt;
      if (messageTime <= 0) message.hidden = true;
    },
  };
}
