// All texts and meters on the screen. The rest of the game says *what*
// happened; only this file knows which element shows it.
import { IS_TOUCH } from './device.js';
import { FRUITS } from './fruit/kinds.js';
import { createMessages, replay } from './hud/messages.js';

const HUNGRY_BELOW = 25;
const FOODS = [
  { key: 'chickenLegs', icon: '🍗' }, { key: 'fishes', icon: '🐟' }, { key: 'coconuts', icon: '🥥' },
  { key: 'roastedLegs', icon: '🍖' }, { key: 'roastedFishes', icon: '🍤' },
  ...Object.entries(FRUITS).map(([key, { icon }]) => ({ key, icon, onlyWhenFull: true })), // fruit only takes room when you have it
];

const KEY = IS_TOUCH
  ? { interact: 'Tik op 💛', build: 'Tik op 🔨', play: 'Tik op 🎮', down: '⤵️', eat: 'Tik op 🍗 om te eten!' }
  : { interact: 'Druk op E', build: 'Druk op B', play: 'Druk op G', down: 'Shift', eat: 'Druk op Q om te eten!' };

// messages are written for the keyboard; a touch screen has buttons instead
const TOUCH_BUTTONS = { E: '💛', B: '🔨', G: '🎮', V: '🪽', Q: '🍗', K: '🗺️', Z: '😴', P: '☂️' };
const TOUCH_WORDS = [
  [/([Dd])ruk op ([EBGVQKZP])(?![a-z])/g, (_, d, key) => `${d === 'D' ? 'T' : 't'}ik op ${TOUCH_BUTTONS[key]}`],
  [/\(([EBGVQKZP])\)/g, (_, key) => `(${TOUCH_BUTTONS[key]})`],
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
    row,
    show(level) {
      fill.style.width = `${level}%`;
      fill.style.background = level < LOW_NEED ? '#e2553d' : color;
    },
  };
}

// the food in your bag: one counter per kind, that bounces when it goes up
function createBag(bag) {
  const counters = FOODS.map(({ key, icon, onlyWhenFull }) => {
    const item = document.createElement('span');
    item.className = 'item';
    bag.append(item);
    return { key, icon, item, onlyWhenFull, value: null };
  });
  return (food) => {
    for (const counter of counters) {
      const value = food[counter.key] ?? 0;
      if (counter.value !== null && value > counter.value) replay(counter.item, 'bump');
      counter.value = value;
      counter.item.textContent = `${counter.icon} ${value}`;
      counter.item.classList.toggle('empty', value === 0);
      counter.item.hidden = Boolean(counter.onlyWhenFull) && value === 0;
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
  const dive = find('dive');
  const food = find('food');
  const tummyFill = find('tummy-fill');
  const showBag = createBag(find('bag'));
  const album = find('album');
  const wood = find('wood');
  const goal = find('goal');
  const dark = find('dark');
  const pace = find('pace');
  const bars = Object.fromEntries(NEEDS.map((need) => [need.key, createBar(find('needs'), need)]));
  for (const { row } of Object.values(bars)) row.hidden = true;
  const messages = createMessages({ message: find('message'), speech: find('speech'), party: find('party') }, { translate: forThisDevice, onCelebrate });
  const hints = { action: '', dive: '', play: '', build: '' }; // from most to least important
  const hintElements = { action: hint, dive, play: buildHint, build: buildHint };
  let hasDived = false; // the dive tip is only for the first time
  let lastTold = { text: '', age: Infinity };

  // only one hint at a time, and none while something is being said
  function applyHints() {
    const name = messages.quiet ? Object.keys(hints).find((key) => hints[key]) : null;
    for (const element of [hint, dive, buildHint]) element.hidden = element !== hintElements[name];
    if (name && hintElements[name].textContent !== hints[name]) hintElements[name].textContent = hints[name];
  }

  function setHint(name, text) {
    hints[name] = text;
    applyHints();
  }

  function tell(text, seconds = 2.5) {
    lastTold = { text, age: 0 };
    messages.tell(text, seconds);
    applyHints();
  }

  // something that can wait: only said when it is quiet; returns true if it was said
  function mention(text, seconds) {
    if (!messages.quiet) return false;
    tell(text, seconds);
    return true;
  }

  return {
    // a short message about what you just did; it stays long enough to read
    tell,
    mention,
    // true when nothing is being said
    get quiet() { return messages.quiet; },
    // a big banner for something really special
    celebrate(text) { messages.celebrate(text); applyHints(); },
    // what the last short message said, if it was said recently (the parrot repeats it)
    recentlyTold(seconds) { return lastTold.age < seconds ? lastTold.text : ''; },
    // the job you are working on; null = none
    showGoal(text) {
      const words = text ? forThisDevice(text) : '';
      if (goal.textContent !== words) goal.textContent = words;
      goal.hidden = !words;
    },
    // a longer text in a big box: riddles, secrets, what a parrot says; a list = one page after another
    speak(texts, seconds) { messages.speak(texts, seconds); applyHints(); },
    endSpeech(text) { messages.endSpeech(text); },
    // 0 = see-through, 1 = all black, with an optional text in the middle
    shade(opacity, text = '') {
      dark.style.opacity = opacity;
      dark.textContent = text;
    },
    // how fast the game runs; the normal speed (1) needs no sign
    showSpeed(speed) {
      pace.hidden = speed === 1;
      pace.textContent = `${speed > 1 ? '⏩' : '🐌'} ${String(speed).replace('.', ',')}×`;
    },
    // how many friends you have, and how many of those were secret
    showFriends(count, secrets = 0) {
      const words = `💛 Vriendjes: ${count}${secrets ? `   ⭐ ${secrets}` : ''}`;
      if (friends.textContent === words) return;
      friends.textContent = words;
      replay(friends, 'bump');
    },
    // what the action button does right now, if anything
    showHint(text) { setHint('action', text ? `${KEY.interact}: ${text}` : ''); },
    // what the building button would build right now, if anything
    showBuildHint(text) { setHint('build', text ? `${KEY.build}: ${text}` : ''); },
    showPlayHint(text) { setHint('play', text ? `${KEY.play}: ${text}` : ''); },
    // a meter shows up once it matters: hunger, sleep, fun or thirst
    revealNeed(key) {
      const row = key === 'hunger' ? find('tummy-row') : bars[key].row;
      if (!row.hidden) return;
      row.hidden = false;
      replay(row, 'appear');
    },
    // how full each meter is (0..100): sleep, fun and thirst
    showNeeds(levels) {
      for (const { key } of NEEDS) bars[key].show(levels[key]);
    },
    showWood(sticks, bricks, treasures) {
      wood.textContent = [`🪵 ${sticks}`, ...(bricks ? [`🧱 ${bricks}`] : []), ...treasures].join('  ');
    },
    showDiveHint({ swimming, under }) {
      hasDived ||= under;
      setHint('dive', swimming && !hasDived ? `🤿 Houd ${KEY.down} ingedrukt om te duiken` : '');
    },
    showFood({ tummy, ...bag }) {
      tummyFill.style.width = `${tummy}%`;
      food.classList.toggle('hungry', tummy < HUNGRY_BELOW);
      showBag(bag);
    },
    warnHungry(hasFood) {
      return mention(`Grrr... je buik knort! ${hasFood ? KEY.eat : 'Zoek iets te eten!'}`);
    },
    // the friends you made, and the ones still to find: [{ name, emoji, friend }]
    showAlbum(all) {
      album.parentElement.hidden = false;
      find('album-title').textContent = `💛 Jouw vriendjes: ${all.filter(({ friend }) => friend).length}`;
      // your friends first, then who is still to be found
      album.replaceChildren(...[...all].sort((a, b) => b.friend - a.friend).map(albumCard));
    },
    update(dt) {
      lastTold.age += dt;
      messages.update(dt);
      applyHints();
    },
  };
}
