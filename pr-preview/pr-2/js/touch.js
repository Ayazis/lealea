// Phone and tablet controls: a walking stick on the left, drag anywhere else to
// look around, and big round buttons for everything the keyboard does.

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

export function createTouchControls(root, lookArea, controls, { look, useHands, eat, toggleSling, befriend, pause }) {
  const find = (id) => root.querySelector(`#${id}`);
  const stick = find('stick');
  const knob = stick.firstElementChild;
  const diveButton = find('dive-button');
  const befriendButton = find('befriend');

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
  drag(lookArea, { move: (e, dx, dy) => look(dx * LOOK_SPEED, dy * LOOK_SPEED) });

  const button = (id, down, up) => drag(find(id), { start: down, end: up });
  const holdButton = (id, action) => button(id, () => controls.hold(id, action), () => controls.letGo(id));
  holdButton('jump', 'up');
  holdButton('dive-button', 'down');
  button('action', useHands);
  button('eat', eat);
  button('sling', toggleSling);
  button('befriend', befriend);
  button('pause', pause);

  return {
    show() { root.hidden = false; },
    hide() {
      root.hidden = true;
      releaseStick();
      controls.letGoAll();
    },
    // only show the buttons that do something right now
    update({ canDive, canBefriend }) {
      diveButton.hidden = !canDive;
      befriendButton.hidden = !canBefriend;
    },
  };
}
