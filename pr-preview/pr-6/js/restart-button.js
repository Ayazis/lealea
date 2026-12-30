// "Opnieuw beginnen" on the start screen. Your saved game is lost then, so it
// asks once more before it does anything.
export function createRestartButton(button, saveGame) {
  let sure = false;
  button.hidden = false;
  button.addEventListener('click', (event) => {
    event.stopPropagation(); // this click must not start the game
    if (!sure) {
      sure = true;
      button.textContent = 'Zeker weten? Alles is dan weg! Klik nog een keer.';
      return;
    }
    saveGame.forget();
    location.reload();
  });
}
