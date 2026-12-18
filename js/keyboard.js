// Keyboard and mouse.

const MOVE_KEYS = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'up',
  ShiftLeft: 'down', ShiftRight: 'down',
};
const LOOK_SPEED = 0.0016; // radians per pixel

export function setupKeyboardAndMouse(canvas, controls, { look, useHands, eat, toggleSling, befriend, build, choose, play, toggleFly, toggleMap, sleep, toggleSound }) {
  const actionKeys = { KeyE: befriend, KeyB: build, KeyG: play, KeyV: toggleFly, KeyK: toggleMap, KeyZ: sleep, KeyF: toggleSling, KeyQ: eat, KeyM: toggleSound };
  const isPlaying = () => document.pointerLockElement === canvas;

  addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    if (e.code in MOVE_KEYS) controls.hold(e.code, MOVE_KEYS[e.code]);
    if (e.code in actionKeys && !e.repeat && isPlaying()) actionKeys[e.code]();
    if (/^Digit[1-9]$/.test(e.code) && isPlaying()) choose(Number(e.code.slice(5)));
  });
  addEventListener('keyup', (e) => controls.letGo(e.code));
  addEventListener('blur', () => controls.letGoAll());
  addEventListener('mousemove', (e) => {
    if (isPlaying()) look(e.movementX * LOOK_SPEED, e.movementY * LOOK_SPEED);
  });
  addEventListener('mousedown', (e) => {
    if (e.button === 0 && isPlaying()) useHands();
  });
}
