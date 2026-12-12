// Sky dome, sunlight and fog. Fixed sunny late-morning for now.
import * as THREE from 'three';
import { Sky } from 'three/addons/Sky.js';
import { IS_TOUCH } from './device.js';

const SHADOW_REACH = 60; // metres around the player that get shadows
const SHADOW_PIXELS = IS_TOUCH ? 2048 : 4096; // phones have less graphics memory
const SUN_DISTANCE = 150;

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

export function createSky(scene, renderer) {
  // sun high-ish in the sky, coming from the south-west
  const elevation = THREE.MathUtils.degToRad(48);
  const azimuth = THREE.MathUtils.degToRad(215);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - elevation, azimuth);
  const horizon = new THREE.Color('#c4dfee');
  const top = new THREE.Color('#5c97d4');
  scene.fog = new THREE.FogExp2(horizon, 0.0018);

  const dome = createDome(sunDir);
  const sun = createSun();
  // soft light from the blue sky above and the warm ground below
  const skyLight = new THREE.HemisphereLight('#d6e9ff', '#c2a77a', 0.5);
  scene.add(dome, skyLight, sun, sun.target);
  bakeSkyLight(renderer, scene, dome);

  // snap the shadow box to whole shadow-map texels so shadows don't shimmer while walking
  const texel = (2 * SHADOW_REACH) / SHADOW_PIXELS;
  const snap = (v) => Math.round(v / texel) * texel;

  return {
    dome, sunDir, horizon, top,
    // keep the sky around the camera and the shadow box around the player
    update(dt, { position }) {
      dome.material.uniforms.time.value += dt;
      dome.position.copy(position);
      sun.target.position.set(snap(position.x), snap(position.y), snap(position.z));
      sun.position.copy(sun.target.position).addScaledVector(sunDir, SUN_DISTANCE);
    },
  };
}
