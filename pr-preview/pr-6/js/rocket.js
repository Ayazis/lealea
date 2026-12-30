// Build a rocket out of sticks, get in, and fly to the moon. You build it on an
// old launch site under a balloon; what that is for stays a surprise until opa
// tells you (`tell()`). Once in, you sit inside and look out of the window.
import { textSprite } from './animals/text-sprite.js';
import { createCockpit } from './moon/cockpit.js';
import { createLaunchBalloon } from './moon/launch-balloon.js';
import { createLaunchSite } from './moon/launch-site.js';
import { createRocketModel } from './moon/rocket-model.js';
import { heightAt } from './world.js';

const STICKS_PER_PIECE = 4;
const REACH = 3.5;
const FROM_START = [16, 45]; // metres
const COUNTDOWN = 3;
const FLIGHT = 5; // seconds of going up
const FADE_AT = 4;
const STEP_OUT = 7; // metres from the rocket when you come home
const SEAT = 1.2; // metres your feet are above the foot of the rocket

function findSite(start, trees, rng) {
  for (let tries = 0; tries < 3000; tries++) {
    const angle = rng() * Math.PI * 2, distance = FROM_START[0] + rng() * (FROM_START[1] - FROM_START[0]);
    const x = start.x + Math.cos(angle) * distance, z = start.z + Math.sin(angle) * distance;
    const y = heightAt(x, z);
    if (y > 1.2 && y < 8 && !trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < 3.5)) return { x, y, z };
  }
  return { x: start.x, y: heightAt(start.x, start.z + 6), z: start.z + 6 };
}

// `onArrive()` is called when the rocket is up in space
export function createRocket({ scene, camera, player, solids, trees, inventory, hud, sound, needs, onArrive, rng }) {
  const site = findSite(player.pos, trees, rng);
  const rocket = createRocketModel();
  rocket.group.position.set(site.x, site.y, site.z);
  for (const piece of rocket.pieces) piece.visible = false;
  const sign = textSprite('🚀 Raket bouwplaats', 0.8);
  sign.position.set(site.x, site.y + 2.2, site.z);
  const launchSite = createLaunchSite(site, trees);
  const balloon = createLaunchBalloon(launchSite.top);
  sign.visible = false;
  solids.push(launchSite.solid);
  scene.add(rocket.group, launchSite.group, sign, balloon.group);
  const cockpit = createCockpit(camera);

  let built = 0;
  let told = false; // do you know that this place is for a rocket?
  let launch = null; // seconds since you got in
  let counted = 0;

  const complete = () => built === rocket.pieces.length;
  const near = () => Math.hypot(site.x - player.pos.x, site.z - player.pos.z) < REACH;

  // from now on the signs say what this place is for
  function tell() {
    told = true;
    sign.visible = true;
    balloon.tell();
  }

  function buildingHint() {
    const step = `(${STICKS_PER_PIECE} 🪵), stuk ${built + 1} van ${rocket.pieces.length}`;
    if (told) return `raket bouwen ${step}`;
    return built ? `verder bouwen ${step}` : `hier iets bouwen... maar wat? 🤔 (${STICKS_PER_PIECE} 🪵)`;
  }

  // put the next piece on the rocket
  function addPiece() {
    if (built === 0) solids.push({ x: site.x, z: site.z, radius: 1.2 });
    rocket.pieces[built++].visible = true;
    // a finished rocket is easy to find by itself
    if (complete()) scene.remove(sign, balloon.group);
  }

  function buildPiece() {
    if (!inventory.useSticks(STICKS_PER_PIECE)) {
      hud.tell(`Je hebt ${STICKS_PER_PIECE} takken nodig. Kijk onder de bomen! 🪵`, 4);
      return;
    }
    addPiece();
    sound.play('build');
    needs.delight(15);
    if (!complete()) {
      hud.tell(`🔧 Stuk ${built} van ${rocket.pieces.length} zit erop!`, 3);
      return;
    }
    sound.play('fanfare');
    hud.celebrate('🚀 Je raket is klaar! Stap in en vlieg naar de maan! 🌙');
  }

  function getIn() {
    launch = 0;
    counted = 0;
    player.yaw = 0;
    // you are inside now: you see the cockpit, not the outside of your rocket
    rocket.group.visible = false;
    cockpit.visible = true;
  }

  function countDown() {
    const number = COUNTDOWN - Math.floor(launch);
    if (number === counted) return;
    counted = number;
    sound.play('pick');
    hud.tell(`${number}...`, 1);
  }

  function rise(dt) {
    if (!rocket.flame.visible) {
      rocket.flame.visible = true;
      sound.play('whoosh');
      hud.tell('🔥 LANCERING! Daar ga je! 🚀', 3);
    }
    rocket.group.position.y = site.y + 4 * (launch - COUNTDOWN) ** 2.6;
    rocket.flame.scale.setScalar(1 + Math.random() * 0.4);
    if (Math.random() < dt * 6) sound.play('whoosh');
  }

  function fly(dt) {
    launch += dt;
    if (launch < COUNTDOWN) countDown();
    else rise(dt);
    cockpit.blink(launch);
    // you sit in your rocket, and watch the island get smaller through the window
    player.holdAt(site.x, rocket.group.position.y + SEAT, site.z);
    player.pitch = launch < COUNTDOWN ? 0 : -0.55;
    if (launch > COUNTDOWN + FADE_AT) hud.shade(1, '✨ Op naar de maan... 🌙');
    if (launch > COUNTDOWN + FLIGHT) {
      launch = null;
      hud.shade(0);
      cockpit.visible = false;
      rocket.group.visible = true;
      // back on the island everything is ready for your return (and for saving on the moon)
      land();
      onArrive();
    }
  }

  // a dry spot next to the rocket, with no tree in the way
  function besideRocket() {
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI / 2 + (i / 16) * Math.PI * 2;
      const x = site.x + Math.cos(angle) * STEP_OUT, z = site.z + Math.sin(angle) * STEP_OUT;
      if (heightAt(x, z) > 0.5 && !trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < 1.5)) return { x, z };
    }
    return { x: site.x + 2, z: site.z };
  }

  // the rocket stands on its spot again, with you next to it
  function land() {
    rocket.group.position.y = site.y;
    rocket.flame.visible = false;
    const { x, z } = besideRocket();
    player.spawnAt(x, z, Math.atan2(x - site.x, z - site.z)); // looking at your rocket
  }

  return {
    site,
    tell,
    save: () => ({ built, told }),
    load(data) {
      while (built < data.built) addPiece();
      if (data.told) tell();
    },
    get complete() { return complete(); },
    get busy() { return launch !== null; },
    source: {
      prompt() {
        if (launch !== null || !near() || player.flying) return null;
        return complete() ? 'instappen en naar de maan 🚀' : buildingHint();
      },
      act() { if (complete()) getIn(); else buildPiece(); },
    },
    land, // back from the moon
    update(dt) {
      balloon.update();
      if (launch !== null) fly(dt);
    },
  };
}
