import * as THREE from 'three';
import { createIsland, createDepthTexture, heightAt } from './world.js';
import { createWater } from './water.js';
import { createSky } from './sky.js';
import { Player } from './player.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 5000);

const sky = createSky(scene);
scene.add(createIsland());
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

// start screen / pause
const overlay = document.getElementById('overlay');
overlay.addEventListener('click', () => renderer.domElement.requestPointerLock());
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  overlay.classList.toggle('hidden', locked);
  if (!locked) overlay.querySelector('.go').textContent = 'Klik om verder te spelen';
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt);
  sky.update(dt, camera);
  water.uniforms.uTime.value += dt;
  renderer.render(scene, camera);
});

// handy for debugging in the console
window.game = { scene, camera, player };
