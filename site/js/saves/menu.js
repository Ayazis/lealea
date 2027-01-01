// "Bewaarde spellen" on the start and pause screen: put a game aside, go on with
// another one, and save it as a file or open one.
import { withName } from '../name.js';
import { downloadGame, readGame } from './file.js';
import { friendsIn } from './library.js';

const DATE = new Intl.DateTimeFormat('nl', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const SURE_SECONDS = 4; // to press "weg" a second time

function button(text, title, act) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = text;
  element.title = title;
  element.addEventListener('click', act);
  return element;
}

export function createSavesMenu(panel, { button: opener, library, saveGame }) {
  const find = (name) => panel.querySelector(`.${name}`);
  const list = find('games'), message = find('message'), nameField = find('game-name'), fileField = find('file');
  const say = (text) => { message.textContent = text; };

  function goOnWith({ name, data }) {
    const current = saveGame.current();
    if (current && !library.backUp(current)) {
      say('😕 Er is geen plek meer. Gooi eerst een oud spel weg.');
      return;
    }
    say(`⏳ "${name}" laden...`);
    if (saveGame.replace(data)) location.reload();
    else say('😕 Dat lukt niet: je browser wil niets onthouden.');
  }

  function removeButton(game) {
    let sure = false;
    const element = button('🗑️', 'Weggooien', () => {
      if (sure) { library.remove(game.id); show(); return; }
      sure = true;
      element.textContent = 'Echt weg?';
      setTimeout(() => { sure = false; element.textContent = '🗑️'; }, SURE_SECONDS * 1000);
    });
    return element;
  }

  function row(game) {
    const element = document.createElement('div');
    element.className = 'game';
    const words = document.createElement('div');
    words.className = 'words';
    const title = document.createElement('b'), details = document.createElement('small');
    title.textContent = `${game.backup ? '↩️' : '💾'} ${game.name}`;
    details.textContent = `${DATE.format(game.at)} · 💛 ${friendsIn(game.data)}`;
    words.append(title, details);
    element.append(words, button('▶️ Speel', 'Met dit spel verder spelen', () => goOnWith(game)), button('⬇️', 'Opslaan als bestand', () => downloadGame(game)), removeButton(game));
    return element;
  }

  function show() {
    const games = library.list();
    list.replaceChildren(...games.map(row));
    find('nothing').hidden = games.length > 0;
    find('now').hidden = !saveGame.current();
  }

  function keep() {
    const name = nameField.value.trim() || withName('Spel van {naam}');
    if (library.add(name, saveGame.current())) say(`✅ "${name}" is bewaard!`);
    else say('😕 Er is geen plek meer. Gooi eerst een oud spel weg.');
    nameField.value = '';
    show();
  }

  async function open() {
    const [file] = fileField.files;
    fileField.value = ''; // so you can choose the same file again
    if (!file) return;
    const game = await readGame(file);
    if (!game) { say('😕 Dat is geen spel van EilandenWorld.'); return; }
    if (library.add(game.name, game.data, { at: game.at })) say(`✅ "${game.name}" staat in de lijst. Druk op ▶️ Speel!`);
    else say('😕 Er is geen plek meer. Gooi eerst een oud spel weg.');
    show();
  }

  panel.addEventListener('click', (event) => event.stopPropagation()); // these clicks must not start the game
  for (const type of ['keydown', 'keyup']) panel.addEventListener(type, (event) => event.stopPropagation());
  find('keep').addEventListener('click', keep);
  nameField.addEventListener('keydown', (event) => { if (event.key === 'Enter') keep(); });
  find('download').addEventListener('click', () => downloadGame({ name: withName('Spel van {naam}'), at: Date.now(), data: saveGame.current() }));
  find('open').addEventListener('click', () => fileField.click());
  fileField.addEventListener('change', open);
  opener.addEventListener('click', (event) => {
    event.stopPropagation();
    panel.hidden = !panel.hidden;
    say('');
    if (!panel.hidden) show();
  });
}
