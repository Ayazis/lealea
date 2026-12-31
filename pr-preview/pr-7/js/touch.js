// Phone and tablet controls: a walking stick on the left, drag anywhere else to
// look around (tap = use your hands), and big round buttons for everything the keyboard does.

const STICK_REACH = 55; // pixels from the middle of the stick to full speed
const RUN_PUSH = 0.95; // push the stick all the way to run
const LOOK_SPEED = 0.0038; // radians per pixel
const TAP_MAX_MOVE = 12; // pixels: a finger that moves less than this and lifts quickly is a tap
const TAP_MAX_MS = 300;

// follow one finger from the moment it touches `el`
function drag(el, { start, move, end }) {
  let finger = null, x = 0, y = 0;
  el.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    el.setPointerCapture(finger);
    x = e.clientX; y = e.clientY;
    start?.(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    move?.(e, e.clientX - x, e.clientY - y);
    x = e.clientX; y = e.clientY;
  });
  const stop = (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    end?.();
  };
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
}

export function createTouchControls(root, lookArea, controls, { look, useHands, eat, toggleSling, befriend, build, play, toggleFly, toggleMap, sleep, toggleUmbrella, save, pause, toggleSound }) {
  const find = (id) => root.querySelector(`#${id}`);
  const stick = find('stick');
  const knob = stick.firstElementChild;
  const diveButton = find('dive-button');
  const befriendButton = find('befriend');
  const buildButton = find('build');
  const playButton = find('play');
  const mapButton = find('map-button');
  const sleepButton = find('sleep-button');
  const umbrellaButton = find('umbrella');

  function pushStick(e) {
    const box = stick.getBoundingClientRect();
    let x = (e.clientX - box.left - box.width / 2) / STICK_REACH;
    let y = (e.clientY - box.top - box.height / 2) / STICK_REACH;
    const length = Math.max(1, Math.hypot(x, y));
    x /= length; y /= length;
    knob.style.transform = `translate(${x * STICK_REACH}px, ${y * STICK_REACH}px)`;
    controls.setStick({ forward: -y, side: x, run: Math.hypot(x, y) > RUN_PUSH });
  }
  function releaseStick() {
    knob.style.transform = '';
    controls.setStick(null);
  }
  drag(stick, { start: pushStick, move: pushStick, end: releaseStick });
  // dragging looks around; a quick tap is the "click" of the mouse
  let tap = null;
  drag(lookArea, {
    start: () => { tap = { moved: 0, since: performance.now() }; },
    move: (e, dx, dy) => {
      tap.moved += Math.hypot(dx, dy);
      look(dx * LOOK_SPEED, dy * LOOK_SPEED);
    },
    end: () => {
      if (tap.moved < TAP_MAX_MOVE && performance.now() - tap.since < TAP_MAX_MS) useHands();
    },
  });

  const button = (id, down, up) => drag(find(id), { start: down, end: up });
  const holdButton = (id, action) => button(id, () => controls.hold(id, action), () => controls.letGo(id));
  holdButton('jump', 'up');
  holdButton('dive-button', 'down');
  button('eat', eat);
  button('sling', toggleSling);
  button('befriend', befriend);
  button('build', build);
  button('play', play);
  button('fly', toggleFly);
  button('sleep-button', sleep);
  button('map-button', toggleMap);
  button('umbrella', toggleUmbrella);
  button('pause', pause);
  button('sound', toggleSound);
  button('save', save);

  return {
    show() { root.hidden = false; },
    hide() {
      root.hidden = true;
      releaseStick();
      controls.letGoAll();
    },
    // only show the buttons that do something right now
    update({ canDive, canBefriend, canBuild, canPlay, hasMap, canSleep, canUmbrella }) {
      diveButton.hidden = !canDive;
      befriendButton.hidden = !canBefriend;
      buildButton.hidden = !canBuild;
      playButton.hidden = !canPlay;
      mapButton.hidden = !hasMap;
      sleepButton.hidden = !canSleep;
      umbrellaButton.hidden = !canUmbrella;
    },
  };
}
