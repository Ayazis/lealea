// The building menu: press B (or 🔨), then pick what to build with 1, 2, 3 or a tap.
// Things you cannot build right now are greyed out and say what is missing.

// options: [{ label, cost, missing, can(), build() }]
export function createBuildMenu(element, options, hud) {
  const rows = options.map((option, index) => {
    const row = document.createElement('div');
    row.className = 'choice';
    row.addEventListener('click', (event) => { event.stopPropagation(); choose(index); });
    element.append(row);
    return row;
  });
  const title = document.createElement('b');
  title.textContent = '🔨 Wat wil je bouwen?';
  element.prepend(title);

  function refresh() {
    options.forEach((option, index) => {
      const possible = option.can();
      rows[index].classList.toggle('off', !possible);
      rows[index].textContent = `${index + 1}. ${option.label}  (${option.cost})${possible ? '' : ` – ${option.missing}`}`;
    });
  }

  function close() { element.hidden = true; }

  function choose(index) {
    if (element.hidden || !options[index]) return;
    if (!options[index].can()) { hud.tell(options[index].missing, 3); return; }
    close();
    options[index].build();
  }

  return {
    get open() { return !element.hidden; },
    toggle() {
      element.hidden = !element.hidden;
      if (!element.hidden) refresh();
    },
    choose,
    options,
    update() { if (!element.hidden) refresh(); },
  };
}
