// The start screen, which is also the pause screen.
import { IS_TOUCH } from './device.js';

const TAP = IS_TOUCH ? 'Tik' : 'Klik';

// onPlayingChange(playing) is called when the game starts, pauses or goes on;
// `saved`: there is a saved game to go on with
export function createStartScreen(overlay, canvas, onPlayingChange, { saved }) {
  const go = overlay.querySelector('.go');
  let playing = false;
  go.textContent = saved ? `${TAP} om verder te spelen` : `${TAP} om te beginnen`;

  function setPlaying(value) {
    playing = value;
    overlay.classList.toggle('hidden', playing);
    if (!playing) go.textContent = `${TAP} om verder te spelen`;
    onPlayingChange(playing);
  }

  // phones have no pointer lock: there the start screen simply goes away
  function play() {
    if (overlay.classList.contains('loading')) return; // the world is not ready yet
    if (!IS_TOUCH) { canvas.requestPointerLock(); return; }
    document.documentElement.requestFullscreen?.().catch(() => {}); // fine if the browser says no
    setPlaying(true);
  }
  const pause = () => setPlaying(false);

  overlay.addEventListener('click', play);
  if (IS_TOUCH) document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
  document.addEventListener('pointerlockchange', () => setPlaying(document.pointerLockElement === canvas));

  return { play, pause, get playing() { return playing; } };
}
