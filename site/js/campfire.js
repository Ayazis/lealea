// Campfires: build one from sticks, put it out, and roast meat or fish on it.
// In campfire/: model.js = how it looks, puffs.js = sparks and smoke.
import * as THREE from 'three';
import { rand } from './noise.js';
import { createFirePit, createRoast } from './campfire/model.js';
import { createPuffs } from './campfire/puffs.js';
import { heightAt } from './world.js';

const BUILD_COST = 3;
const REACH = 2.6;
const WARM_REACH = 6;
const ROAST_SECONDS = 6;
const SLOTS = 3;
const PLACE_AHEAD = 1.8;
const KEEP_APART = 4;
const MAX_FIRES = 3;
const HIGHEST_WET_SAND = 0.8;
const LIGHT_POWER = 17;
const LIGHT_REACH = 40; // metres: further away the fire is only drawn, it does not shine
const SMOKE_SECONDS = 1.6;
const NAMES = { leg: 'kippenboutje', fish: 'vis' };

export function createCampfires(scene, player, inventory, tummy, hud, sound, needs) {
  const fires = [];
  const puffs = createPuffs(scene);
  // one light for all fires: more lights would make the game slower each time you build one
  const glow = new THREE.PointLight('#ff9a40', 0, 18, 2);
  scene.add(glow);

  const distanceTo = (fire) => Math.hypot(fire.x - player.pos.x, fire.z - player.pos.z);
  const nearestFire = () => fires.filter((fire) => distanceTo(fire) < REACH).sort((a, b) => distanceTo(a) - distanceTo(b))[0];

  function place(x, z) {
    const pit = createFirePit();
    pit.group.position.set(x, heightAt(x, z), z);
    scene.add(pit.group);
    const fire = { x, z, pit, lit: true, jobs: [], smoke: 0 };
    fires.push(fire);
    return fire;
  }

  // food on the spit: `time` is how long it has been roasting
  function spit(fire, kind, slot, time = 0) {
    const roast = createRoast(kind);
    roast.object.position.copy(fire.pit.spit(slot));
    roast.cook(Math.min(1, time / ROAST_SECONDS));
    fire.pit.group.add(roast.object);
    fire.jobs.push({ kind, slot, roast, time, ready: time >= ROAST_SECONDS });
  }

  function build() {
    place(player.pos.x - Math.sin(player.yaw) * PLACE_AHEAD, player.pos.z - Math.cos(player.yaw) * PLACE_AHEAD);
    inventory.useSticks(BUILD_COST);
    needs.delight(20);
    sound.play('whoosh');
    hud.tell('🔥 Je hebt een kampvuur gemaakt! Wat gezellig!', 3);
  }

  function relight(fire) {
    fire.lit = true;
    fire.pit.setLit(true);
    sound.play('whoosh');
    hud.tell('🔥 Het vuur brandt weer!', 2);
  }

  function putOut(fire) {
    fire.lit = false;
    fire.pit.setLit(false);
    fire.smoke = SMOKE_SECONDS;
    sound.play('psst');
    hud.tell('💨 Pssssst! Het vuur is uit.', 2);
  }

  function startRoasting(fire) {
    const kind = tummy.takeRaw();
    const slot = [...Array(SLOTS).keys()].find((i) => !fire.jobs.some((job) => job.slot === i));
    spit(fire, kind, slot);
    sound.play('sizzle');
    hud.tell(`Je legt een ${NAMES[kind]} op het vuur... 🔥`, 2.5);
  }

  function collect(fire) {
    const job = fire.jobs.find((candidate) => candidate.ready);
    fire.jobs.splice(fire.jobs.indexOf(job), 1);
    fire.pit.group.remove(job.roast.object);
    tummy.addRoasted(job.kind);
    needs.delight(6);
    sound.play('caught');
    hud.tell(`😋 Een heerlijk gebraden ${NAMES[job.kind]}!`, 2.5);
  }

  // what the action button can do here, most important first
  const choices = [
    { prompt: (fire) => fire?.jobs.some((job) => job.ready) && `je gebraden ${NAMES[fire.jobs.find((job) => job.ready).kind]} pakken 😋`, act: collect },
    { prompt: (fire) => fire?.lit && tummy.hasRaw && fire.jobs.length < SLOTS && 'eten roosteren 🍖', act: startRoasting },
    { prompt: (fire) => fire && !fire.lit && 'het vuur weer aansteken 🔥', act: relight },
    { prompt: (fire) => fire?.lit && 'het vuur doven 💨', act: putOut },
  ];

  function canBuild() {
    const ground = heightAt(player.pos.x, player.pos.z);
    return inventory.sticks >= BUILD_COST && fires.length < MAX_FIRES && !player.swimming && ground > HIGHEST_WET_SAND
      && fires.every((fire) => distanceTo(fire) > KEEP_APART);
  }

  function choice() {
    const fire = nearestFire();
    const found = choices.find(({ prompt }) => prompt(fire));
    return found && { fire, ...found, text: found.prompt(fire) };
  }

  function cook(fire, dt) {
    for (const job of fire.jobs) {
      if (!fire.lit || job.ready) continue;
      job.time += dt;
      job.roast.cook(Math.min(1, job.time / ROAST_SECONDS));
      if (job.time < ROAST_SECONDS) continue;
      job.ready = true;
      sound.play('chime');
      if (distanceTo(fire) < 20) hud.tell(`✨ Je ${NAMES[job.kind]} is klaar!`, 2.5);
    }
  }

  function flicker(fire, now) {
    fire.pit.flames.forEach((flame, i) => {
      const wobble = 1 + Math.sin(now * (9 + i * 3) + fire.x) * 0.14 + Math.sin(now * 23 + i) * 0.07;
      flame.scale.set(1 - (wobble - 1) * 0.5, wobble, 1 - (wobble - 1) * 0.5);
      flame.rotation.y = now * (2 + i);
    });
  }

  function shineOnNearest(now) {
    const lit = fires.filter((fire) => fire.lit && distanceTo(fire) < LIGHT_REACH).sort((a, b) => distanceTo(a) - distanceTo(b))[0];
    glow.intensity = lit ? LIGHT_POWER * (0.85 + Math.sin(now * 17) * 0.1 + Math.sin(now * 31) * 0.05) : 0;
    if (lit) glow.position.set(lit.x, heightAt(lit.x, lit.z) + 1, lit.z);
  }

  let nextCrackle = 0;
  return {
    get count() { return fires.length; },
    save: () => fires.map(({ x, z, lit, jobs }) => ({ x, z, lit, jobs: jobs.map(({ kind, slot, time }) => ({ kind, slot, time })) })),
    load(saved) {
      for (const { x, z, lit, jobs } of saved) {
        const fire = place(x, z);
        fire.lit = lit;
        fire.pit.setLit(lit);
        for (const job of jobs) spit(fire, job.kind, job.slot, job.time);
      }
    },
    get spots() { return fires; },
    source: {
      prompt: () => choice()?.text ?? null,
      act() { const picked = choice(); picked?.act(picked.fire); },
    },
    // the building button
    buildSource: {
      prompt: () => (!nearestFire() && canBuild() ? `hier een KAMPVUUR maken (${BUILD_COST} 🪵)` : null),
      act: build,
    },
    // a hut or a warm fire nearby makes sleeping better
    comfortAt(pos) {
      const warm = fires.some((fire) => fire.lit && Math.hypot(fire.x - pos.x, fire.z - pos.z) < WARM_REACH);
      return warm ? { bonus: 0.3, text: '🔥 Lekker warm bij het vuur...' } : { bonus: 0, text: '' };
    },
    update(dt) {
      const now = performance.now() / 1000;
      nextCrackle -= dt;
      for (const fire of fires) {
        cook(fire, dt);
        const near = distanceTo(fire) < LIGHT_REACH;
        const at = new THREE.Vector3(fire.x + rand(-0.2, 0.2), heightAt(fire.x, fire.z) + 0.9, fire.z + rand(-0.2, 0.2));
        if (fire.lit && near) {
          flicker(fire, now);
          if (Math.random() < dt * 6) puffs.spark(at);
          if (nextCrackle <= 0 && distanceTo(fire) < 14) { sound.play('crackle'); nextCrackle = rand(0.15, 0.7); }
        }
        if (fire.smoke > 0) {
          fire.smoke -= dt;
          if (Math.random() < dt * 14) puffs.smoke(at);
        }
      }
      shineOnNearest(now);
      puffs.update(dt);
    },
  };
}
