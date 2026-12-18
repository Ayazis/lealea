// Sky dome, sunlight, moonlight and fog, following the day cycle.
import * as THREE from 'three';
import { Sky } from 'three/addons/Sky.js';
import { IS_TOUCH } from './device.js';
import { lerp } from './noise.js';
import { createStars } from './stars.js';

const SHADOW_REACH = 60; // metres around the player that get shadows
const SHADOW_PIXELS = IS_TOUCH ? 2048 : 4096; // phones have less graphics memory
const SUN_DISTANCE = 150;
const FOG_DENSITY = 0.0018;
const SUN_POWER = 2.0, SKY_LIGHT_POWER = 0.5, SKY_GLOW = 0.25;
const MOON_POWER = 0.45, MOON_COLOR = '#8fa8ff';
const NIGHT_SKY_LIGHT = 0.16, NIGHT_GLOW = 0.04;
const DAY_EXPOSURE = 0.75, NIGHT_EXPOSURE = 1.25;
const CLEAR_CLOUDS = 0.35;
const RAIN_GREY = new THREE.Color('#8a96a0');

function createDome(sunDir) {
  const dome = new Sky();
  dome.scale.setScalar(4500);
  const u = dome.material.uniforms;
  u.turbidity.value = 3;
  u.rayleigh.value = 1.2;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.85;
  u.cloudCoverage.value = 0.35;
  u.cloudDensity.value = 0.5;
  u.sunPosition.value.copy(sunDir);
  return dome;
}

function createSun() {
  const sun = new THREE.DirectionalLight('#fff1d6', 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_PIXELS, SHADOW_PIXELS);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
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
  scene.environmentIntensity = 0.25;
  pmrem.dispose();
}

export function createSky(scene, renderer, cycle) {
  scene.fog = new THREE.FogExp2(cycle.horizon, FOG_DENSITY);

  const dome = createDome(cycle.sunDir);
  const sun = createSun();
  const moon = new THREE.DirectionalLight(MOON_COLOR, 0);
  // soft light from the blue sky above and the warm ground below
  const skyLight = new THREE.HemisphereLight('#d6e9ff', '#c2a77a', SKY_LIGHT_POWER);
  const stars = createStars(dome);
  scene.add(dome, skyLight, sun, sun.target, moon, moon.target);
  bakeSkyLight(renderer, scene, dome);

  // snap the shadow box to whole shadow-map texels so shadows don't shimmer while walking
  const texel = (2 * SHADOW_REACH) / SHADOW_PIXELS;
  const snap = (v) => Math.round(v / texel) * texel;

  // `gloom` 0..1 is how overcast it is: the weather sets it
  function shine({ sunDir, daylight, night, sunColor, horizon }, gloom) {
    dome.material.uniforms.sunPosition.value.copy(sunDir);
    dome.material.uniforms.cloudCoverage.value = lerp(CLEAR_CLOUDS, 0.95, gloom);
    sun.color.copy(sunColor);
    sun.intensity = SUN_POWER * daylight * (1 - 0.75 * gloom);
    moon.intensity = MOON_POWER * night;
    skyLight.intensity = lerp(NIGHT_SKY_LIGHT, SKY_LIGHT_POWER, daylight);
    scene.environmentIntensity = lerp(NIGHT_GLOW, SKY_GLOW, daylight);
    renderer.toneMappingExposure = lerp(NIGHT_EXPOSURE, DAY_EXPOSURE, daylight);
    scene.fog.color.copy(horizon).lerp(RAIN_GREY, gloom * 0.7 * daylight);
    stars.update(night, sunDir);
  }

  return {
    dome,
    sunDir: cycle.sunDir, horizon: cycle.horizon, top: cycle.top, // the water mirrors these
    fogDensity: FOG_DENSITY, // the weather can make this thicker
    gloom: 0,
    get daylight() { return cycle.daylight; },
    // keep the sky around the camera and the shadow box around the player
    update(dt, { position }) {
      shine(cycle, this.gloom);
      scene.fog.density = this.fogDensity * (1 + 2.5 * this.gloom);
      dome.material.uniforms.time.value += dt;
      dome.position.copy(position);
      sun.target.position.set(snap(position.x), snap(position.y), snap(position.z));
      sun.position.copy(sun.target.position).addScaledVector(cycle.sunDir, SUN_DISTANCE);
      moon.target.position.copy(sun.target.position);
      moon.position.copy(sun.target.position).addScaledVector(cycle.sunDir, -SUN_DISTANCE);
    },
  };
}
