// The player's name, typed on the start screen and remembered in a cookie.

const COOKIE = 'naam';
const ONE_YEAR = 60 * 60 * 24 * 365;

function load() {
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
  if (!match) return '';
  try { return decodeURIComponent(match[1]); } catch { return ''; }
}

let name = load();

// puts the name where a text says {naam}
export const withName = (text) => text.replaceAll('{naam}', name || 'vriendje');

// the other way round: takes the name out again (whole words only)
export function withoutName(text) {
  if (!name) return text;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(?<!\\p{L})${escaped}(?!\\p{L})`, 'giu'), 'vriendje');
}

export function setupNameField(input, greeting, onEnter) {
  const greet = () => { greeting.textContent = `Hallo ${name || 'ontdekker'}! Zullen we samen het eiland gaan ontdekken?!`; };
  input.value = name;
  greet();

  input.addEventListener('input', () => {
    name = input.value.trim();
    // an empty name removes the cookie again
    document.cookie = `${COOKIE}=${encodeURIComponent(name)}; max-age=${name ? ONE_YEAR : 0}; SameSite=Lax`;
    greet();
  });
  // clicking in the box must not start the game
  input.addEventListener('click', (e) => e.stopPropagation());
  // typing must not walk, jump or befriend
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { input.blur(); onEnter(); }
  });
}
