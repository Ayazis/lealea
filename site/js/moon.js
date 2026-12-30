// A trip to the moon: you are very light, so you jump enormously high. Meet
// Zoep, and go home with the rocket whenever you like.
import { createRocketModel } from './moon/rocket-model.js';
import { createMoonScenery, moonHeight, MOON_RADIUS } from './moon/scenery.js';

const EYE = 1.65;
const WALK = 4.5;
const GRAVITY = 3.2, JUMP = 6;
const EXPOSURE = 0.9;
const REACH = 3.5;
const ROCKET_SPOT = { x: 0, z: 8 };
const ALIEN_HOME = { x: 4, z: -10 };
const CHATTER = [
  'Zoep zoep! Hallo, aardbewoner! Wil je mijn vriendje zijn? 💚',
  'Spring eens heel hoog! Joepieee!',
  'Zie je die blauwe bal? Daar woon jij! 🌍',
  'De maan is niet van kaas... behalve dat ene stukje. 🧀',
  'Zoep zoep! Neem je de volgende keer een kokosnoot mee? 🥥',
];

export function createMoon({ player, camera, renderer, controls, hud, sound, needs, onLeave }) {
  let scenery = null; // built at the first visit
  let active = false;
  let time = 0, talks = 0, ateCheese = false;
  let visited = false; // you have been here, with or without meeting Zoep
  const pos = { x: 0, y: 0, z: 0 };
  let velY = 0;

  const distanceTo = (spot) => Math.hypot(spot.x - pos.x, spot.z - pos.z);

  function build() {
    scenery = createMoonScenery();
    const rocket = createRocketModel();
    rocket.group.position.set(ROCKET_SPOT.x, moonHeight(ROCKET_SPOT.x, ROCKET_SPOT.z), ROCKET_SPOT.z);
    scenery.scene.add(rocket.group);
    scenery.cheese.visible = !ateCheese;
  }

  function talk() {
    hud.speak(`👽 ${CHATTER[talks % CHATTER.length]}`, 5);
    if (talks++ === 0) {
      sound.play('friend');
      needs.delight(100);
      hud.celebrate('👽 Zoep is nu je maanvriendje! 💚');
    } else {
      sound.play('magic');
      needs.delight(10);
    }
  }

  function eatCheese() {
    ateCheese = true;
    scenery.cheese.visible = false;
    sound.play('eat');
    hud.tell('🧀 Maankaas! Hij smaakt naar... sterretjes! ✨', 4);
  }

  function leave() {
    active = false;
    document.body.classList.remove('moon');
    hud.showHint(null);
    onLeave();
    hud.tell('🌍 Weer thuis! Wat een avontuur!', 4);
  }

  // what E does where you stand
  function action() {
    if (distanceTo(scenery.alien.position) < REACH) return { text: 'praten met Zoep 👽', run: talk };
    if (!ateCheese && distanceTo(scenery.cheese.position) < REACH) return { text: 'de maankaas proeven 🧀', run: eatCheese };
    if (distanceTo(ROCKET_SPOT) < REACH) return { text: 'met de raket naar huis 🚀', run: leave };
    return null;
  }

  function walk(dt) {
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    pos.x += (-sin * controls.forward + cos * controls.side) * WALK * dt;
    pos.z += (-cos * controls.forward - sin * controls.side) * WALK * dt;
    const distance = Math.hypot(pos.x, pos.z);
    if (distance > MOON_RADIUS) {
      pos.x *= MOON_RADIUS / distance;
      pos.z *= MOON_RADIUS / distance;
    }

    const ground = moonHeight(pos.x, pos.z);
    if (pos.y <= ground + 0.05 && controls.up) {
      velY = JUMP;
      sound.play('jump');
    }
    velY -= GRAVITY * dt;
    pos.y += velY * dt;
    if (pos.y <= ground) {
      pos.y = ground;
      velY = 0;
    }
    camera.position.set(pos.x, pos.y + EYE, pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0);
    // the camera belongs to the island's scene, so drawing the moon does not
    // move it by itself: without this the picture stays where you took off
    camera.updateMatrixWorld();
  }

  // Zoep hops around and keeps looking at you
  function moveAlien() {
    const { alien, earth } = scenery;
    const x = ALIEN_HOME.x + Math.sin(time * 0.3) * 3, z = ALIEN_HOME.z + Math.cos(time * 0.23) * 3;
    alien.position.set(x, moonHeight(x, z) + Math.abs(Math.sin(time * 2)) * 0.9, z);
    alien.rotation.y = Math.atan2(pos.x - x, pos.z - z);
    earth.rotation.y = time * 0.02;
  }

  return {
    get active() { return active; },
    get visited() { return visited; },
    get met() { return talks > 0; }, // you met Zoep
    save: () => ({ talks, ateCheese, visited }),
    load(data) {
      ({ talks, ateCheese } = data);
      visited = data.visited ?? talks > 0; // older saves only know about Zoep
    },
    get scene() { return scenery.scene; },
    get hasAction() { return active && action() !== null; },
    act() { action()?.run(); },
    arrive() {
      if (!scenery) build();
      active = true;
      visited = true;
      document.body.classList.add('moon');
      Object.assign(pos, { x: ROCKET_SPOT.x, z: ROCKET_SPOT.z - 4, y: moonHeight(ROCKET_SPOT.x, ROCKET_SPOT.z - 4) });
      velY = 0;
      player.yaw = 0;
      player.pitch = 0.1;
      renderer.toneMappingExposure = EXPOSURE;
      hud.showBuildHint(null);
      hud.showPlayHint(null);
      sound.play('magic');
      hud.celebrate('🌙 Je bent op de MAAN! Spring maar eens! 🚀');
      hud.tell('Naar huis? Je raket staat achter je! 🚀', 9);
    },
    update(dt) {
      time += dt;
      walk(dt);
      moveAlien();
      hud.showHint(action()?.text ?? null);
    },
  };
}
