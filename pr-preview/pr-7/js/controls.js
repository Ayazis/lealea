// What the player wants to do right now, no matter if it comes from a keyboard
// (keyboard.js) or a touch screen (touch.js). player.js only reads this.

export function createControls() {
  const held = new Map(); // key or button -> the action it does
  let stick = null; // touch joystick: { forward, side, run }
  const isHeld = (action) => [...held.values()].includes(action);
  const axis = (plus, minus) => (isHeld(plus) ? 1 : 0) - (isHeld(minus) ? 1 : 0);

  return {
    hold(source, action) { held.set(source, action); },
    letGo(source) { held.delete(source); },
    letGoAll() { held.clear(); },
    setStick(value) { stick = value; },

    get forward() { return stick?.forward ?? axis('forward', 'back'); },
    get side() { return stick?.side ?? axis('right', 'left'); },
    get up() { return isHeld('up'); }, // jump, or swim up
    get down() { return isHeld('down'); }, // dive
    get run() { return Boolean(stick?.run) || isHeld('down'); }, // same key as diving: you never need both
  };
}
