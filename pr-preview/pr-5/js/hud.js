// All texts and meters on the screen. The rest of the game says *what*
// happened; only this file knows which element shows it.
import { IS_TOUCH } from './device.js';

const PARTY_MS = 7000;
const HUNGRY_BELOW = 25;
const FOODS = [
  { key: 'chickenLegs', icon: '🍗' }, { key: 'fishes', icon: '🐟' }, { key: 'coconuts', icon: '🥥' },
  { key: 'roastedLegs', icon: '🍖' }, { key: 'roastedFishes', icon: '🍤' },
];

const KEY = IS_TOUCH
  ? { interact: 'Tik op 💛', build: 'Tik op 🔨', play: 'Tik op 🎮', up: '⤴️', down: '⤵️', eat: 'Tik op 🍗 om te eten!' }
  : { interact: 'Druk op E', build: 'Druk op B', play: 'Druk op G', up: 'Spatie', down: 'Shift', eat: 'Druk op Q om te eten!' };

// messages are written for the keyboard; a touch screen has buttons instead
const TOUCH_BUTTONS = { E: '💛', B: '🔨', G: '🎮', V: '🪽', Q: '🍗', K: '🗺️', Z: '😴' };
const TOUCH_WORDS = [
  [/([Dd])ruk op ([EBGVQKZ])(?![a-z])/g, (_, d, key) => `${d === 'D' ? 'T' : 't'}ik op ${TOUCH_BUTTONS[key]}`],
  [/\(([EBGVQKZ])\)/g, (_, key) => `(${TOUCH_BUTTONS[key]})`],
  [/\(klik\)/g, '(tik)'],
  [/Spatie/g, '⤴️'],
  [/Shift/g, '⤵️'],
  [/V = landen/g, '🪽 = landen'],
];
const forThisDevice = (text) => (IS_TOUCH ? TOUCH_WORDS.reduce((words, [pattern, by]) => words.replace(pattern, by), text) : text);

const NEEDS = [
  { key: 'sleep', label: '😴 Slaap', color: '#7b6fd6' },
  { key: 'fun', label: '🎉 Plezier', color: '#e86aa6' },
  { key: 'thirst', label: '💧 Dorst', color: '#2fa8e0' },
];
const LOW_NEED = 25;

// one meter: a label and a coloured bar that turns red when nearly empty
function createBar(parent, { label, color }) {
  const row = document.createElement('div');
  row.className = 'need';
  row.textContent = label;
  const track = document.createElement('div');
  track.className = 'track';
  const fill = document.createElement('div');
  track.append(fill);
  row.append(track);
  parent.append(row);
  return {
    show(level) {
      fill.style.width = `${level}%`;
      fill.style.background = level < LOW_NEED ? '#e2553d' : color;
    },
  };
}

// restart a CSS animation, even if it is still running
function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

// the food in your bag: one counter per kind, that bounces when it goes up
function createBag(bag) {
  const counters = FOODS.map(({ key, icon }) => {
    const item = document.createElement('span');
    item.className = 'item';
    bag.append(item);
    return { key, icon, item, value: null };
  });
  return (food) => {
    for (const counter of counters) {
      const value = food[counter.key];
      if (counter.value !== null && value > counter.value) replay(counter.item, 'bump');
      counter.value = value;
      counter.item.textContent = `${counter.icon} ${value}`;
      counter.item.classList.toggle('empty', value === 0);
    }
  };
}

// one card in the friends album: a found friend, or ??? for one still to find
function albumCard({ name, emoji, friend }) {
  const card = document.createElement('div');
  card.className = friend ? 'card friend' : 'card';
  const picture = document.createElement('span');
  picture.className = 'emoji';
  picture.textContent = emoji;
  card.append(picture, friend ? name : '???');
  return card;
}

export function createHud(root, onCelebrate) {
  const find = (id) => root.querySelector(`#${id}`);
  const friends = find('friends');
  const hint = find('hint');
  const buildHint = find('build-hint');
  const party = find('party');
  const dive = find('dive');
  const food = find('food');
  const tummyFill = find('tummy-fill');
  const showBag = createBag(find('bag'));
  const album = find('album');
  const message = find('message');
  const wood = find('wood');
  const speech = find('speech');
  const goal = find('goal');
  const dark = find('dark');
  const bars = Object.fromEntries(NEEDS.map((need) => [need.key, createBar(find('needs'), need)]));
  const secondary = { build: null, play: null }; // the second kind of hint: building, or playing
  let hasDived = false; // the dive tip is only for the first time
  let messageTime = 0;
  let speechTime = 0;
  let lastTold = { text: '', age: Infinity };
  let partyTimer = null;

  // only one hint at a time: the action hint wins, and no hint while a message is up
  function applyBuildHint() {
    const kind = ['play', 'build'].find((name) => secondary[name]);
    const show = kind && hint.hidden && message.hidden;
    buildHint.textContent = show ? `${KEY[kind]}: ${secondary[kind]}` : '';
    buildHint.hidden = !show;
  }

  return {
    // a short message that goes away by itself
    tell(text, seconds = 2.5) {
      lastTold = { text, age: 0 };
      message.textContent = forThisDevice(text);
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
    // what the last short message said, if it was said recently (the parrot repeats it)
    recentlyTold(seconds) { return lastTold.age < seconds ? lastTold.text : ''; },
    // the job you are working on; null = none
    showGoal(text) {
      const words = text ? forThisDevice(text) : '';
      if (goal.textContent !== words) goal.textContent = words;
      goal.hidden = !words;
    },
    // a longer text in a big box: riddles, secrets, what a parrot says
    speak(text, seconds = 7) {
      speech.textContent = forThisDevice(text);
      speech.hidden = false;
      speechTime = seconds;
    },
    // 0 = see-through, 1 = all black, with an optional text in the middle
    shade(opacity, text = '') {
      dark.style.opacity = opacity;
      dark.textContent = text;
    },
    showFriends(count, total, secrets = 0) {
      friends.textContent = `💛 Vriendjes: ${count} / ${total}${secrets ? `   ⭐ ${secrets}` : ''}`;
      replay(friends, 'bump');
    },
    // what the action button does right now, if anything
    showHint(text) {
      hint.textContent = text ? `${KEY.interact}: ${text}` : '';
      hint.hidden = !text;
      applyBuildHint();
    },
    // what the building button would build right now, if anything
    showBuildHint(text) {
      secondary.build = text;
      applyBuildHint();
    },
    showPlayHint(text) {
      secondary.play = text;
      applyBuildHint();
    },
    // how full each meter is (0..100): sleep, fun and thirst
    showNeeds(levels) {
      for (const { key } of NEEDS) bars[key].show(levels[key]);
    },
    showWood(sticks) {
      wood.textContent = `🪵 ${sticks}`;
    },
    showDiveHint({ swimming, under }) {
      hasDived ||= under;
      dive.hidden = !swimming || hasDived;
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
    // the friends you made, and the ones still to find: [{ name, emoji, friend }]
    showAlbum(animals) {
      album.parentElement.hidden = false;
      album.replaceChildren(...animals.map(albumCard));
    },
    update(dt) {
      lastTold.age += dt;
      applyBuildHint();
      if (messageTime > 0) {
        messageTime -= dt;
        if (messageTime <= 0) message.hidden = true;
      }
      // a longer text waits until the big banner is gone
      if (speechTime > 0) {
        const banner = party.classList.contains('show');
        if (!banner) speechTime -= dt;
        speech.hidden = banner || speechTime <= 0;
      }
    },
  };
}
