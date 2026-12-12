// Climbing palms: walk up to a palm and press the climb button (C, or 🌴 on a
// phone). At the top, click or tap to shake the coconuts down, then slide down
// (the climb button slides you down at any time).
// You can never fall: a palm is a safe, wobbly slide.
import { clamp } from './noise.js';
import { heightAt } from './world.js';

const REACH = 2.5; // metres from the foot of the palm
const CLIMB_SPEED = 2.5; // metres per second
const SLIDE_SPEED = 6;
const TOP = 0.88; // share of the trunk you climb: just under the leaves
const STAND_OFF = 0.8; // metres in front of the trunk, so you do not stand inside it
const FEET_BELOW_EYES = 1; // you hold on with your eyes at trunk height + 0.65
const SHAKE_SECONDS = 1.5;
const WAIT_AT_TOP = 12; // slide down by yourself after this long
const WOBBLE = 0.06;

// palms: planted trees; only those with a `trunkAt` can be climbed
export function createClimbing(player, trees, hud, shakeDown) {
  const palms = trees.filter((tree) => tree.trunkAt);
  let hinted = null; // the palm we last told "klik om te klimmen" about
  let climb = null; // { palm, side, t, mode: 'up' | 'top' | 'shaking' | 'down', timer }

  const distanceTo = (palm) => Math.hypot(palm.x - player.pos.x, palm.z - player.pos.z);

  // the closest palm within reach, if there is one
  function palmInReach() {
    let best = null, bestDistance = REACH;
    for (const palm of palms) {
      const distance = distanceTo(palm);
      if (distance < bestDistance) { best = palm; bestDistance = distance; }
    }
    return best;
  }

  function start(palm) {
    const foot = palm.trunkAt(0);
    const away = Math.atan2(player.pos.z - foot.z, player.pos.x - foot.x);
    climb = { palm, side: { x: Math.cos(away), z: Math.sin(away) }, t: 0, mode: 'up', timer: 0 };
    player.yaw = Math.atan2(Math.cos(away), Math.sin(away)); // face the trunk
    player.pitch = 0.2;
    hud.tell('Hup hup hup! 🌴 Omhoog!', 2);
  }

  function hold() {
    const { palm, side, t, timer, mode } = climb;
    const trunk = palm.trunkAt(t);
    const wobble = mode === 'shaking' ? Math.sin(timer * 40) * WOBBLE : 0;
    const y = Math.max(trunk.y - FEET_BELOW_EYES, heightAt(trunk.x, trunk.z));
    player.holdAt(trunk.x + side.x * (STAND_OFF + wobble), y, trunk.z + side.z * (STAND_OFF + wobble));
  }

  function release() {
    const foot = climb.palm.trunkAt(0);
    player.holdAt(foot.x + climb.side.x * STAND_OFF, heightAt(foot.x, foot.z), foot.z + climb.side.z * STAND_OFF);
    climb = null;
  }

  function slideDown() {
    climb.mode = 'down';
    hud.tell('Wheeee! 🛝', 1.5);
  }

  function move(dt) {
    const speed = climb.mode === 'down' ? -SLIDE_SPEED : CLIMB_SPEED;
    climb.t = clamp(climb.t + (speed * dt) / climb.palm.crown.y, 0, TOP);
  }

  function update(dt) {
    if (!climb) { hintWhenClose(); return; }
    climb.timer += dt;
    if (climb.mode === 'up') {
      move(dt);
      if (climb.t >= TOP) { climb.mode = 'top'; climb.timer = 0; hud.tell('Je zit bovenin! Klik of tik om te schudden!', 3); }
    } else if (climb.mode === 'top' && climb.timer > WAIT_AT_TOP) {
      slideDown();
    } else if (climb.mode === 'shaking' && climb.timer > SHAKE_SECONDS) {
      slideDown();
    } else if (climb.mode === 'down') {
      move(dt);
      if (climb.t <= 0) { release(); return; }
    }
    hold();
  }

  // once per palm, so it does not nag
  function hintWhenClose() {
    if (hinted && distanceTo(hinted) > REACH * 2) hinted = null;
    if (hinted || player.swimming) return;
    const palm = palms.find((candidate) => distanceTo(candidate) < REACH);
    if (!palm) return;
    hinted = palm;
    hud.hintClimb();
  }

  return {
    get active() { return climb !== null; },
    // you can press the climb button: next to a palm, or already up in one
    get canToggle() { return climb !== null || (!player.swimming && palmInReach() !== null); },
    // climb the palm next to you, or slide down if you are already up
    toggle() {
      if (climb) {
        if (climb.mode !== 'down') slideDown();
        return;
      }
      const palm = !player.swimming && palmInReach();
      if (palm) start(palm);
    },
    // the click while you hold on to a palm
    action() {
      if (climb.mode !== 'top') return; // still climbing, shaking or sliding
      const dropped = shakeDown(climb.palm);
      climb.mode = 'shaking';
      climb.timer = 0;
      hud.tell(dropped ? '🥥 Hoera! Het regent kokosnoten!' : 'Deze palm heeft geen kokosnoten meer. Straks groeit er een nieuwe!', 3);
    },
    update,
  };
}
