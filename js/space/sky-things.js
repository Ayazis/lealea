// What hangs in the sky of a planet, and the light that shines there.
import * as THREE from 'three';
import { fbm } from '../noise.js';

// a far planet with cloudy bands in two colours; `ring`: the colour of its ring, if it has one
export function createFarPlanet({ radius, light, dark, ring = null, tilt = 0.4 }) {
  const planet = new THREE.Group();
  const ball = new THREE.SphereGeometry(radius, 48, 32);
  const { position } = ball.attributes;
  const colors = [], a = new THREE.Color(light), b = new THREE.Color(dark), mix = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) / radius, around = Math.atan2(position.getZ(i), position.getX(i));
    mix.lerpColors(a, b, 0.5 + 0.5 * Math.sin(y * 13 + fbm(Math.cos(around) * 2 + y * 3, Math.sin(around) * 2, 3) * 3));
    colors.push(mix.r, mix.g, mix.b);
  }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  planet.add(new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false })));
  if (ring) {
    const band = new THREE.Mesh(new THREE.RingGeometry(radius * 1.35, radius * 2.1, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false }));
    planet.add(band);
  }
  planet.rotation.z = tilt;
  return planet;
}

export function createSunlight(color, power, at) {
  const sun = new THREE.DirectionalLight(color, power);
  sun.position.set(...at);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.08;
  const reach = 60;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
  return sun;
}
