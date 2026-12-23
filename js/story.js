// Opa takes you by the hand: he explains one job, the job stays on screen with
// an arrow, and a star floats above the place where you have to be.
import { textSprite } from './animals/text-sprite.js';
import { withName } from './name.js';
import { heightAt } from './world.js';
import { QUESTS, THE_END } from './story/quests.js';

const FIRST_AFTER = 4; // seconds after you start playing
const NEXT_AFTER = 5; // a moment to enjoy what you just did
const READ_SECONDS = 12;
const TALK_REACH = 3.5;
const FACING = 0.7; // cosine: how much you must look at opa to talk
const ARROWS = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
const STAR_HEIGHT = 3;
const STAR_SHARE = 0.035; // size per metre of distance, so a far star stays visible
const STAR_NEAR = 4; // closer than this you do not need the star

// which way is `target`, seen from where you look
function directionTo(player, target) {
  const dx = target.x - player.pos.x, dz = target.z - player.pos.z;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  const turn = Math.atan2(dx * cos - dz * sin, -(dx * sin + dz * cos));
  return { arrow: ARROWS[(Math.round(turn / (Math.PI / 4)) + 8) % 8], distance: Math.hypot(dx, dz) };
}

// `game` holds the parts the quests look at
export function createStory({ scene, hud, sound, grandpa, game }) {
  const { player } = game;
  const star = textSprite('⭐', 1, false);
  star.material.depthTest = false; // shines through trees and hills
  star.material.fog = false;
  star.visible = false;
  scene.add(star);

  let chapter = 0;
  let explained = false; // did opa tell about this chapter yet?
  let wait = FIRST_AFTER;
  let started = false;
  let ended = false;

  const quest = () => QUESTS[chapter];
  const speak = (text) => hud.speak(`👴 Opa: ${withName(text)}`, READ_SECONDS);

  function explain() {
    explained = true;
    quest().enter?.(game);
    speak(quest().say);
    sound.play('chime');
  }

  function finish() {
    chapter++;
    explained = false;
    wait = NEXT_AFTER;
    sound.play('fanfare');
    hud.tell('✅ Goed gedaan!', 3);
  }

  // skip what you already did before opa asked
  function skipDone() {
    while (quest()?.done(game)) chapter++;
  }

  function showGoal(onMoon) {
    const target = !onMoon && quest()?.target?.(game);
    if (!explained || !quest()) {
      hud.showGoal(null);
      star.visible = false;
      return;
    }
    const way = target && directionTo(player, target);
    const text = onMoon ? '👽 Zoek Zoep, je maanvriendje' : quest().goal(game);
    hud.showGoal(way && way.distance > STAR_NEAR ? `${text}  ${way.arrow} ${Math.round(way.distance)} m` : text);
    star.visible = Boolean(way) && way.distance > STAR_NEAR;
    if (!star.visible) return;
    star.position.set(target.x, Math.max(heightAt(target.x, target.z), 0) + STAR_HEIGHT, target.z);
    star.scale.setScalar(Math.max(1, way.distance * STAR_SHARE));
  }

  function nextToOpa() {
    const dx = grandpa.position.x - player.pos.x, dz = grandpa.position.z - player.pos.z;
    const distance = Math.hypot(dx, dz);
    return distance < TALK_REACH && -(dx * Math.sin(player.yaw) + dz * Math.cos(player.yaw)) / (distance || 1) > FACING;
  }

  return {
    get active() { return chapter < QUESTS.length; },
    start() { started = true; },
    // E next to opa: he tells it once more
    source: {
      prompt: () => (nextToOpa() ? 'praten met opa 👴' : null),
      act: () => speak(quest()?.say ?? THE_END),
    },
    // `busy`: something big is happening, so opa waits; `onMoon`: no arrows up there
    update(dt, { busy, onMoon }) {
      if (!started) return;
      if (explained && quest().done(game)) finish();
      showGoal(onMoon);
      if (explained || busy) return;
      wait -= dt;
      if (wait > 0) return;
      skipDone();
      if (quest()) explain();
      else if (!ended) {
        ended = true;
        speak(THE_END);
        hud.celebrate('🏆 Je hebt het hele avontuur uitgespeeld! 🎉');
      }
    },
  };
}
