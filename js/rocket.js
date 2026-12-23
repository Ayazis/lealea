// Build a rocket out of sticks, get in, and fly to the moon.
import { textSprite } from './animals/text-sprite.js';
import { rand } from './noise.js';
import { createRocketModel } from './moon/rocket-model.js';
import { heightAt } from './world.js';

const STICKS_PER_PIECE = 4;
const REACH = 3.5;
const FROM_START = [16, 45]; // metres
const COUNTDOWN = 3;
const FLIGHT = 5; // seconds of going up
const FADE_AT = 4;
const STEP_OUT = 7; // metres from the rocket when you come home

function findSite(start, trees) {
  for (let tries = 0; tries < 3000; tries++) {
    const angle = rand(0, Math.PI * 2), distance = rand(...FROM_START);
    const x = start.x + Math.cos(angle) * distance, z = start.z + Math.sin(angle) * distance;
    const y = heightAt(x, z);
    if (y > 1.2 && y < 8 && !trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < 3.5)) return { x, y, z };
  }
  return { x: start.x, y: heightAt(start.x, start.z + 6), z: start.z + 6 };
}

// `onArrive()` is called when the rocket is up in space
export function createRocket({ scene, player, solids, trees, inventory, hud, sound, needs, onArrive }) {
  const site = findSite(player.pos, trees);
  const rocket = createRocketModel();
  rocket.group.position.set(site.x, site.y, site.z);
  for (const piece of rocket.pieces) piece.visible = false;
  const sign = textSprite('🚀 Raket bouwplaats', 0.8);
  sign.position.set(site.x, site.y + 2.2, site.z);
  scene.add(rocket.group, sign);

  let built = 0;
  let launch = null; // seconds since you got in
  let counted = 0;

  const complete = () => built === rocket.pieces.length;
  const near = () => Math.hypot(site.x - player.pos.x, site.z - player.pos.z) < REACH;

  function buildPiece() {
    if (!inventory.useSticks(STICKS_PER_PIECE)) {
      hud.tell(`Voor een stuk raket heb je ${STICKS_PER_PIECE} takken nodig. Zoek ze onder de bomen! 🪵`, 4);
      return;
    }
    if (built === 0) solids.push({ x: site.x, z: site.z, radius: 1.2 });
    rocket.pieces[built++].visible = true;
    sound.play('build');
    needs.delight(15);
    if (!complete()) {
      hud.tell(`🔧 Stuk ${built} van ${rocket.pieces.length} zit erop!`, 3);
      return;
    }
    scene.remove(sign);
    sound.play('fanfare');
    hud.celebrate('🚀 Je raket is klaar! Stap in en vlieg naar de maan! 🌙');
  }

  function getIn() {
    launch = 0;
    counted = 0;
    player.yaw = 0;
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
    // you look out next to your own rocket, and watch the island get smaller
    player.holdAt(site.x, rocket.group.position.y + 2, site.z + 7);
    player.pitch = launch < COUNTDOWN ? 0 : -0.55;
    if (launch > COUNTDOWN + FADE_AT) hud.shade(1, '✨ Op naar de maan... 🌙');
    if (launch > COUNTDOWN + FLIGHT) {
      launch = null;
      hud.shade(0);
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

  return {
    site,
    get complete() { return complete(); },
    get busy() { return launch !== null; },
    source: {
      prompt() {
        if (launch !== null || !near() || player.flying) return null;
        return complete() ? 'instappen en naar de maan 🚀' : `raket bouwen (${STICKS_PER_PIECE} 🪵), stuk ${built + 1} van ${rocket.pieces.length}`;
      },
      act() { if (complete()) getIn(); else buildPiece(); },
    },
    // back from the moon: the rocket stands on its spot again, with you next to it
    land() {
      rocket.group.position.y = site.y;
      rocket.flame.visible = false;
      const { x, z } = besideRocket();
      player.spawnAt(x, z, Math.atan2(x - site.x, z - site.z)); // looking at your rocket
    },
    update(dt) {
      if (launch !== null) fly(dt);
    },
  };
}
