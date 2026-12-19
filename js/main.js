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
import { createIslandRainbow } from './island-rainbow.js';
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
const islandRainbow = createIslandRainbow(scene);
const forest = createTrees();
scene.add(createIsland(), forest.group);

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
const flight = createFlight({ player, camera, controls, hud, sound, needs, busy: () => dolphinRide.riding || sleep.asleep || player.held });

function toggleMap() {
  if (inventory.hasMap) mapScreen.toggle();
  else hud.tell('Je hebt nog geen schatkaart. Zoek de flessenpost op het strand! 🍾', 3);
}

function comfortAt(pos) {
  const options = [campfires.comfortAt(pos), building.comfortAt(pos)];
  return { bonus: options.reduce((sum, { bonus }) => sum + bonus, 0), text: options.map(({ text }) => text).filter(Boolean).join(' ') };
}
const sleep = createSleep({ player, cycle, needs, hud, sound, comfortAt, goToBeach: () => spawnOnBeach(player), feed: () => hunting.tummy.wakeUp() });

// stand still next to an animal for a moment and it becomes your friend by itself
const BEFRIEND_AFTER = 1.2;
let waitedNear = 0;
function autoBefriend(dt) {
  waitedNear = animals.nearest && player.speed < 0.5 ? waitedNear + dt : 0;
  if (waitedNear < BEFRIEND_AFTER) return;
  waitedNear = 0;
  animals.befriendNearest();
}

// the action button (E) and the building button (B)
const interactions = createInteractions(hud.showHint, { delay: 0.4 });
interactions.add({ prompt: () => animals.nearest && `word vriendjes met ${animals.nearest.name}`, act: animals.befriendNearest });
interactions.add(dolphinRide.source);
interactions.add(rainbow.source);
interactions.add(chest.source);
interactions.add(bottle.source);
interactions.add(campfires.source);
interactions.add(streams.source);
interactions.add(petting.source);
interactions.add(sleep.source);
const plays = createInteractions(hud.showPlayHint, { delay: 0.4 });
plays.add(hunting.climbSource);
plays.add(streams.playSource);
const builds = createInteractions(hud.showBuildHint, { hintSeconds: 6, delay: 1.5, calm: () => player.speed < 0.5 });
const [hutSource, castleSource] = building.sources;
const buildMenu = createBuildMenu(document.getElementById('build-menu'), [
  { label: '🛖 Hutje', cost: '8 🪵', missing: 'Je hebt 8 takken nodig en een boom vlakbij.', can: () => Boolean(hutSource.prompt()), build: hutSource.act },
  { label: '🏰 Zandkasteel', cost: 'gratis', missing: 'Ga op het strand (het zand) staan.', can: () => Boolean(castleSource.prompt()), build: castleSource.act },
  { label: '🔥 Kampvuur', cost: '3 🪵', missing: 'Je hebt 3 takken nodig en droog land, niet te dicht bij een ander vuur.', can: () => Boolean(campfires.buildSource.prompt()), build: campfires.buildSource.act },
], hud);
// the hint only says that you can build; the menu says what
builds.add({ prompt: () => guide.has('build') && buildMenu.options.some((option) => option.can()) && 'bouwen 🔨', act: buildMenu.toggle });

// ---- controls and start screen ---------------------------------------------

const overlay = document.getElementById('overlay');
const startScreen = createStartScreen(overlay, canvas, (playing) => {
  if (playing) { sound.resume(); touch?.show(); grandpa.greet(); } else { sound.pause(); touch?.hide(); hud.showAlbum(animals.album); }
});
setupNameField(document.getElementById('name'), overlay.querySelector('.hello'), startScreen.play);

const actions = {
  look: (right, down) => player.look(right, down),
  useHands: hunting.useHands,
  eat: hunting.eat,
  toggleSling: hunting.toggleSling,
  befriend: interactions.act,
  play: plays.act,
  build: () => (guide.has('build') ? buildMenu.toggle() : hud.tell(LOCKED_TEXT.build, 3)),
  choose: (number) => buildMenu.choose(number - 1),
  toggleFly: () => (guide.has('fly') ? flight.toggle() : hud.tell(LOCKED_TEXT.fly, 3)),
  toggleMap,
  sleep: () => (sleep.canSleep() ? sleep.source.act() : hud.tell('Je bent nog niet moe! Eerst even spelen. 😊')),
  pause: startScreen.pause,
  toggleSound: () => hud.tell(sound.toggleMute() ? '🔇 Geluid uit' : '🔊 Geluid aan', 1.5),
};
setupKeyboardAndMouse(canvas, controls, actions);
const touch = IS_TOUCH ? createTouchControls(document.getElementById('touch'), canvas, controls, actions) : null;
document.body.classList.toggle('touch', IS_TOUCH);

// ---- every frame -----------------------------------------------------------

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), MAX_STEP);
  if (!sleep.asleep) cycle.advance(dt);
  dolphinRide.update(dt);
  player.update(dt);
  animals.update(dt, player.pos);
  grandpa.update(dt, player.pos);
  islandRainbow.update(dt, player.pos);
  hunting.update(dt);
  streams.update(dt);
  sticks.update(dt);
  campfires.update(dt);
  building.update(dt);
  petting.update(dt);
  parrot.update(dt);
  weather.update(dt);
  rainbow.update(dt);
  bottle.update(dt);
  chest.update(dt);
  cave.update(dt);
  mapScreen.update(dt);
  flight.update(dt);
  guide.update(dt, { busy: () => sleep.asleep || dolphinRide.riding });
  arrival.update();
  if (!sleep.asleep) needs.update(dt, { night: cycle.isNight, swimming: player.swimming });
  sleep.update(dt);
  autoBefriend(dt);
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

// handy for debugging in the console
window.game = { guide, streams, actions, weather, rainbow, bottle, chest, cave, dolphinRide, hud, interactions, sound, scene, camera, player, animals, underwater, hunting, forest, cycle, needs, inventory, sleep };
