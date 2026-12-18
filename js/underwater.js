// Below the waves: blue haze, seaweed, coral, bubbles... and a pirate treasure.
import * as THREE from 'three';
import { lerp } from './noise.js';
import { WATER_LEVEL } from './world.js';
import { createBubbles } from './underwater/bubbles.js';
import { createSeabed } from './underwater/seabed.js';
import { createTreasure } from './underwater/treasure.js';

const BLUE = new THREE.Color('#1a7f9c');
const BLUE_DENSITY = 0.055;
const NIGHT_BRIGHTNESS = 0.12;

export function createUnderwater(scene, spawn, sky, hud) {
  const spawnAngle = Math.atan2(spawn.z, spawn.x);
  const seabed = createSeabed();
  const treasure = createTreasure(spawnAngle, hud);
  const bubbles = createBubbles();
  scene.add(seabed.group, treasure.chest, bubbles.points);

  const blue = new THREE.Color();
  function setHaze(under) {
    // at night the water is dark too
    blue.copy(BLUE).multiplyScalar(lerp(NIGHT_BRIGHTNESS, 1, sky.daylight));
    if (under) {
      scene.fog.color.copy(blue);
      scene.fog.density = BLUE_DENSITY;
    }
    scene.background = under ? blue : null;
    sky.dome.visible = !under;
  }

  return {
    chest: treasure.chest,
    update(dt, camera, swimming) {
      const under = camera.position.y < WATER_LEVEL;
      setHaze(under);
      seabed.update(camera.position);
      bubbles.points.visible = under;
      if (under) {
        bubbles.update(dt, camera.position);
        treasure.update(camera.position);
      }
      hud.showDiveHint({ swimming, under });
    },
  };
}
