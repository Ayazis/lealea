// Opa takes you by the hand: he explains one job, the job stays on screen with
// an arrow, and a star floats above the place where you have to be.
import { textSprite } from './animals/text-sprite.js';
import { withName } from './name.js';
import { heightAt } from './world.js';
import { QUESTS, THE_END } from './story/quests.js';

const FIRST_AFTER = 2; // seconds after opa said hello
const NEXT_AFTER = 4; // quiet seconds to enjoy what you just did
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
  let said = ''; // the words he used for it
  let wait = FIRST_AFTER;
  let praise = false; // you did it, but opa did not get to say so yet
  let started = false;
  let ended = false;

  const quest = () => QUESTS[chapter];
  const opaSays = (text) => `👴 Opa: ${withName(text)}`;
  const wordsFor = ({ say }) => (typeof say === 'function' ? say(game) : say);
  const speak = (text) => {
    hud.speak(opaSays(text));
    sound.speak('opa', withName(text));
  };

  function explain() {
    explained = true;
    quest().enter?.(game);
    said = wordsFor(quest());
    speak(said);
    sound.play('chime');
  }

  function finish() {
    // done already? then he need not go on
    hud.endSpeech(opaSays(said));
    sound.hush('opa');
    quest().leave?.(game);
    chapter++;
    explained = false;
    wait = NEXT_AFTER;
    praise = true;
  }

  // waits until you could read what just happened
  function givePraise() {
    if (!hud.mention('✅ Goed gedaan!', 3)) return;
    praise = false;
    sound.play('fanfare');
  }

  // skip what you already did before opa asked
  function skipDone() {
    while (quest()?.done(game)) {
      quest().leave?.(game);
      chapter++;
    }
  }

  // the first job you did not do yet, or his last words when there is none left
  function moveOn() {
    skipDone();
    if (quest()) {
      explain();
      return;
    }
    ended = true;
    speak(THE_END);
    hud.celebrate('🏆 Je hebt het hele avontuur uitgespeeld! 🎉');
  }

  // E next to opa: he tells it once more, and never about something you already did
  function ask() {
    if (explained) speak(said = wordsFor(quest()));
    else if (ended) speak(THE_END);
    else moveOn();
  }

  // `between`: what to show when there is no job right now
  function showGoal(onMoon, between) {
    if (onMoon) {
      hud.showGoal(game.moon.goal);
      star.visible = false;
      return;
    }
    const target = quest()?.target?.(game);
    if (!explained || !quest()) {
      hud.showGoal(between);
      star.visible = false;
      return;
    }
    const way = target && directionTo(player, target);
    const text = quest().goal(game);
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
    get active() { return !ended; }, // until opa said his last words
    start() { started = true; },
    save: () => ({ chapter, ended }),
    load(data) { ({ chapter, ended } = data); }, // opa explains the job once more
    // no job right now: time for rain, a rainbow or a chat
    get resting() { return started && !explained; },
    // E next to opa: he tells it once more
    source: {
      prompt: () => (nextToOpa() ? 'praten met opa 👴' : null),
      act: ask,
    },
    // `busy`: something big is happening, so opa waits; `onMoon`: no arrows up there;
    // `surprise`: what is going on between two jobs (a text), or null; `sideJob`: a job that is not opa's
    update(dt, { busy, onMoon, surprise = null, sideJob = null }) {
      if (!started) return;
      if (explained && quest().done(game)) finish();
      showGoal(onMoon, surprise ?? sideJob);
      if (praise) givePraise();
      if (explained || busy || surprise || grandpa.chatting || !hud.quiet) return;
      wait -= dt;
      if (wait <= 0 && !ended) moveOn();
    },
  };
}
