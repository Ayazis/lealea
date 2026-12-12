import * as THREE from 'three';
import { createTouchControls, IS_TOUCH } from './touch.js';
import { createIsland, createDepthTexture, heightAt } from './world.js';
import { createTrees } from './trees.js';
import { createAnimals } from './animals.js';
import { createWater } from './water.js';
import { createSky } from './sky.js';
import { createUnderwater } from './underwater.js';
import { Player } from './player.js';
import { setupNameField } from './name.js';
import { createHunting } from './hunting.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.75;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 5000);

const sky = createSky(scene);
// image-based lighting: bake the sky into a soft environment so materials pick up real sky colour
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(sky.sky.clone());
  scene.environment = pmrem.fromScene(envScene).texture;
  scene.environmentIntensity = 0.25;
  pmrem.dispose();
}
scene.add(createIsland());
const forest = createTrees();
scene.add(forest.group);
const water = createWater(createDepthTexture());
scene.add(water.mesh);

// water colours follow the sky
water.uniforms.uSunDir.value.copy(sky.sunDir);
water.uniforms.uSkyHorizon.value.copy(sky.horizon);
water.uniforms.uSkyTop.value.copy(sky.top);
water.uniforms.uFogColor.value.copy(sky.horizon);
water.uniforms.uFogDensity.value = sky.fogDensity;

// start on the beach: walk out from the middle until the sand meets the sea
const player = new Player(camera, renderer.domElement);
{
  const a = 2.3; // direction from the island centre
  let r = 0;
  while (heightAt(Math.cos(a) * r, Math.sin(a) * r) > 1.4 && r < 400) r += 0.5;
  const x = Math.cos(a) * (r - 4), z = Math.sin(a) * (r - 4);
  // look along the beach, sea on one side and island on the other
  player.spawnAt(x, z, Math.atan2(-Math.cos(a), Math.sin(a)) + 0.6);
}

const animals = createAnimals(player.pos, player.yaw);
scene.add(animals.group);
const underwater = createUnderwater(scene, player.pos);
const hunting = createHunting(scene, camera, player, animals, renderer.domElement);

player.trees = forest.trees;

// start screen / pause
const overlay = document.getElementById('overlay');
const touchRoot = document.getElementById('touch');
let touch = null;

function showPlaying(playing) {
  overlay.classList.toggle('hidden', playing);
  touchRoot.hidden = !playing || !IS_TOUCH;
  if (!playing) overlay.querySelector('.go').textContent = `${IS_TOUCH ? 'Tik' : 'Klik'} om verder te spelen`;
}

// phones have no pointer lock: there the start screen simply goes away
function play() {
  if (!IS_TOUCH) { renderer.domElement.requestPointerLock(); return; }
  document.documentElement.requestFullscreen?.().catch(() => {}); // fine if the browser says no
  showPlaying(true);
}

function pause() {
  touch.release();
  showPlaying(false);
}

if (IS_TOUCH) {
  document.body.classList.add('touch');
  overlay.querySelector('.go').textContent = 'Tik om te beginnen';
  touch = createTouchControls(touchRoot, renderer.domElement, { player, animals, hunting, pause });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !touchRoot.hidden) pause(); });
}
overlay.addEventListener('click', play);
setupNameField(document.getElementById('name'), overlay.querySelector('.hello'), play);
document.addEventListener('pointerlockchange', () => showPlaying(document.pointerLockElement === renderer.domElement));

// a tall phone screen needs a wider view, or you only see a narrow strip
function fitScreen() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 85 : 70;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
fitScreen();
addEventListener('resize', fitScreen);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt);
  animals.update(dt, player.pos);
  hunting.update(dt);
  touch?.update();
  sky.update(dt, camera);
  water.uniforms.uTime.value += dt;
  underwater.update(dt, camera, player, sky, water);
  renderer.render(scene, camera);
});

// handy for debugging in the console
window.game = { scene, camera, player, animals, underwater, hunting };
