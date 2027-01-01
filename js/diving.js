// Jumping into the sea: from the diving board, from the rocks, from anything
// high. G makes it a cannonball ("bommetje"), and three crabs give you points.
// In diving/: model.js = how it looks, splash.js = the water that flies up.
import { createJetty, createJury, createRocks, jettyParts, ROCKS } from './diving/model.js';
import { createSplash } from './diving/splash.js';
import { clamp, rand } from './noise.js';
import { createSolids } from './solids.js';
import { heightAt, ISLAND, WATER_LEVEL } from './world.js';

const JETTY_ALONG = 48, ROCKS_ALONG = 68; // metres along the beach from where you start
const JURY_OUT = 16; // metres from the shore
const HIGH_ENOUGH = 1; // metres above the water to jump from
const LOW_JUMP = 1.4; // a fall from less than this is no real jump
const AHEAD = 3.5; // metres in front of you that must be deep
const DEEP = -2.2;
const LEAP = { forward: 4.6, up: 9.5 }; // metres per second
const SCORE_SECONDS = 7;
const SEEN_BY_JURY = 45; // metres
const BOARD_SWING = 0.16; // radians
const FUN_PER_METRE = 5;

export function createDiving({ scene, player, places, hud, sound, needs }) {
  // turns places seen from the shore (x = out to sea) into places in the world
  function atShore(along) {
    const { x, z } = places.beach(along, 0);
    const out = Math.atan2(z - ISLAND.z, x - ISLAND.x);
    const cos = Math.cos(out), sin = Math.sin(out);
    return {
      yaw: -out,
      toWorld: (part) => ({ ...part, x: x + part.x * cos - part.z * sin, z: z + part.x * sin + part.z * cos, yaw: -out }),
      put(object) {
        object.position.set(x, WATER_LEVEL, z);
        object.rotation.y = -out;
        scene.add(object);
      },
    };
  }

  const jettyPlace = atShore(JETTY_ALONG), rocksPlace = atShore(ROCKS_ALONG);
  const jetty = createJetty();
  jettyPlace.put(jetty.group);
  rocksPlace.put(createRocks());
  const jury = createJury();
  const juryPlace = jettyPlace.toWorld({ x: JURY_OUT, z: 0 });
  jury.raft.position.set(juryPlace.x, WATER_LEVEL, juryPlace.z);
  jury.raft.rotation.y = jettyPlace.yaw;
  scene.add(jury.raft);

  const { deck, steps, tower, board, swimSteps } = jettyParts();
  const boardInWorld = jettyPlace.toWorld(board);
  player.landforms.push(
    createSolids([deck, ...steps, tower, board, ...swimSteps].map(jettyPlace.toWorld)),
    createSolids(ROCKS.map(rocksPlace.toWorld)),
  );

  const splash = createSplash(scene);
  let time = 0;
  let highest = 0; // since you last stood or swam
  let curled = false; // you jumped as a cannonball
  let swing = 0; // of the board, seconds since you jumped
  let showing = 0; // seconds that the jury still shows its numbers
  let best = 0;
  let bombs = 0;

  const onBoard = () => Math.abs(player.pos.y - board.top) < 0.3 && Math.hypot(player.pos.x - boardInWorld.x, player.pos.z - boardInWorld.z) < board.w / 2;

  function canJump() {
    if (!player.onGround || player.swimming || player.flying || player.pos.y < WATER_LEVEL + HIGH_ENOUGH) return false;
    const x = player.pos.x - Math.sin(player.yaw) * AHEAD, z = player.pos.z - Math.cos(player.yaw) * AHEAD;
    return heightAt(x, z) < DEEP && player.groundAt(x, z, player.pos.y) < WATER_LEVEL;
  }

  function jump() {
    curled = true;
    if (onBoard()) swing = 0.001;
    player.launch(LEAP.forward, LEAP.up);
    sound.play('boing');
    hud.tell('Hoeiiiii! 🙆', 1.2);
  }

  function giveScores(height) {
    if (Math.hypot(player.pos.x - juryPlace.x, player.pos.z - juryPlace.z) > SEEN_BY_JURY) return '';
    const scores = [0, 0, 0].map(() => clamp(Math.round(5 + height * 0.45 + (curled ? 1.5 : 0) + rand(-1, 1)), 6, 10));
    jury.show(scores);
    showing = SCORE_SECONDS;
    return `\n🦀 De krabbenjury geeft: ${scores.join(' - ')}!`;
  }

  function land(height) {
    const size = clamp(height / 3, 0.7, 2.4) * (curled ? 1.4 : 0.8);
    splash.at(player.pos.x, player.pos.z, size);
    sound.play(size > 1 ? 'bigSplash' : 'splash');
    needs.delight(height * FUN_PER_METRE);
    const word = !curled ? '💦 Plons! Wat een mooie duik!' : height > 6 ? '💥 MEGABOMMETJE!!! 💦💦💦' : '💣 BOMMETJE! 💦💦';
    const record = height > best + 0.3 && best > 0 ? `\n🏆 Je hoogste sprong: ${Math.round(height)} meter!` : '';
    if (curled) bombs++;
    best = Math.max(best, height);
    hud.speak(`${word}${giveScores(height)}${record}`, 4);
  }

  function watchJump() {
    if (player.swimming) {
      const height = highest - WATER_LEVEL;
      if (height > LOW_JUMP) land(height);
      highest = WATER_LEVEL;
      curled = false;
    } else if (player.onGround || player.flying || player.parachuting || player.sailing) {
      highest = player.pos.y;
      curled = false;
    } else {
      highest = Math.max(highest, player.pos.y);
    }
  }

  function swingBoard(dt) {
    if (swing === 0) return;
    swing += dt;
    jetty.bend(Math.sin(swing * 22) * BOARD_SWING * Math.exp(-swing * 3));
    if (swing > 2) swing = 0;
  }

  return {
    get bombs() { return bombs; },
    save: () => ({ best, bombs }),
    load(data) { ({ best, bombs } = data); },
    playSource: { prompt: () => (canJump() ? 'een bommetje maken 💣💦' : null), act: jump },
    // after the player
    update(dt) {
      time += dt;
      watchJump();
      swingBoard(dt);
      splash.update(dt);
      jury.update(time);
      if (showing > 0 && (showing -= dt) <= 0) jury.show();
    },
  };
}
