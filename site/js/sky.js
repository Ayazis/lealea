// Sky dome, sunlight, moonlight and fog, following the day cycle.
import * as THREE from 'three';
import { IS_TOUCH } from './device.js';
import { lerp, smoothstep } from './noise.js';
import { createDome } from './sky/dome.js';
import { createSkyUniforms, RAIN_GREY } from './sky/sky-shader.js';
import { createStars } from './stars.js';

const SHADOW_REACH = 60; // metres around the player that get shadows
// drawing the shadows of all those leaves is most of the work for each picture, and more pixels hardly look better
const FEW_SHADOW_PIXELS = 2048;
const SHADOW_PIXELS = IS_TOUCH ? FEW_SHADOW_PIXELS : 3072;
const SUN_DISTANCE = 150;
const FOG_DENSITY = 0.0018;
const SUN_POWER = 3.6, SKY_LIGHT_POWER = 1.6, SKY_GLOW = 0.3;
const MOON_POWER = 1.5, MOON_COLOR = '#8fa8ff';
const NIGHT_SKY_LIGHT = 2.6, NIGHT_GLOW = 0.06;
const DAY_EXPOSURE = 1, NIGHT_EXPOSURE = 1.4;
const RAY_POWER = 0.25; // light shafts at noon; a low sun gives stronger ones
const LOW_SUN_RAY_POWER = 0.7;
const GROUND_BOUNCE = new THREE.Color('#c9b184'); // light that comes back from the warm sand

function createSun() {
  const sun = new THREE.DirectionalLight('#fff1d6', SUN_POWER);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
  sun.shadow.radius = 2;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.09;
  Object.assign(sun.shadow.camera, {
    left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 1, far: 400,
  });
  return sun;
}

// image-based lighting: bake the sky into a soft environment so materials pick up real sky colour
function bakeSkyLight(renderer, scene, dome) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyOnly = new THREE.Scene();
  skyOnly.add(dome.clone());
  scene.environment = pmrem.fromScene(skyOnly).texture;
  pmrem.dispose();
}

// `finish` draws the sun rays (see picture/finish.js)
export function createSky(scene, renderer, cycle, finish) {
  scene.fog = new THREE.FogExp2(cycle.horizon, FOG_DENSITY);

  const uniforms = createSkyUniforms(cycle);
  const { dome, drift } = createDome(uniforms);
  const sun = createSun();
  const moon = new THREE.DirectionalLight(MOON_COLOR, 0);
  // soft light from the blue sky above and the warm ground below
  const skyLight = new THREE.HemisphereLight('#ffffff', GROUND_BOUNCE, SKY_LIGHT_POWER);
  const stars = createStars(dome);
  scene.add(dome, skyLight, sun, sun.target, moon, moon.target);
  bakeSkyLight(renderer, scene, dome);

  // snap the shadow box to whole shadow-map texels so shadows don't shimmer while walking
  let texel = (2 * SHADOW_REACH) / SHADOW_PIXELS;
  const snap = (v) => Math.round(v / texel) * texel;

  // `gloom` 0..1 is how overcast it is: the weather sets it
  function shine({ sunDir, daylight, night, sunColor, horizon, top }, gloom) {
    uniforms.uDaylight.value = daylight;
    uniforms.uGloom.value = gloom;
    sun.color.copy(sunColor);
    sun.intensity = SUN_POWER * smoothstep(-0.04, 0.2, sunDir.y) * (1 - 0.75 * gloom);
    moon.intensity = MOON_POWER * night;
    // shadows are lit by the sky, so they take its colour: blue at noon, pink at sunset
    skyLight.color.copy(horizon).lerp(top, 0.25).lerp(RAIN_GREY, gloom * 0.7 * daylight);
    skyLight.groundColor.copy(GROUND_BOUNCE).multiplyScalar(lerp(0.1, 0.8, daylight));
    skyLight.intensity = lerp(NIGHT_SKY_LIGHT, SKY_LIGHT_POWER, daylight);
    scene.environmentIntensity = lerp(NIGHT_GLOW, SKY_GLOW, daylight);
    renderer.toneMappingExposure = lerp(NIGHT_EXPOSURE, DAY_EXPOSURE, daylight);
    scene.fog.color.copy(horizon).lerp(RAIN_GREY, gloom * 0.7 * daylight);
    stars.update(night, sunDir);
    const rays = lerp(LOW_SUN_RAY_POWER, RAY_POWER, Math.min(1, Math.max(0, sunDir.y * 2)));
    finish.aimRays(sunDir, sunColor, dome.visible ? rays * daylight * (1 - gloom) : 0);
  }

  return {
    // rougher shadows, for slow computers
    simplifyShadows() {
      const { shadow } = sun;
      shadow.mapSize.setScalar(FEW_SHADOW_PIXELS);
      shadow.map?.dispose();
      shadow.map = null; // a new one is made for the next picture
      texel = (2 * SHADOW_REACH) / FEW_SHADOW_PIXELS;
    },
    dome,
    uniforms, // the water mirrors these
    fogDensity: FOG_DENSITY, // the weather can make this thicker
    gloom: 0,
    get daylight() { return cycle.daylight; },
    // keep the sky around the camera and the shadow box around the player
    update(dt, { position }) {
      shine(cycle, this.gloom);
      scene.fog.density = this.fogDensity * (1 + 2.5 * this.gloom);
      drift(dt);
      dome.position.copy(position);
      sun.target.position.set(snap(position.x), snap(position.y), snap(position.z));
      sun.position.copy(sun.target.position).addScaledVector(cycle.sunDir, SUN_DISTANCE);
      moon.target.position.copy(sun.target.position);
      moon.position.copy(sun.target.position).addScaledVector(cycle.sunDir, -SUN_DISTANCE);
    },
  };
}
