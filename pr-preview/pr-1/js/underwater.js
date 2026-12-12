// Below the waves: blue haze, seaweed, coral, bubbles... and a pirate treasure.
import * as THREE from 'three';
import { WATER_LEVEL } from './world.js';
import { createBubbles } from './underwater/bubbles.js';
import { createSeabed } from './underwater/seabed.js';
import { createTreasure } from './underwater/treasure.js';

const BLUE = new THREE.Color('#1a7f9c');
const BLUE_DENSITY = 0.055;

export function createUnderwater(scene, spawn, skyDome, hud) {
  const spawnAngle = Math.atan2(spawn.z, spawn.x);
  const seabed = createSeabed(spawnAngle);
  const treasure = createTreasure(spawnAngle, hud);
  const bubbles = createBubbles();
  scene.add(seabed, treasure.chest, bubbles.points);

  const airFog = scene.fog.clone();
  function setHaze(under) {
    scene.fog.color.copy(under ? BLUE : airFog.color);
    scene.fog.density = under ? BLUE_DENSITY : airFog.density;
    scene.background = under ? BLUE : null;
    skyDome.visible = !under;
  }

  return {
    chest: treasure.chest,
    update(dt, camera, swimming) {
      const under = camera.position.y < WATER_LEVEL;
      setHaze(under);
      bubbles.points.visible = under;
      if (under) {
        bubbles.update(dt, camera.position);
        treasure.update(camera.position);
      }
      hud.showDiveHint({ swimming, under });
    },
  };
}
