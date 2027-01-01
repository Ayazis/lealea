// "Opnieuw beginnen" on the start screen. It asks once more before it does
// anything, and your old game goes to the saved games.
export function createRestartButton(button, { library, saveGame }) {
  let sure = false;
  button.hidden = false;
  button.addEventListener('click', (event) => {
    event.stopPropagation(); // this click must not start the game
    if (!sure) {
      sure = true;
      button.textContent = 'Zeker weten? Klik nog een keer. (Je oude spel vind je terug bij 📂)';
      return;
    }
    const current = saveGame.current();
    if (current && !library.backUp(current)) {
      button.textContent = '😕 Geen plek meer om je spel te bewaren. Gooi eerst een oud spel weg bij 📂.';
      sure = false;
      return;
    }
    saveGame.forget();
    location.reload();
  });
}
