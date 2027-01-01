// Builds all the parts of the game and wires them together.
import * as THREE from 'three';
import { IS_TOUCH } from './device.js';
import { createStage } from './stage.js';
import { createDayCycle } from './daycycle.js';
import { createSky } from './sky.js';
import { createIsland } from './island.js';
import { createTrees } from './trees.js';
import { createWater } from './water.js';
import { distanceToHeight, ISLAND, pointAt } from './world.js';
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
import { createTreasureChest, findTreasureSpot, SQUIRREL_LOOT } from './surprises/treasure-chest.js';
import { createMapScreen } from './surprises/map-screen.js';
import { createCave } from './surprises/cave.js';
import { createArrival } from './arrival.js';
import { createBuildMenu } from './build-menu.js';
import { createGuide } from './guide.js';
import { createFlight } from './flight.js';
import { createParachute } from './parachute.js';
import { createUmbrella } from './umbrella.js';
import { createDolphinRide } from './surprises/dolphin-ride.js';
import { createMountain } from './mountain.js';
import { createHoles } from './holes.js';
import { createWonders } from './underwater/wonders.js';
import { createRocket } from './rocket.js';
import { createSpace } from './space.js';
import { FLOOR_RADIUS } from './moon/launch-site.js';
import { createStory } from './story.js';
import { createBefriending } from './befriending.js';
import { breathe } from './loading.js';
import { loading, overlay, saveGame } from './session.js';
import { sculptAll } from './animals/models.js';
import { createBoat } from './boat.js';
import { createFishing } from './fishing.js';
import { createGameSpeed, MAX_STEP } from './game-speed.js';
import { createCity } from './city.js';
import { createFarms } from './farms.js';
import { createFruit } from './fruit.js';
import { createTreeTops } from './tree-tops.js';
import { createHollowTree, findHollowTreeSpot } from './surprises/hollow-tree.js';
import { createDiving } from './diving.js';
import { createBricks } from './bricks.js';
import { BRICKS_PER_STEP, createHouse } from './house.js';
import { createWardrobe } from './wardrobe.js';
import { createSignpost, otherLands } from './signpost.js';
import { mulberry32 } from './noise.js';
import { createQualityGuard } from './picture/quality.js';
import { createShadowSaver } from './picture/shadows.js';
import { advanceWind } from './nature/wind.js';
import { createUndergrowth } from './nature/undergrowth.js';
import { createFireflies } from './nature/fireflies.js';

const SPAWN_ANGLE = 2.3; // direction from the island centre
const AUTOSAVE_SECONDS = 10;
const LONGEST_PAINTING = 30; // seconds to wait for the graphics card
const PAUSED_PICTURE_SECONDS = 1 / 12; // behind the start screen a few pictures per second are enough

// start on the dry sand, looking along the beach: sea on one side and island on the other
function spawnOnBeach(player) {
  const { x, z } = pointAt(SPAWN_ANGLE, distanceToHeight(SPAWN_ANGLE, 1.4) - 4);
  player.spawnAt(x, z, Math.atan2(-Math.cos(SPAWN_ANGLE), Math.sin(SPAWN_ANGLE)) + 0.6);
}

// ---- the world -------------------------------------------------------------

// each place that is picked by chance gets its own dice, so it stays where it was
const dice = (number) => mulberry32(saveGame.seed + number);

const { renderer, scene, camera, finish } = createStage(document.body);
const canvas = renderer.domElement;
const shadows = createShadowSaver(renderer);

const cycle = createDayCycle();
const sky = createSky(scene, renderer, cycle, finish);
await loading.show(0.15, '🌴 Palmbomen planten...');
const forest = await createTrees();
await loading.show(0.22, '🏝️ Eilanden uit de zee duwen...');
const island = await createIsland();
await loading.show(0.4, '🌊 De zee vol laten lopen...');
const water = createWater(scene, sky, island);
scene.add(island.group, forest.group);

const controls = createControls();
const solids = [...forest.trees]; // everything you bump into: trunks, and later rocks
const player = new Player(camera, controls, solids);
spawnOnBeach(player);

// the ship sank: its pieces lie on the beach, and opa is next to you
const places = createPlaces(player, forest.trees);
createWreck(scene, places);
createSignpost(scene, places.start(9, -6));
const sound = createSound(player);
await loading.show(0.45, '👴 Opa wakker maken...');
const grandpa = createGrandpa(scene, places.start(0, 2.5), sound);
const hud = createHud(document.body, () => sound.play('fanfare'));
const needs = createNeeds(hud, sound, (reason) => sleep.faint(reason));
const inventory = createInventory(hud);
await loading.show(0.5, '🐵 De dieren roepen...');
await sculptAll(breathe);
const animals = createAnimals(scene, player, hud, sound, needs, forest.trees);
await loading.show(0.62, '🐠 Vissen in het water zetten...');
const underwater = await createUnderwater(scene, player.pos, sky, { hud, inventory, sound, needs });
await loading.show(0.7, '🥥 Kokosnoten ophangen...');
const hunting = createHunting(scene, camera, player, animals, hud, sound, forest.trees, needs, () => sleep.faint('hungry'), () => treeTops.arrive());
const treeTops = createTreeTops({ player, trees: forest.trees, hud, sound, needs });
await breathe();
const streams = createStreams(scene, player, hud, sound, needs);
const sticks = createSticks(scene, forest.trees, player, inventory, hud, sound);
const campfires = createCampfires(scene, player, inventory, hunting.tummy, hud, sound, needs);
const building = createBuilding(scene, player, forest.trees, inventory, hud, sound, needs);
const parrot = createParrot(animals, player, hud, sound);
const petting = createPetting(animals, player, sound, needs, hud, parrot.talkTo);

createSecretAnimals(animals, cycle);
await breathe();
const rainbow = createRainbow({ scene, player, cycle, animals, hud, sound, needs, tummy: hunting.tummy, inventory });
const weather = createWeather(scene, camera, sky, cycle, sound, hud, rainbow.start);
const bottle = createBottleMessage({ scene, player, hud, inventory, sound, needs });
const chest = createTreasureChest({ scene, player, inventory, hud, sound, needs, tummy: hunting.tummy, spot: findTreasureSpot(player.pos, dice(1)) });
const cave = createCave({ scene, player, solids, trees: forest.trees, hud, sound, needs, rng: dice(2) });
const dolphinRide = createDolphinRide(player, animals, hud, sound, needs);
await breathe();
const mountain = createMountain({ scene, player, controls, hud, sound, needs, tummy: hunting.tummy });
// `dug`: brown earth instead of grass
function reshapeGround(x, z, radius, dug = true) {
  undergrowth.refresh(x, z);
  island.reshapeHome(x, z, radius, dug);
  sticks.settle(x, z, radius);
  bricks.settle(x, z, radius);
}
function chopTree(tree) {
  forest.fell(tree);
  if (!tree.crown) return;
  hunting.forgetPalm(tree);
  animals.loseHome(tree);
}
// places that were there before you: the treasures, the cave, the rocket and the hollow tree
const specialPlaces = () => [chest.spot, squirrelChest.spot, ...(cave.site ? [cave.site] : []), rocket.site, hollowTreeSpot];
const standingThings = () => [...specialPlaces(), ...house.clearSpots, ...fruit.spots, ...campfires.spots, ...building.spots, ...streams.paths.flat()];
const holes = createHoles({ scene, player, trees: forest.trees, reshapeGround, keepClear: standingThings, hud, sound, needs });
const wonders = createWonders({ scene, player, hud, sound, needs });
const moon = createSpace({ player, camera, renderer, controls, hud, sound, needs, onLeave: () => rocket.land() });
const rocket = createRocket({ scene, camera, player, solids, trees: forest.trees, inventory, hud, sound, needs, onArrive: () => { finish.noRays(); moon.arrive(); }, rng: dice(3) });
const squirrelChest = createTreasureChest({ scene, player, inventory, hud, sound, needs, tummy: hunting.tummy, spot: findTreasureSpot(player.pos, dice(5)), loot: SQUIRREL_LOOT, hidden: true });
const hollowTreeSpot = findHollowTreeSpot(player.pos, forest.trees, [chest.spot, squirrelChest.spot, rocket.site, ...(cave.site ? [cave.site] : [])], dice(4));
await loading.show(0.76, '🍓 Aardbeien rood verven...');
const fruit = createFruit({ scene, player, trees: forest.trees, solids, taken: specialPlaces(), tummy: hunting.tummy, hud, sound, needs });
await loading.show(0.8, '🐮 Koeien melken...');
const farms = createFarms({ scene, player, cycle, animals, inventory, pickFruit: fruit.pick, hud, sound, needs });
await breathe();
const diving = createDiving({ scene, player, places, hud, sound, needs });
const bricks = createBricks({ scene, player, inventory, hud, sound });
const house = createHouse({ scene, player, trees: forest.trees, chopTree, reshapeGround, keepClear: () => [...specialPlaces(), ...fruit.spots, ...holes.spots, ...campfires.spots, ...building.spots, ...streams.paths.flat()], cycle, inventory, hud, sound, needs });
const wardrobe = createWardrobe({ cycle, grandpa, wear: hunting.wear, hud, sound, needs });
await breathe();
const hollowTree = createHollowTree({
  scene, player, solids, spot: hollowTreeSpot, chest: squirrelChest, inventory, hud, sound, needs,
  game: { treeTops, fruit, diving, building, house, farms, space: moon },
});
await loading.show(0.85, '🏙️ De stad bouwen...');
const city = createCity({ scene, player, cycle, hud, sound, needs, tummy: hunting.tummy });
// no grass in the water, in the fire or through the floor of your hut
const clearAround = (clear) => ({ x, z }) => ({ x, z, clear });
const undergrowth = createUndergrowth(scene, () => [
  ...streams.paths.flat().map(clearAround(1.05)), ...campfires.spots.map(clearAround(1)), ...building.spots.map(clearAround(2.4)),
  clearAround(1.8)(chest.spot), clearAround(FLOOR_RADIUS)(rocket.site), ...(cave.site ? [cave.site] : []).map(clearAround(3)),
  clearAround(1.8)(hollowTreeSpot), clearAround(1.8)(squirrelChest.spot), ...house.clearSpots,
]);
const fireflies = createFireflies(scene);
const mapScreen = createMapScreen(document.getElementById('map'), player, () => [
  ...(chest.found || !inventory.hasMap ? [] : [{ ...chest.spot, symbol: '❌' }]),
  ...(squirrelChest.found || squirrelChest.secret ? [] : [{ ...squirrelChest.spot, symbol: '🌰' }]),
  ...(hollowTree.found ? [{ ...hollowTreeSpot, symbol: '🦉' }] : []),
  ...(house.spot ? [{ ...house.spot, symbol: '🏠' }] : []),
  ...(cave.found ? [{ x: cave.site.x, z: cave.site.z, symbol: '💎' }] : []),
], otherLands(ISLAND));
const hasAnyMap = () => inventory.hasMap || hollowTree.found; // from the bottle, or from the hollow tree

const arrival = createArrival(player, hud, sound, needs);
const guide = createGuide(hud, () => ({
  hunger: hunting.tummy.level, thirst: needs.level('thirst'), fun: needs.level('fun'), sleep: needs.level('sleep'),
  night: cycle.isNight, sticks: inventory.sticks, fires: campfires.count, raw: hunting.tummy.hasRaw,
  friends: animals.friendCount, hasMap: hasAnyMap(), bricks: inventory.bricks, hollowTree: hollowTree.found,
}));
const flight = createFlight({ player, camera, controls, hud, sound, needs, busy: () => dolphinRide.riding || sleep.asleep || player.held || mountain.busy || rocket.busy || city.riding });
const parachute = createParachute({ player, camera, hud, sound, needs });
const umbrella = createUmbrella({ camera, player, weather, hud, sound });
const boat = createBoat({ scene, player, places, inventory, hud, sound, needs });
const fishing = createFishing({ scene, camera, player, inventory, tummy: hunting.tummy, hud, sound, needs });

function toggleMap() {
  if (hasAnyMap()) mapScreen.toggle();
  else hud.tell('Zoek eerst de flessenpost op het strand! 🍾', 3);
}

function comfortAt(pos) {
  const options = [campfires.comfortAt(pos), building.comfortAt(pos), house.comfortAt(pos)];
  return { bonus: options.reduce((sum, { bonus }) => sum + bonus, 0), text: options.map(({ text }) => text).filter(Boolean).join(' ') };
}
const sleep = createSleep({ player, cycle, needs, hud, sound, comfortAt, goToBeach: () => spawnOnBeach(player), feed: () => hunting.tummy.wakeUp(), onBedtime: wardrobe.getReadyForBed });

const story = createStory({
  scene, hud, sound, grandpa,
  game: { player, cycle, flight, inventory, sticks, campfires, streams, animals, needs, bottle, chest, rocket, moon, mountain, sleep: { get rests() { return sleep.rests; } }, tummy: hunting.tummy },
});

// the action button (E) and the building button (B)
const occupied = () => mountain.busy || rocket.busy || city.riding || sleep.asleep;
const befriending = createBefriending(animals, player);
const onFoot = (source) => ({ prompt: () => (occupied() ? null : source.prompt()), act: source.act });
const interactions = createInteractions(hud.showHint, { delay: 0.4 });
interactions.add(mountain.source);
interactions.add(rocket.source);
interactions.add(city.source);
interactions.add(onFoot(hunting.treeTopSource));
interactions.add(onFoot(house.source));
interactions.add(onFoot(hollowTree.source));
interactions.add(onFoot(fishing.source));
interactions.add(onFoot(boat.source));
interactions.add(onFoot(befriending.source));
interactions.add(onFoot(farms.source));
interactions.add(onFoot(dolphinRide.source));
interactions.add(onFoot(rainbow.source));
interactions.add(onFoot(chest.source));
interactions.add(onFoot(squirrelChest.source));
interactions.add(onFoot(fruit.source));
interactions.add(onFoot(underwater.source));
interactions.add(onFoot(bottle.source));
interactions.add(onFoot(campfires.source));
interactions.add(onFoot(holes.source));
interactions.add(onFoot(streams.source));
interactions.add(onFoot(petting.source));
interactions.add(onFoot(sleep.source));
interactions.add(onFoot(story.source));
// (the first lesson comes first: no hints about climbing or building before you made a friend)
const plays = createInteractions(hud.showPlayHint, { delay: 0.4, calm: () => animals.friendCount > 0 || player.sailing });
plays.add(onFoot(boat.playSource));
plays.add(mountain.playSource);
plays.add(onFoot(diving.playSource));
plays.add(onFoot(hunting.climbSource));
plays.add(onFoot(streams.playSource));
plays.add(onFoot(wardrobe.source));
const builds = createInteractions(hud.showBuildHint, { hintSeconds: 6, delay: 1.5, checkSeconds: 0.3, calm: () => player.speed < 0.5 && animals.friendCount > 0 });
const [hutSource, castleSource] = building.sources;
const buildMenu = createBuildMenu(document.getElementById('build-menu'), [
  { label: '🛖 Hutje', cost: '8 🪵', missing: 'Je hebt 8 takken nodig en een boom vlakbij.', can: () => Boolean(hutSource.prompt()), build: hutSource.act },
  { label: '🏠 Bakstenen huis', cost: `${BRICKS_PER_STEP} 🧱`, get missing() { return house.whyNot(); }, can: house.canBuildHere, build: house.start },
  { label: '🏰 Zandkasteel', cost: 'gratis', missing: 'Ga op het strand (het zand) staan.', can: () => Boolean(castleSource.prompt()), build: castleSource.act },
  { label: '🔥 Kampvuur', cost: '3 🪵', missing: 'Je hebt 3 takken nodig en droog land, niet te dicht bij een ander vuur.', can: () => Boolean(campfires.buildSource.prompt()), build: campfires.buildSource.act },
  { label: '🎣 Vishengel', cost: fishing.cost, get missing() { return inventory.hasRod ? 'Je hebt al een vishengel!' : 'Je hebt 2 takken nodig.'; }, can: fishing.canMakeRod, build: fishing.makeRod },
  { label: '🕳️ Kuil graven', cost: 'gratis', get missing() { return holes.whyNot(); }, can: holes.canDig, build: holes.dig, hint: 'een kuil graven 🕳️' },
], hud);
// the hint only says that you can build; the menu says what
// digging is nearly always possible, so it has its own words: the building hint
// then shows again as soon as you can really build something
function buildHintText() {
  if (occupied()) return null;
  const possible = buildMenu.options.filter((option) => option.can());
  if (possible.some((option) => !option.hint)) return 'bouwen 🔨';
  return possible[0]?.hint ?? null;
}
builds.add({ prompt: buildHintText, act: buildMenu.toggle });

// ---- saving ----------------------------------------------------------------

// (in this order: the ground first, you last)
saveGame.restore({
  cycle, holes, inventory, tummy: hunting.tummy, needs, story, grandpa, animals, campfires, building, rocket, chest, boat,
  seaTreasure: underwater, bottle, moon, mountain, cave, arrival, guide, sleep, flight, streams,
  squirrelChest, hollowTree, fruit, farms, treeTops, diving, house, wardrobe, player,
});

// not in a flying rocket: you would come back high up in the air
function autosave() {
  if (played && !rocket.busy) saveGame.write();
}
setInterval(() => { if (startScreen.playing) autosave(); }, AUTOSAVE_SECONDS * 1000);
addEventListener('pagehide', autosave);

function saveNow() {
  const saved = !rocket.busy && saveGame.write();
  hud.tell(saved ? '💾 Opgeslagen! De volgende keer speel je hier verder.' : 'Opslaan lukt nu even niet. Probeer het zo nog eens.', 3.5);
}

// ---- controls and start screen ---------------------------------------------

const gameSpeed = createGameSpeed(hud.showSpeed);
let played = false; // only a game you played gets saved
const startScreen = createStartScreen(overlay, canvas, (playing) => {
  if (playing) { played = true; sound.resume(); touch?.show(); grandpa.greet(); story.start(); } else { sound.pause(); touch?.hide(); hud.showAlbum([...animals.album, ...moon.album]); autosave(); }
}, { saved: saveGame.exists });

// on the moon or in a flying rocket there is nothing to do with island things
const onIsland = (act) => (...args) => {
  if (moon.active) hud.tell('Dat kan niet in de ruimte! 🌙', 2);
  else if (!rocket.busy && !sleep.asleep) act(...args);
};
const playOnIsland = onIsland(plays.act);
const actions = {
  look: (right, down) => player.look(right, down),
  // a tap or click also happens while looking around, so on the moon it stays quiet
  useHands: () => { if (!moon.active && !occupied()) hunting.useHands(); },
  eat: onIsland(hunting.eat),
  toggleSling: onIsland(hunting.toggleSling),
  befriend: () => (moon.active ? moon.act() : interactions.act()),
  play: () => (moon.active ? moon.flyOn() : playOnIsland()),
  build: onIsland(() => { if (!mountain.busy && !city.riding) buildMenu.toggle(); }),
  choose: onIsland((number) => buildMenu.choose(number - 1)),
  toggleFly: onIsland(flight.toggle),
  toggleMap: onIsland(toggleMap),
  sleep: onIsland(() => {
    if (mountain.busy || city.riding) return;
    if (sleep.canSleep()) sleep.source.act();
    else hud.tell('In het water kun je niet slapen! Ga eerst naar het strand. 🏖️');
  }),
  toggleUmbrella: onIsland(umbrella.toggle),
  save: saveNow,
  pause: startScreen.pause,
  speedUp: gameSpeed.speedUp,
  slowDown: gameSpeed.slowDown,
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
// the graphics card gets everything ready at its own speed, while you can still type your name
await loading.show(0.9, '🎨 Alles mooi verven...');
await Promise.race([renderer.compileAsync(scene, camera), new Promise((done) => { setTimeout(done, LONGEST_PAINTING * 1000); })]);
await loading.show(1, '✨ Klaar!');
draw(scene);
loading.done();
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const frameSeconds = clock.getDelta();
  if (!startScreen.playing) {
    pausedFrame(Math.min(frameSeconds, MAX_STEP));
    return;
  }
  // (a game that is played extra fast is heavy on purpose)
  if (!moon.active && !gameSpeed.faster) quality.update(frameSeconds);
  const { count, dt } = gameSpeed.stepsFor(frameSeconds);
  let view = null;
  for (let i = 0; i < count; i++) view = moon.active ? moonStep(dt) : islandStep(dt);
  if (view) draw(view);
});

function draw(view) {
  shadows.next();
  renderer.render(view, camera);
}

// the animals, and your friends in space
function showFriends() {
  hud.showFriends(animals.friendCount + moon.friendCount, animals.secretsFound);
}

// everything on the island moves on a bit; returns what to draw
function islandStep(dt) {
  if (!sleep.asleep) cycle.advance(dt);
  dolphinRide.update(dt);
  if (sleep.asleep) mountain.letGo();
  if (sleep.asleep) city.letGo();
  mountain.update(dt);
  rocket.update(dt);
  city.update(dt); // before the player: a bus or train carries you
  farms.update(dt);
  player.update(dt);
  diving.update(dt);
  boat.update(dt);
  fishing.update(dt);
  animals.update(dt, player.pos);
  grandpa.update(dt, player.pos, story.resting && hud.quiet && !surprise());
  hunting.update(dt);
  streams.update(dt);
  sticks.update(dt);
  bricks.update(dt);
  fruit.update(dt);
  house.update(dt);
  wardrobe.update(dt);
  campfires.update(dt);
  building.update(dt);
  petting.update(dt);
  parrot.update(dt);
  weather.update(dt, { mayStart: story.resting && hud.quiet && !occupied() });
  rainbow.update(dt);
  bottle.update(dt);
  chest.update(dt);
  squirrelChest.update(dt);
  hollowTree.update(dt);
  cave.update(dt);
  holes.update(dt);
  wonders.update(dt);
  mapScreen.update(dt);
  flight.update(dt);
  parachute.update(dt);
  umbrella.update();
  // opa does the explaining as long as the story runs; the tips come after it
  guide.update(dt, { busy: () => story.active || !hud.quiet || Boolean(surprise()) || dolphinRide.riding || occupied() });
  story.update(dt, { busy: dolphinRide.riding || occupied(), onMoon: false, surprise: surprise(), sideJob: hollowTree.goal });
  arrival.update();
  if (!sleep.asleep && !rocket.busy) needs.update(dt, { night: cycle.isNight, swimming: player.swimming });
  sleep.update(dt);
  befriending.update(dt);
  interactions.update(dt);
  builds.update(dt);
  buildMenu.update();
  plays.update(dt);
  showFriends();
  hud.update(dt);
  sound.update(dt, camera);
  touch?.update({ canDive: player.swimming || player.flying, canBefriend: interactions.available, canBuild: builds.available, canPlay: plays.available, hasMap: hasAnyMap(), canSleep: sleep.canSleep(), canUmbrella: weather.raining });
  growAndGlow(dt);
  sky.update(dt, camera);
  underwater.update(dt, camera, player.swimming);
  water.update(dt); // after underwater, which decides the fog
  return scene;
}

// all that is alive around you: leaves, grass and the lights of the night
function growAndGlow(dt) {
  advanceWind(dt, player.pos);
  forest.update(camera.position);
  island.update(camera.position);
  undergrowth.update(dt, player.pos);
  fireflies.update(dt, player.pos, cycle.night);
}

// a slow computer gets a simpler picture, bit by bit
const quality = createQualityGuard([
  shadows.start,
  ...(IS_TOUCH ? [] : [sky.simplifyShadows, () => { finish.detailed = false; }]), // (phones already start with this)
  () => renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1)),
  () => { undergrowth.thinOut(0.4); underwater.thinOut(0.4); },
  () => renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 0.75)),
]);

// time stands still while you pause, or are still on the start screen: only the sea moves
let sincePicture = 0;
function pausedFrame(dt) {
  sincePicture += dt;
  if (sincePicture < PAUSED_PICTURE_SECONDS) return;
  if (!moon.active) water.update(sincePicture);
  sincePicture = 0;
  draw(moon.active ? moon.scene : scene);
}

// the same for the moon; null = nothing to draw
function moonStep(dt) {
  moon.update(dt);
  if (!moon.active) return null; // you just went home
  sound.quiet();
  story.update(dt, { busy: true, onMoon: true });
  showFriends();
  hud.update(dt);
  document.getElementById('build-menu').hidden = true;
  document.getElementById('map').hidden = true;
  touch?.update({ canDive: false, canBefriend: moon.hasAction, canBuild: false, canPlay: moon.canFlyOn, hasMap: false, canSleep: false, canUmbrella: false });
  return moon.scene;
}

// handy for debugging in the console (`step` plays on a bit, also while you pause)
window.game = { draw, shadows, island, step: (dt) => (moon.active ? moonStep(dt) : islandStep(dt)), sky, saveGame, building, city, farms, fruit, treeTops, hollowTree, squirrelChest, diving, bricks, house, wardrobe, solids, grandpa, renderer, finish, undergrowth, boat, fishing, buildMenu, story, mountain, holes, rocket, moon, guide, streams, gameSpeed, actions, weather, rainbow, bottle, chest, cave, dolphinRide, hud, interactions, sound, scene, camera, player, animals, underwater, hunting, forest, cycle, needs, inventory, sleep };
