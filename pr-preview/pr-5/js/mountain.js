// The highest mountain in the world, on the mainland. Grab the rope at its foot
// and climb up; on the ledges you can rest and eat. You can never fall: letting
// go is a long, happy slide.
import * as THREE from 'three';
import { clamp, lerp } from './noise.js';
import { heightAt, MOUNTAIN } from './world.js';
import { textSprite } from './animals/text-sprite.js';
import { createMountainModel, rockRadius } from './mountain/model.js';

const HEIGHT = 320; // metres of rock above its foot: it only has to feel enormous
const SUNK = 4; // metres the foot goes below the lowest ground around it, so nothing floats
const FOOT_SAMPLES = 72;
const SUMMIT_RADIUS = 11;
const LEDGES = [0.25, 0.5, 0.75];
const ROPE_ANGLE = Math.PI / 2 - 0.1; // the side that looks at your island
const CLIMB_SPEED = 7, TIRED_SPEED = 3, SLIDE_SPEED = 45; // metres per second
const ARM_STRENGTH = 100; // metres you can climb before your arms get tired
const REACH = 5;
const TOP_REACH = 8; // wider at the summit: you arrive a few steps from the rope
const HANG_OUT = 2; // metres between you and the rock
const REST = { sleep: 30, thirst: 35, fun: 20 };
const SNACK = 30;

// the lowest ground on the circle where the foot of the rock stands
const lowestAround = () => Math.min(...Array.from({ length: FOOT_SAMPLES }, (_, i) => {
  const angle = (i / FOOT_SAMPLES) * Math.PI * 2;
  return heightAt(MOUNTAIN.x + Math.cos(angle) * MOUNTAIN.radius, MOUNTAIN.z + Math.sin(angle) * MOUNTAIN.radius);
}));

// `canFly()` says whether you have your wings already
export function createMountain({ scene, player, controls, hud, sound, needs, tummy, canFly }) {
  const baseY = lowestAround() - SUNK;
  const summitY = baseY + HEIGHT;
  const radiusAt = (t) => lerp(SUMMIT_RADIUS, MOUNTAIN.radius, (1 - clamp(t, 0, 1)) ** 2.2);
  // a point on the rope, `out` metres from the rock, seen from the middle of the foot
  const ropePoint = (t, out) => new THREE.Vector3(Math.cos(ROPE_ANGLE) * (radiusAt(t) + out), t * HEIGHT, Math.sin(ROPE_ANGLE) * (radiusAt(t) + out));

  const model = createMountainModel({ height: HEIGHT, radiusAt, ropeAngle: ROPE_ANGLE, ledges: LEDGES, ropePoint });
  model.position.set(MOUNTAIN.x, baseY, MOUNTAIN.z);
  scene.add(model);

  const fromMiddle = (x, z) => Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z);
  const moveFromMiddle = (pos, distance, wanted) => {
    pos.x = MOUNTAIN.x + ((pos.x - MOUNTAIN.x) / distance) * wanted;
    pos.z = MOUNTAIN.z + ((pos.z - MOUNTAIN.z) / distance) * wanted;
  };

  // walking on the summit there is an invisible fence: nobody tumbles off by accident
  function stayOnSummit(pos, margin, distance) {
    const rim = SUMMIT_RADIUS - margin;
    if (!player.flying && pos.y < summitY + 2 && distance > rim && distance < SUMMIT_RADIUS + 2) moveFromMiddle(pos, distance, rim);
  }

  player.landforms.push({
    floorAt: (x, z, y) => (y > summitY - 1.5 && fromMiddle(x, z) <= SUMMIT_RADIUS ? summitY : -Infinity),
    pushOut(pos, margin) {
      const distance = fromMiddle(pos.x, pos.z);
      if (distance === 0) return;
      if (pos.y > summitY - 1.5) {
        stayOnSummit(pos, margin, distance);
        return;
      }
      const angle = Math.atan2(pos.z - MOUNTAIN.z, pos.x - MOUNTAIN.x);
      const wall = rockRadius(radiusAt, ROPE_ANGLE, angle, Math.max(0, (pos.y - baseY) / HEIGHT)).radius + margin;
      if (distance < wall) moveFromMiddle(pos, distance, wall);
    },
  });

  const spotAt = (t) => ropePoint(t, HANG_OUT).add(model.position);

  // where you can grab the rope: where it comes out of the ground
  let footT = 0;
  while (footT < 0.5) {
    const spot = spotAt(footT);
    if (spot.y >= heightAt(spot.x, spot.z)) break;
    footT += 0.002;
  }

  const sign = textSprite('🧗 Klimtouw', 1.2);
  sign.position.copy(spotAt(footT)).y += 4;
  scene.add(sign);

  let climb = null; // { t, mode: 'climb' | 'ledge' | 'slide', strength, letGo }
  let reachedTop = false;

  const nearRope = (t, reach = REACH) => {
    const spot = spotAt(t);
    return Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) < reach && Math.abs(spot.y - player.pos.y) < reach;
  };

  function grab(t, mode) {
    climb = { t, mode, strength: ARM_STRENGTH, letGo: false };
    player.yaw = Math.atan2(Math.cos(ROPE_ANGLE), Math.sin(ROPE_ANGLE)); // face the rock
    player.pitch = 0.6;
  }

  function arriveAtTop() {
    climb = null;
    const inward = SUMMIT_RADIUS - 3;
    player.holdAt(MOUNTAIN.x + Math.cos(ROPE_ANGLE) * inward, summitY, MOUNTAIN.z + Math.sin(ROPE_ANGLE) * inward);
    player.pitch = 0;
    needs.delight(100);
    if (reachedTop) {
      hud.tell('🏔️ Weer helemaal boven!', 3);
      return;
    }
    reachedTop = true;
    sound.play('fanfare');
    hud.celebrate('🏔️ JE STAAT OP DE HOOGSTE BERG VAN DE WERELD! 🎉');
    const fly = canFly() ? '\nOf druk op V en vlieg naar beneden. 🪽' : '';
    hud.speak(`Wauw, wat is alles klein!\nDruk op G om langs het touw te glijden.${fly}`, 9);
  }

  function climbUp(dt) {
    if (controls.forward < 0 && climb.t <= footT) {
      climb = null;
      return;
    }
    const tired = climb.strength <= 0;
    const step = (controls.forward * (tired ? TIRED_SPEED : CLIMB_SPEED) * dt) / HEIGHT;
    const ledge = LEDGES.find((t) => climb.t < t && climb.t + step >= t);
    climb.t = clamp(climb.t + step, footT, 1);
    climb.strength -= Math.max(0, step) * HEIGHT;
    if (ledge) {
      Object.assign(climb, { t: ledge, mode: 'ledge', letGo: false });
      sound.play('chime');
      hud.tell('🪨 Een richeltje! Even uitrusten en een hapje eten?', 4);
    } else if (!tired && climb.strength <= 0) {
      sound.play('yawn');
      hud.tell('💪 Oef, je armen worden moe... Rust uit op een richeltje!', 4);
    } else if (climb.t >= 1) {
      arriveAtTop();
    }
  }

  // on a ledge you stay put until you push forward (or back) again
  function waitOnLedge() {
    climb.letGo ||= controls.forward === 0;
    if (climb.letGo && controls.forward !== 0) {
      climb.mode = 'climb';
      climb.t += Math.sign(controls.forward) * 0.001;
    }
  }

  function slide(dt) {
    climb.t -= (SLIDE_SPEED * dt) / HEIGHT;
    if (climb.t > footT) return;
    climb.t = footT;
    hud.tell('Plof! Weer beneden. 😄', 2);
    sound.play('land');
  }

  function rest() {
    for (const [need, amount] of Object.entries(REST)) needs.add(need, amount);
    tummy.snack(SNACK);
    climb.strength = ARM_STRENGTH;
    sound.play('eat');
    hud.tell('🍌 Smak, smak... en even uitpuffen. Je armen zijn weer sterk! 💪', 4);
  }

  return {
    get busy() { return climb !== null; },
    get conquered() { return reachedTop; },
    foot: spotAt(footT),
    // E on a ledge
    source: { prompt: () => (climb?.mode === 'ledge' ? 'uitrusten en een hapje eten 🍌😴' : null), act: rest },
    // G: grab the rope, or let go and slide
    playSource: {
      prompt() {
        if (climb) return climb.mode === 'slide' ? null : 'naar beneden glijden 🛝';
        if (player.flying) return null;
        if (nearRope(footT)) return 'het touw vastpakken 🧗';
        return nearRope(1, TOP_REACH) ? 'langs het touw naar beneden glijden 🛝' : null;
      },
      act() {
        const atFoot = !climb && nearRope(footT);
        if (atFoot) {
          grab(footT, 'climb');
          hud.tell('🧗 Vooruit = omhoog klimmen, achteruit = omlaag', 4); // W/S or the stick
          return;
        }
        if (climb) climb.mode = 'slide';
        else grab(1, 'slide');
        sound.play('whoosh');
        hud.tell('Wheeeeee! 🛝', 3);
      },
    },
    letGo() { climb = null; },
    update(dt) {
      if (!climb) return;
      if (climb.mode === 'climb') climbUp(dt);
      else if (climb.mode === 'ledge') waitOnLedge();
      else slide(dt);
      if (!climb) return;
      const spot = spotAt(climb.t);
      player.holdAt(spot.x, Math.max(spot.y, heightAt(spot.x, spot.z)), spot.z);
      if (climb.mode === 'slide' && climb.t <= footT) climb = null;
    },
  };
}
