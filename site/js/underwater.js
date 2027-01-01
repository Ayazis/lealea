// Below the waves: blue haze, beams of light, seaweed, coral, bubbles... and a pirate treasure.
import * as THREE from 'three';
import { clamp, lerp } from './noise.js';
import { WATER_LEVEL } from './world.js';
import { createBubbles } from './underwater/bubbles.js';
import { advanceSeaLight, letWaterChangeTheLight } from './underwater/sea-light.js';
import { createSeabed } from './underwater/seabed.js';
import { createSeabedCarpet } from './underwater/seabed-carpet.js';
import { createManta } from './underwater/manta.js';
import { createShoals } from './underwater/shoals.js';
import { createUnderwaterLight } from './underwater/sunlight.js';
import { createTreasure } from './underwater/treasure.js';

const SHALLOW_BLUE = new THREE.Color('#1c93b4'), DEEP_BLUE = new THREE.Color('#0f5f9c');
const DEEP = 13; // metres
const BLUE_DENSITY = 0.038;
const NIGHT_BRIGHTNESS = 0.12;

letWaterChangeTheLight();

// `game`: { hud, inventory, sound, needs }
export async function createUnderwater(scene, spawn, sky, game) {
  const spawnAngle = Math.atan2(spawn.z, spawn.x);
  const treasure = createTreasure(spawnAngle, game);
  const seabed = await createSeabed(treasure.chest.position);
  const bubbles = createBubbles();
  const light = createUnderwaterLight();
  const carpet = createSeabedCarpet();
  const shoals = createShoals(seabed.reefs);
  const manta = createManta(seabed.reefs, game);
  const onlyBelow = new THREE.Group(); // what you only see with your head under water
  onlyBelow.add(bubbles.group, light.group, carpet.group, shoals.group, manta.body);
  scene.add(seabed.group, treasure.chest, onlyBelow);

  const blue = new THREE.Color();
  function setHaze(under, depth) {
    // at night the water is dark too
    blue.lerpColors(SHALLOW_BLUE, DEEP_BLUE, clamp(depth / DEEP, 0, 1)).multiplyScalar(lerp(NIGHT_BRIGHTNESS, 1, sky.daylight));
    if (under) {
      scene.fog.color.copy(blue);
      scene.fog.density = BLUE_DENSITY;
    }
    scene.background = under ? blue : null;
    sky.dome.visible = !under;
  }

  return {
    chest: treasure.chest,
    source: treasure.source,
    save: treasure.save,
    load: treasure.load,
    thinOut: carpet.thinOut, // fewer plants, for slow computers
    update(dt, camera, swimming) {
      const under = camera.position.y < WATER_LEVEL;
      setHaze(under, WATER_LEVEL - camera.position.y);
      advanceSeaLight(dt, { under, daylight: sky.daylight, sunDir: sky.uniforms.uSunDir.value });
      seabed.update(camera.position);
      onlyBelow.visible = under;
      if (under) {
        bubbles.update(dt, camera.position);
        light.update(camera.position, blue, sky.daylight);
        carpet.update(dt, camera.position);
        shoals.update(dt, camera.position);
        manta.update(dt, camera.position);
      }
      treasure.update(camera.position, under);
      game.hud.showDiveHint({ swimming, under });
    },
  };
}
