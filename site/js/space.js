// A trip into space: first to the moon, and from there on to the planets. You are
// light there, so you jump high; somebody lives on each of them, and there is
// something to taste. Go home with the rocket whenever you like.
// In space/: worlds.js = where you can go, warp.js = the flight in between.
import { createRocketModel } from './moon/rocket-model.js';
import { createWarp, WARP_SECONDS } from './space/warp.js';
import { WORLDS } from './space/worlds.js';

const EYE = 1.65;
const WALK = 4.5;
const WORLD_RADIUS = 90; // metres you can walk from the middle
const EXPOSURE = 0.9;
const REACH = 3.5;
const ROCKET_SPOT = { x: 0, z: 8 };
const TREAT_HEIGHT = 0.8;
const ARRIVE = 4; // metres in front of the rocket
const GRIP = 9, NO_GRIP = 0.9; // how fast you get up to speed, and stop again
const BOUNCE = 0.82, BOUNCE_FROM = 3; // share of your speed that you get back, from this speed (metres per second)
const FRIEND_FUN = 100, CHAT_FUN = 10;

export function createSpace({ player, camera, renderer, controls, hud, sound, needs, onLeave }) {
  const sceneries = new Map(); // world -> what it looks like, built at the first visit
  const memories = Object.fromEntries(WORLDS.map(({ id }) => [id, { talks: 0, tasted: false, visited: false }]));
  let world = null; // where you are now
  let flight = null; // { to, time } between two planets
  let warp = null;
  let time = 0;
  const pos = { x: 0, y: 0, z: 0 };
  const vel = { x: 0, y: 0, z: 0 };

  const memory = () => memories[world.id];
  const scenery = () => sceneries.get(world);
  const distanceTo = (spot) => Math.hypot(spot.x - pos.x, spot.z - pos.z);
  const nextWorld = () => WORLDS[(WORLDS.indexOf(world) + 1) % WORLDS.length];

  function build(wanted) {
    const made = wanted.create();
    const rocket = createRocketModel();
    rocket.group.position.set(ROCKET_SPOT.x, wanted.height(ROCKET_SPOT.x, ROCKET_SPOT.z), ROCKET_SPOT.z);
    made.scene.add(rocket.group);
    const { at } = wanted.treat;
    made.treat.position.set(at.x, wanted.height(at.x, at.z) + TREAT_HEIGHT, at.z);
    made.treat.visible = !memories[wanted.id].tasted;
    sceneries.set(wanted, made);
  }

  function talk() {
    const { chatter, icon, met } = world.friend;
    const mine = memory();
    hud.speak(`${icon} ${chatter[mine.talks % chatter.length]}`, 5);
    if (mine.talks++ === 0) {
      sound.play('friend');
      needs.delight(FRIEND_FUN);
      hud.celebrate(met);
    } else {
      sound.play('magic');
      needs.delight(CHAT_FUN);
    }
  }

  function taste() {
    memory().tasted = true;
    scenery().treat.visible = false;
    sound.play('eat');
    hud.tell(world.treat.said, 4);
  }

  function leave() {
    world = null;
    document.body.classList.remove('moon');
    hud.showHint(null);
    hud.showPlayHint(null);
    onLeave();
    hud.tell('🌍 Weer thuis! Wat een avontuur!', 4);
  }

  const atRocket = () => distanceTo(ROCKET_SPOT) < REACH;

  // what E does where you stand
  function action() {
    if (flight) return null;
    if (distanceTo(scenery().friend.position) < REACH) return { text: world.friend.prompt, run: talk };
    if (!memory().tasted && distanceTo(world.treat.at) < REACH) return { text: world.treat.prompt, run: taste };
    if (atRocket()) return { text: 'met de raket naar huis 🚀', run: leave };
    return null;
  }

  function landOn(wanted) {
    if (!sceneries.has(wanted)) build(wanted);
    world = wanted;
    memory().visited = true;
    const z = ROCKET_SPOT.z - ARRIVE;
    Object.assign(pos, { x: ROCKET_SPOT.x, z, y: wanted.height(ROCKET_SPOT.x, z) });
    Object.assign(vel, { x: 0, y: 0, z: 0 });
    player.yaw = 0;
    player.pitch = 0.1;
    renderer.toneMappingExposure = EXPOSURE;
    sound.play('magic');
    hud.celebrate(wanted.welcome);
    hud.tell('Je raket staat achter je! Daarmee ga je naar huis, of nog verder. 🚀', 9);
  }

  function walk(dt) {
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    const blend = Math.min(1, (world.slippery ? NO_GRIP : GRIP) * dt);
    vel.x += ((-sin * controls.forward + cos * controls.side) * WALK * (world.slippery ? 1.8 : 1) - vel.x) * blend;
    vel.z += ((-cos * controls.forward - sin * controls.side) * WALK * (world.slippery ? 1.8 : 1) - vel.z) * blend;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    const distance = Math.hypot(pos.x, pos.z);
    if (distance > WORLD_RADIUS) {
      pos.x *= WORLD_RADIUS / distance;
      pos.z *= WORLD_RADIUS / distance;
    }
    jumpAndFall(dt);
    camera.position.set(pos.x, pos.y + EYE, pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    // the camera belongs to the island's scene, so drawing another scene does not
    // move it by itself: without this the picture stays where you took off
    camera.updateMatrixWorld();
  }

  function jumpAndFall(dt) {
    const ground = world.height(pos.x, pos.z);
    if (pos.y <= ground + 0.05 && controls.up) {
      vel.y = world.jump;
      sound.play('jump');
    }
    vel.y -= world.gravity * dt;
    pos.y += vel.y * dt;
    if (pos.y > ground) return;
    pos.y = ground;
    const throwsBack = world.bouncy && vel.y < -BOUNCE_FROM;
    if (throwsBack) sound.play('boing');
    vel.y = throwsBack ? -vel.y * BOUNCE : 0;
  }

  // your friend hops around and keeps looking at you
  function moveFriend() {
    const { friend } = scenery();
    const { at, hop } = world.friend;
    const x = at.x + Math.sin(time * 0.3) * 3, z = at.z + Math.cos(time * 0.23) * 3;
    friend.position.set(x, world.height(x, z) + Math.abs(Math.sin(time * 2)) * hop, z);
    friend.rotation.y = Math.atan2(pos.x - x, pos.z - z);
  }

  function fly(dt) {
    flight.time += dt;
    warp.show(flight.time, flight.to.id, camera);
    if (flight.time < WARP_SECONDS) return;
    const { to } = flight;
    flight = null;
    landOn(to);
  }

  return {
    get active() { return world !== null; },
    // the first trip belongs to opa's story
    get visited() { return memories.moon.visited; },
    get met() { return memories.moon.talks > 0; }, // you met Zoep
    get planetsVisited() { return WORLDS.filter(({ id }) => id !== 'moon' && memories[id].visited).length; },
    get friendCount() { return WORLDS.filter(({ id }) => memories[id].talks > 0).length; },
    // for the friends album
    get album() { return WORLDS.map(({ id, friend: { name, icon } }) => ({ name, emoji: icon, friend: memories[id].talks > 0 })); },
    // what there is to do here
    get goal() {
      if (flight) return `🚀 Op weg naar ${flight.to.name}...`;
      if (memory().talks === 0) return world.friend.find;
      return '🚀 Naar huis (E) of naar een andere planeet (G)';
    },
    save: () => ({ worlds: memories }),
    load({ worlds, ...moon }) {
      // older saves only know the moon, and the oldest only know about Zoep
      const known = worlds ?? { moon: { talks: moon.talks, tasted: moon.ateCheese, visited: moon.visited ?? moon.talks > 0 } };
      for (const [id, data] of Object.entries(known)) Object.assign(memories[id] ?? {}, data);
    },
    get scene() { return flight ? warp.scene : scenery().scene; },
    get hasAction() { return world !== null && action() !== null; },
    get canFlyOn() { return world !== null && !flight && atRocket(); },
    act() { action()?.run(); },
    flyOn() {
      if (flight || !atRocket()) return;
      warp ??= createWarp();
      flight = { to: nextWorld(), time: 0 };
      hud.showHint(null);
      hud.showPlayHint(null);
      sound.play('whoosh');
      hud.tell(`🚀 Op naar ${flight.to.name}! ${flight.to.icon}`, WARP_SECONDS);
    },
    arrive() {
      document.body.classList.add('moon');
      hud.showBuildHint(null);
      hud.showPlayHint(null);
      landOn(WORLDS[0]);
    },
    update(dt) {
      time += dt;
      if (flight) { fly(dt); return; }
      walk(dt);
      moveFriend();
      scenery().update(time, pos);
      hud.showHint(action()?.text ?? null);
      hud.showPlayHint(atRocket() ? `verder vliegen naar ${nextWorld().name} ${nextWorld().icon}` : null);
    },
  };
}
