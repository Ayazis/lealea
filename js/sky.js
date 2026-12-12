// Sky dome, sunlight and fog. Fixed sunny late-morning for now.
import * as THREE from 'three';
import { IS_TOUCH } from './touch.js';
import { Sky } from 'three/addons/Sky.js';

export function createSky(scene) {
  const sky = new Sky();
  sky.scale.setScalar(4500);
  const u = sky.material.uniforms;
  u.turbidity.value = 3;
  u.rayleigh.value = 1.2;
  u.mieCoefficient.value = 0.004;
  u.mieDirectionalG.value = 0.85;
  u.cloudCoverage.value = 0.35;
  u.cloudDensity.value = 0.5;
  scene.add(sky);

  // sun high-ish in the sky, coming from the south-west
  const elevation = THREE.MathUtils.degToRad(48);
  const azimuth = THREE.MathUtils.degToRad(215);
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - elevation, azimuth);
  u.sunPosition.value.copy(sunDir);

  const horizon = new THREE.Color('#c4dfee');
  const top = new THREE.Color('#5c97d4');
  scene.fog = new THREE.FogExp2(horizon, 0.0018);

  // soft light from the blue sky above and the warm ground below
  const hemi = new THREE.HemisphereLight('#d6e9ff', '#c2a77a', 0.5);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff1d6', 2.0);
  sun.castShadow = true;
  const shadowSize = IS_TOUCH ? 2048 : 4096; // phones have less graphics memory
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.radius = 3;
  const s = sun.shadow.camera;
  s.left = -60; s.right = 60; s.top = 60; s.bottom = -60; s.near = 1; s.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  return {
    sky, sunDir, horizon, top, fogDensity: scene.fog.density,
    // keep the sky around the camera and the shadow box around the player
    update(dt, camera) {
      u.time.value += dt;
      sky.position.copy(camera.position);
      // snap the shadow box to whole shadow-map texels so shadows don't shimmer while walking
      const texel = 120 / 4096;
      const sx = Math.round(camera.position.x / texel) * texel;
      const sy = Math.round(camera.position.y / texel) * texel;
      const sz = Math.round(camera.position.z / texel) * texel;
      sun.target.position.set(sx, sy, sz);
      sun.position.set(sx, sy, sz).addScaledVector(sunDir, 150);
    },
  };
}
