// Surprise: a giant manta ray that glides around the deepest reefs, as if it flies.
import { manta } from './creatures.js';

const DEEP_ENOUGH = -8.5; // metres: it only comes to deep reefs
const IN_SIGHT = 50;
const CIRCLE = 8.5; // metres around the reef
const SPEED = 0.22; // radians per second
const ABOVE_REEF = 1.1;
const MEET = 7; // metres
const FUN = 12;

// `reefs`: { x, y, z, top }
export function createManta(reefs, { hud, sound, needs }) {
  const { body, wings } = manta();
  const homes = reefs.filter(({ y }) => y < DEEP_ENOUGH);
  let time = 0;
  let met = false;

  function fly({ x, z, top }) {
    const angle = time * SPEED;
    body.position.set(x + Math.cos(angle) * CIRCLE, Math.min(-1.5, top + ABOVE_REEF + Math.sin(time * 0.4) * 0.8), z + Math.sin(angle) * CIRCLE);
    body.rotation.set(-0.22, -angle - Math.PI / 2, Math.cos(time * 0.4) * 0.12, 'YZX'); // it leans into the turn
    const flap = Math.sin(time * 1.5);
    wings.forEach((wing, i) => { wing.rotation.x = (i ? 1 : -1) * (flap * 0.42 + 0.08); });
  }

  return {
    body,
    update(dt, eye) {
      time += dt;
      const distance = ({ x, z }) => Math.hypot(x - eye.x, z - eye.z);
      const home = homes.reduce((best, reef) => (!best || distance(reef) < distance(best) ? reef : best), null);
      body.visible = home !== null && distance(home) < IN_SIGHT;
      if (!body.visible) return;
      fly(home);
      if (met || body.position.distanceTo(eye) > MEET) return;
      met = true;
      needs.delight(FUN);
      sound.play('magic');
      hud.tell('🌊 Wauw, een reuzenmanta! Hij vliegt door het water!', 5);
    },
  };
}
