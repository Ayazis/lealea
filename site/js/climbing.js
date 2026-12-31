// Climbing trees: walk up to a tree and look at it, press G to climb up. At the
// top of a palm, G shakes the coconuts down and E lets you stand on top of it. In
// any other tree you climb right through the leaves until you stand on top.
// You can never fall: a palm is a safe, wobbly slide.
import { clamp } from './noise.js';
import { createSpotGrid } from './spot-grid.js';
import { heightAt } from './world.js';

const REACH = 2.5; // metres from the foot of the palm
const FACING = 0.5; // cosine: how much you must look towards the palm to climb it
const CLIMB_SPEED = 2.5; // metres per second
const SLIDE_SPEED = 6;
const TOP = 0.88; // share of the trunk you climb: just under the leaves
const STAND_OFF = 0.8; // metres in front of the trunk, so you do not stand inside it
const FEET_BELOW_EYES = 1; // you hold on with your eyes at trunk height + 0.65
const SHAKE_SECONDS = 1.5;
const WAIT_AT_TOP = 12; // slide down by yourself after this long
const WOBBLE = 0.06;

// `onTop()` is called when you climbed all the way up
export function createClimbing(player, trees, hud, shakeDown, onTop) {
  const grid = createSpotGrid(trees, REACH);
  let climb = null; // { palm, side, t, mode: 'up' | 'top' | 'shaking' | 'down', timer }

  const distanceTo = (palm) => Math.hypot(palm.x - player.pos.x, palm.z - player.pos.z);

  // the palm right in front of you, if there is one
  function palmInReach(look) {
    let best = null, bestDistance = REACH;
    for (const palm of grid.around(player.pos.x, player.pos.z)) {
      if (palm.felled) continue;
      const distance = distanceTo(palm);
      if (distance >= bestDistance) continue;
      const facing = (look.x * (palm.x - player.pos.x) + look.z * (palm.z - player.pos.z)) / (distance * Math.hypot(look.x, look.z) || 1);
      if (facing > FACING) { best = palm; bestDistance = distance; }
    }
    return best;
  }

  function start(palm) {
    const foot = palm.trunkAt(0);
    const away = Math.atan2(player.pos.z - foot.z, player.pos.x - foot.x);
    climb = { palm, side: { x: Math.cos(away), z: Math.sin(away) }, t: 0, mode: 'up', timer: 0 };
    player.yaw = Math.atan2(Math.cos(away), Math.sin(away)); // face the trunk
    player.pitch = 0.2;
    hud.tell(palm.crown ? 'Hup hup hup! 🌴 Omhoog!' : 'Hup hup hup! 🌳 Omhoog, door de blaadjes!', 2);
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

  function standOnTop() {
    const { x, y, z } = climb.palm.top;
    climb = null;
    player.pitch = -0.15; // look at everything below you
    player.holdAt(x, y, z);
    onTop();
  }

  function slideDown() {
    climb.mode = 'down';
    hud.tell('Wheeee! 🛝', 1.5);
  }

  function move(dt) {
    const speed = climb.mode === 'down' ? -SLIDE_SPEED : CLIMB_SPEED;
    climb.t = clamp(climb.t + (speed * dt) / climb.palm.climbHeight, 0, TOP);
  }

  function update(dt) {
    if (!climb) return;
    climb.timer += dt;
    if (climb.mode === 'up') {
      move(dt);
      if (climb.t >= TOP) {
        if (!climb.palm.crown) { standOnTop(); return; } // nothing to shake here
        climb.mode = 'top';
        climb.timer = 0;
        hud.tell('Druk op G om te schudden, of op E om bovenop te staan!', 4);
      }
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

  return {
    get active() { return climb !== null; },
    get atTop() { return climb?.mode === 'top'; },
    ahead: palmInReach, // the tree you can climb now, or null
    standOnTop,
    // climb the palm in front of you; returns false if there is none
    tryStart(look) {
      const palm = palmInReach(look);
      if (palm) start(palm);
      return Boolean(palm);
    },
    // the click while you hold on to a palm
    action() {
      if (climb.mode !== 'top') return; // still climbing, shaking or sliding
      const dropped = shakeDown(climb.palm);
      climb.mode = 'shaking';
      climb.timer = 0;
      hud.tell(dropped ? '🥥 Hoera! Het regent kokosnoten!' : 'Deze palm is leeg. Straks groeit er een nieuwe!', 3);
    },
    update,
  };
}
