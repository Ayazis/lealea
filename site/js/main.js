// Builds all the parts of the game and wires them together.
import * as THREE from 'three';
import { IS_TOUCH } from './device.js';
import { createStage } from './stage.js';
import { createDayCycle } from './daycycle.js';
import { createSky } from './sky.js';
import { createIsland } from './island.js';
import { createTrees } from './trees.js';
import { createWater } from './water.js';
import { distanceToHeight, pointAt } from './world.js';
import { createControls } from './controls.js';
import { setupKeyboardAndMouse } from './keyboard.js';
import { createTouchControls } from './touch.js';
import { Player } from './player.js';
import { createHud } from './hud.js';
import { createAnimals } from './animals.js';
import { createWreck } from './wreck.js';
import { createGrandpa } from './grandpa.js';
import { createPlaces } from './places.js';
import { createUnderwater } from './underwater.js';
import { createHunting } from './hunting.js';
import { createSound } from './sound.js';
import { createStartScreen } from './start-screen.js';
import { setupNameField } from './name.js';
import { createNeeds } from './needs.js';
import { createInteractions } from './interactions.js';
import { createInventory } from './inventory.js';
import { createSleep } from './sleep.js';
import { createStreams } from './streams.js';
import { createSticks } from './sticks.js';
import { createCampfires } from './campfire.js';
import { createBuilding } from './building.js';
import { createPetting } from './petting.js';
import { createParrot } from './parrot.js';
import { createSecretAnimals } from './secret-animals.js';
import { createWeather } from './surprises/weather.js';
import { createRainbow } from './surprises/rainbow.js';
import { createBottleMessage } from './surprises/bottle.js';
import { createTreasureChest, findTreasureSpot } from './surprises/treasure-chest.js';
import { createMapScreen } from './surprises/map-screen.js';
import { createCave } from './surprises/cave.js';
import { createArrival } from './arrival.js';
import { createBuildMenu } from './build-menu.js';
import { createGuide, LOCKED_TEXT } from './guide.js';
import { createFlight } from './flight.js';
import { createDolphinRide } from './surprises/dolphin-ride.js';
import { createMountain } from './mountain.js';
import { createHoles } from './holes.js';
import { createWonders } from './underwater/wonders.js';
import { createRocket } from './rocket.js';
import { createMoon } from './moon.js';
import { createStory } from './story.js';
import { createBefriending } from './befriending.js';

const SPAWN_ANGLE = 2.3; // direction from the island centre
const MAX_STEP = 0.05; // seconds; a hiccup must not throw you through the ground

// start on the dry sand, looking along the beach: sea on one side and island on the other
function spawnOnBeach(player) {
  const { x, z } = pointAt(SPAWN_ANGLE, distanceToHeight(SPAWN_ANGLE, 1.4) - 4);
  player.spawnAt(x, z, Math.atan2(-Math.cos(SPAWN_ANGLE), Math.sin(SPAWN_ANGLE)) + 0.6);
}

// ---- the world -------------------------------------------------------------

const { renderer, scene, camera } = createStage(document.body);
const canvas = renderer.domElement;

const cycle = createDayCycle();
const sky = createSky(scene, renderer, cycle);
const water = createWater(scene, sky);
const forest = createTrees();
const island = createIsland();
scene.add(island.group, forest.group);

const controls = createControls();
const solids = [...forest.trees]; // everything you bump into: trunks, and later rocks
const player = new Player(camera, controls, solids);
spawnOnBeach(player);

// the ship sank: its pieces lie on the beach, and opa is next to you
const places = createPlaces(player, forest.trees);
createWreck(scene, places);
const grandpa = createGrandpa(scene, places.start(0, 2.5));

const sound = createSound(player);
const hud = createHud(document.body, () => sound.play('fanfare'));
const needs = createNeeds(hud, sound, (reason) => sleep.faint(reason));
const inventory = createInventory(hud);
const animals = createAnimals(scene, player, hud, sound, needs, forest.trees);
const underwater = createUnderwater(scene, player.pos, sky, hud);
const hunting = createHunting(scene, camera, player, animals, hud, sound, forest.trees, needs, () => sleep.faint('hungry'));
const streams = createStreams(scene, player, hud, sound, needs);
const sticks = createSticks(scene, forest.trees, player, inventory, hud, sound);
const campfires = createCampfires(scene, player, inventory, hunting.tummy, hud, sound, needs);
const building = createBuilding(scene, player, forest.trees, inventory, hud, sound, needs);
const parrot = createParrot(animals, player, hud, sound);
const petting = createPetting(animals, player, sound, needs, hud, parrot.talkTo);

createSecretAnimals(animals, cycle);
const rainbow = createRainbow({ scene, player, cycle, animals, hud, sound, needs, tummy: hunting.tummy, inventory });
const weather = createWeather(scene, camera, sky, cycle, sound, hud, rainbow.start);
const bottle = createBottleMessage({ scene, player, hud, inventory, sound, needs });
const chest = createTreasureChest({ scene, player, hud, sound, needs, tummy: hunting.tummy, spot: findTreasureSpot(player.pos) });
const cave = createCave({ scene, player, solids, trees: forest.trees, hud, sound, needs });
const dolphinRide = createDolphinRide(player, animals, hud, sound, needs);
const mountain = createMountain({ scene, player, controls, hud, sound, needs, tummy: hunting.tummy, canFly: () => guide.has('fly') });
function reshapeGround(x, z, radius) {
  island.reshapeHome(x, z, radius);
  sticks.settle(x, z, radius);
}
const standingThings = () => [chest.spot, ...(cave.site ? [cave.site] : []), rocket.site, ...campfires.spots, ...building.spots, ...streams.paths.flat()];
const holes = createHoles({ scene, player, trees: forest.trees, reshapeGround, keepClear: standingThings, hud, sound, needs });
const wonders = createWonders({ scene, player, hud, sound, needs });
const moon = createMoon({ player, camera, renderer, controls, hud, sound, needs, onLeave: () => rocket.land() });
const rocket = createRocket({ scene, player, solids, trees: forest.trees, inventory, hud, sound, needs, onArrive: moon.arrive });
const mapScreen = createMapScreen(document.getElementById('map'), player, () => [
  ...(chest.found ? [] : [{ ...chest.spot, symbol: '❌' }]),
  ...(cave.found ? [{ x: cave.site.x, z: cave.site.z, symbol: '💎' }] : []),
]);

const arrival = createArrival(player, hud, sound, needs);
const guide = createGuide(hud, () => ({
  hunger: hunting.tummy.level, thirst: needs.level('thirst'), fun: needs.level('fun'), sleep: needs.level('sleep'),
  night: cycle.isNight, sticks: inventory.sticks, fires: campfires.count, raw: hunting.tummy.hasRaw,
  friends: animals.friendCount, hasMap: inventory.hasMap,
}));
const flight = createFlight({ player, camera, controls, hud, sound, needs, busy: () => dolphinRide.riding || sleep.asleep || player.held || mountain.busy || rocket.busy });

function toggleMap() {
  if (inventory.hasMap) mapScreen.toggle();
  else hud.tell('Zoek eerst de flessenpost op het strand! 🍾', 3);
}

function comfortAt(pos) {
  const options = [campfires.comfortAt(pos), building.comfortAt(pos)];
  return { bonus: options.reduce((sum, { bonus }) => sum + bonus, 0), text: options.map(({ text }) => text).filter(Boolean).join(' ') };
}
const sleep = createSleep({ player, cycle, needs, hud, sound, comfortAt, goToBeach: () => spawnOnBeach(player), feed: () => hunting.tummy.wakeUp() });

const story = createStory({
  scene, hud, sound, grandpa,
  game: { player, cycle, flight, inventory, sticks, campfires, streams, animals, needs, bottle, chest, rocket, moon, mountain, sleep: { get rests() { return sleep.rests; } }, tummy: hunting.tummy },
});

// the action button (E) and the building button (B)
const occupied = () => mountain.busy || rocket.busy || sleep.asleep;
const befriending = createBefriending(animals, player, () => story.begun);
const onFoot = (source) => ({ prompt: () => (occupied() ? null : source.prompt()), act: source.act });
const interactions = createInteractions(hud.showHint, { delay: 0.4 });
interactions.add(mountain.source);
interactions.add(rocket.source);
interactions.add(onFoot(befriending.source));
interactions.add(onFoot(dolphinRide.source));
interactions.add(onFoot(rainbow.source));
interactions.add(onFoot(chest.source));
interactions.add(onFoot(bottle.source));
interactions.add(onFoot(campfires.source));
interactions.add(onFoot(holes.source));
interactions.add(onFoot(streams.source));
interactions.add(onFoot(petting.source));
interactions.add(onFoot(sleep.source));
interactions.add(onFoot(story.source));
// (the first lesson comes first: no hints about climbing before you made a friend)
const plays = createInteractions(hud.showPlayHint, { delay: 0.4, calm: () => animals.friendCount > 0 });
plays.add(mountain.playSource);
plays.add(onFoot(hunting.climbSource));
plays.add(onFoot(streams.playSource));
const builds = createInteractions(hud.showBuildHint, { hintSeconds: 6, delay: 1.5, calm: () => player.speed < 0.5 });
const [hutSource, castleSource] = building.sources;
const buildMenu = createBuildMenu(document.getElementById('build-menu'), [
  { label: '🛖 Hutje', cost: '8 🪵', missing: 'Je hebt 8 takken nodig en een boom vlakbij.', can: () => Boolean(hutSource.prompt()), build: hutSource.act },
  { label: '🏰 Zandkasteel', cost: 'gratis', missing: 'Ga op het strand (het zand) staan.', can: () => Boolean(castleSource.prompt()), build: castleSource.act },
  { label: '🔥 Kampvuur', cost: '3 🪵', missing: 'Je hebt 3 takken nodig en droog land, niet te dicht bij een ander vuur.', can: () => Boolean(campfires.buildSource.prompt()), build: campfires.buildSource.act },
  { label: '🕳️ Kuil graven', cost: 'gratis', get missing() { return holes.whyNot(); }, can: holes.canDig, build: holes.dig, hint: 'een kuil graven 🕳️' },
], hud);
// the hint only says that you can build; the menu says what
// digging is nearly always possible, so it has its own words: the building hint
// then shows again as soon as you can really build something
function buildHintText() {
  if (occupied() || !guide.has('build')) return null;
  const possible = buildMenu.options.filter((option) => option.can());
  if (possible.some((option) => !option.hint)) return 'bouwen 🔨';
  return possible[0]?.hint ?? null;
}
builds.add({ prompt: buildHintText, act: buildMenu.toggle });

// ---- controls and start screen ---------------------------------------------

const overlay = document.getElementById('overlay');
const startScreen = createStartScreen(overlay, canvas, (playing) => {
  if (playing) { sound.resume(); touch?.show(); grandpa.greet(); story.start(); } else { sound.pause(); touch?.hide(); hud.showAlbum(animals.album); }
});
setupNameField(document.getElementById('name'), overlay.querySelector('.hello'), startScreen.play);

// on the moon or in a flying rocket there is nothing to do with island things
const onIsland = (act) => (...args) => {
  if (moon.active) hud.tell('Dat kan niet op de maan! 🌙', 2);
  else if (!rocket.busy && !sleep.asleep) act(...args);
};
const actions = {
  look: (right, down) => player.look(right, down),
  // a tap or click also happens while looking around, so on the moon it stays quiet
  useHands: () => { if (!moon.active && !occupied()) hunting.useHands(); },
  eat: onIsland(hunting.eat),
  toggleSling: onIsland(hunting.toggleSling),
  befriend: () => (moon.active ? moon.act() : interactions.act()),
  play: onIsland(plays.act),
  build: onIsland(() => {
    if (mountain.busy) return;
    if (guide.has('build')) buildMenu.toggle();
    else hud.tell(LOCKED_TEXT.build, 3);
  }),
  choose: onIsland((number) => buildMenu.choose(number - 1)),
  toggleFly: onIsland(() => (guide.has('fly') ? flight.toggle() : hud.tell(LOCKED_TEXT.fly, 3))),
  toggleMap: onIsland(toggleMap),
  sleep: onIsland(() => {
    if (mountain.busy) return;
    if (sleep.canSleep()) sleep.source.act();
    else hud.tell('Je bent nog niet moe! Eerst even spelen. 😊');
  }),
  pause: startScreen.pause,
  toggleSound: () => hud.tell(sound.toggleMute() ? '🔇 Geluid uit' : '🔊 Geluid aan', 1.5),
};
setupKeyboardAndMouse(canvas, controls, actions);
const touch = IS_TOUCH ? createTouchControls(document.getElementById('touch'), canvas, controls, actions) : null;
document.body.classList.toggle('touch', IS_TOUCH);

// ---- every frame -----------------------------------------------------------

// what happens between two jobs, as a line on the screen; null = nothing
function surprise() {
  if (weather.raining) return '🌧️ Het regent even!';
  return rainbow.inviting ? '🎁 Zoek het cadeautje onder de regenboog' : null;
}

player.update(0); // puts the camera on the beach, behind the start screen
sky.update(0, camera);
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), MAX_STEP);
  if (!startScreen.playing) {
    pausedFrame(dt);
    return;
  }
  if (moon.active) {
    moonFrame(dt);
    return;
  }
  if (!sleep.asleep) cycle.advance(dt);
  dolphinRide.update(dt);
  if (sleep.asleep) mountain.letGo();
  mountain.update(dt);
  rocket.update(dt);
  player.update(dt);
  animals.update(dt, player.pos);
  grandpa.update(dt, player.pos, story.resting && hud.quiet && !surprise());
  hunting.update(dt);
  streams.update(dt);
  sticks.update(dt);
  campfires.update(dt);
  building.update(dt);
  petting.update(dt);
  parrot.update(dt);
  weather.update(dt, { mayStart: story.resting && hud.quiet && !occupied() });
  rainbow.update(dt);
  bottle.update(dt);
  chest.update(dt);
  cave.update(dt);
  holes.update(dt);
  wonders.update(dt);
  mapScreen.update(dt);
  flight.update(dt);
  // opa does the explaining as long as the story runs; the tips come after it
  guide.update(dt, { busy: () => story.active || !hud.quiet || Boolean(surprise()) || dolphinRide.riding || occupied() });
  story.update(dt, { busy: dolphinRide.riding || occupied(), onMoon: false, surprise: surprise() });
  arrival.update();
  if (!sleep.asleep && !rocket.busy) needs.update(dt, { night: cycle.isNight, swimming: player.swimming });
  sleep.update(dt);
  befriending.update(dt);
  interactions.update(dt);
  builds.update(dt);
  buildMenu.update();
  plays.update(dt);
  hud.update(dt);
  sound.update(dt, camera);
  touch?.update({ canDive: player.swimming || player.flying, canBefriend: interactions.available, canBuild: builds.available, canPlay: plays.available, hasMap: inventory.hasMap, canSleep: sleep.canSleep() });
  sky.update(dt, camera);
  underwater.update(dt, camera, player.swimming);
  water.update(dt); // after underwater, which decides the fog
  renderer.render(scene, camera);
});

// time stands still while you pause, or are still on the start screen: only the sea moves
function pausedFrame(dt) {
  if (!moon.active) water.update(dt);
  renderer.render(moon.active ? moon.scene : scene, camera);
}

function moonFrame(dt) {
  moon.update(dt);
  if (!moon.active) return; // you just went home
  sound.quiet();
  story.update(dt, { busy: true, onMoon: true });
  hud.update(dt);
  document.getElementById('build-menu').hidden = true;
  document.getElementById('map').hidden = true;
  touch?.update({ canDive: false, canBefriend: moon.hasAction, canBuild: false, canPlay: false, hasMap: false, canSleep: false });
  renderer.render(moon.scene, camera);
}

// handy for debugging in the console
window.game = { story, mountain, holes, rocket, moon, guide, streams, actions, weather, rainbow, bottle, chest, cave, dolphinRide, hud, interactions, sound, scene, camera, player, animals, underwater, hunting, forest, cycle, needs, inventory, sleep };
