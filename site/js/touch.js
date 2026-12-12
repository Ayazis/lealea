// Phone and tablet controls: a walking stick on the left, drag anywhere else to
// look around, and big round buttons for everything the keyboard does.

export const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

const STICK_REACH = 55; // pixels from the middle of the stick to full speed
const RUN_PUSH = 0.95; // push the stick all the way to run
const LOOK_SPEED = 0.005; // radians per pixel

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

export function createTouchControls(root, lookArea, { player, animals, hunting, pause }) {
  const stick = root.querySelector('#stick');
  const knob = stick.firstElementChild;

  function push(e) {
    const box = stick.getBoundingClientRect();
    let x = (e.clientX - box.left - box.width / 2) / STICK_REACH;
    let y = (e.clientY - box.top - box.height / 2) / STICK_REACH;
    const length = Math.max(1, Math.hypot(x, y));
    x /= length; y /= length;
    knob.style.transform = `translate(${x * STICK_REACH}px, ${y * STICK_REACH}px)`;
    player.stick = { fwd: -y, side: x, run: Math.hypot(x, y) > RUN_PUSH };
  }
  function release() {
    knob.style.transform = '';
    player.stick = null;
  }
  drag(stick, { start: push, move: push, end: release });
  drag(lookArea, { move: (e, dx, dy) => player.look(dx * LOOK_SPEED, dy * LOOK_SPEED) });

  const button = (id, down, up) => drag(root.querySelector(id), { start: down, end: up });
  const hold = (id, code) => button(id, () => player.keys.add(code), () => player.keys.delete(code));
  hold('#jump', 'Space');
  hold('#dive-button', 'ShiftLeft');
  button('#action', hunting.click);
  button('#eat', hunting.eat);
  button('#sling', hunting.toggle);
  button('#befriend', animals.interact);
  button('#pause', pause);

  const diveButton = root.querySelector('#dive-button');
  const befriendButton = root.querySelector('#befriend');
  return {
    update() {
      diveButton.hidden = !player.swimming;
      befriendButton.hidden = !animals.near;
    },
    release() {
      release();
      player.keys.clear();
    },
  };
}
