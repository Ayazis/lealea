// The loading screen. Building the world takes a while; it is done in small bits
// with a breath in between, so you can already type your name.

const BUSY = 30; // milliseconds of work after which the browser gets a turn
let lastBreath = performance.now();

const nextTurn = () => new Promise((done) => { setTimeout(done, 0); });

// call this often during heavy work: now and then it lets the browser react to you
export async function breathe() {
  if (performance.now() - lastBreath < BUSY) return;
  await nextTurn();
  lastBreath = performance.now();
}

export function createLoading(element, overlay) {
  const bar = element.querySelector('.bar div');
  const words = element.querySelector('span');
  return {
    // `share`: 0..1, how far we are
    async show(share, text) {
      bar.style.width = `${Math.round(share * 100)}%`;
      words.textContent = text;
      await nextTurn();
      lastBreath = performance.now();
    },
    done() { overlay.classList.remove('loading'); },
    failed() {
      words.textContent = '😕 Oei, het laden lukt niet. Klik hier om het nog eens te proberen.';
      element.addEventListener('click', () => location.reload());
    },
  };
}
