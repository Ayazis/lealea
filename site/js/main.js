// Builds all the parts of the game and wires them together.
import * as THREE from 'three';
import { IS_TOUCH } from './device.js';
import { createStage } from './stage.js';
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
import { createRainbow } from './rainbow.js';
import { createWreck } from './wreck.js';
import { createGrandpa } from './grandpa.js';
import { createPlaces } from './places.js';
import { createUnderwater } from './underwater.js';
import { createHunting } from './hunting.js';
import { createSound } from './sound.js';
import { createStartScreen } from './start-screen.js';
import { setupNameField } from './name.js';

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

const sky = createSky(scene, renderer);
const water = createWater(scene, sky);
const rainbow = createRainbow(scene);
const forest = createTrees();
scene.add(createIsland(), forest.group);

const controls = createControls();
const player = new Player(camera, controls, forest.trees);
spawnOnBeach(player);

// the ship sank: its pieces lie on the beach, and opa is next to you
const places = createPlaces(player);
createWreck(scene, places);
const grandpa = createGrandpa(scene, places.start(0, 2.5));

const sound = createSound(player);
const hud = createHud(document.body, () => sound.play('fanfare'));
const animals = createAnimals(scene, player, hud, sound);
const underwater = createUnderwater(scene, player.pos, sky.dome, hud);
const hunting = createHunting(scene, camera, player, animals, hud, sound, forest.trees);

// ---- controls and start screen ---------------------------------------------

const overlay = document.getElementById('overlay');
const startScreen = createStartScreen(overlay, canvas, (playing) => {
  if (playing) { sound.resume(); touch?.show(); grandpa.greet(); } else { sound.pause(); touch?.hide(); }
});
setupNameField(document.getElementById('name'), overlay.querySelector('.hello'), startScreen.play);

const actions = {
  look: (right, down) => player.look(right, down),
  useHands: hunting.useHands,
  eat: hunting.eat,
  toggleSling: hunting.toggleSling,
  befriend: animals.befriendNearest,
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
  player.update(dt);
  animals.update(dt, player.pos);
  grandpa.update(dt, player.pos);
  rainbow.update(dt, player.pos);
  hunting.update(dt);
  hud.update(dt);
  sound.update(dt, camera);
  touch?.update({ canDive: player.swimming, canBefriend: Boolean(animals.nearest) });
  sky.update(dt, camera);
  underwater.update(dt, camera, player.swimming);
  water.update(dt); // after underwater, which decides the fog
  renderer.render(scene, camera);
});

// handy for debugging in the console
window.game = { scene, camera, player, animals, underwater, hunting, forest };
