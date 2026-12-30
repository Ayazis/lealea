// An umbrella against the rain: P (or ☂️) puts it up or away.
import * as THREE from 'three';
import { createCanopy } from './canopy.js';

const COLORS = ['#b45cff', '#ff7ac8'];
const RADIUS = 0.85;
const TOP = new THREE.Vector3(0.12, 0.95, -1.4); // seen from the camera: just above your view
const HAND = new THREE.Vector3(0.32, -0.5, -0.8);
const STICK_THICKNESS = 0.012;

function createStick() {
  const along = TOP.clone().sub(HAND);
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(STICK_THICKNESS, STICK_THICKNESS, along.length(), 8),
    new THREE.MeshBasicMaterial({ color: '#5a4636' }),
  );
  stick.position.copy(HAND).add(TOP).multiplyScalar(0.5);
  stick.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, along.normalize());
  return stick;
}

export function createUmbrella({ camera, player, weather, hud, sound }) {
  const umbrella = new THREE.Group();
  const canopy = createCanopy(RADIUS, COLORS);
  canopy.position.copy(TOP);
  umbrella.add(canopy, createStick());
  umbrella.visible = false;
  camera.add(umbrella);
  let up = false;

  return {
    get up() { return up; },
    toggle() {
      if (!up && !weather.raining) {
        hud.tell('Het regent niet. Je paraplu blijft lekker thuis! ☀️');
        return;
      }
      up = !up;
      sound.play('whoosh');
      hud.tell(up ? '☂️ Tik, tik, tik... lekker droog onder je paraplu!' : 'Je paraplu is weer dicht.');
    },
    update() {
      if (up && !weather.raining) {
        up = false;
        hud.mention('☂️ Het is droog. Je paraplu gaat weer dicht.');
      }
      umbrella.visible = up && !player.parachuting; // your hands are full then
    },
  };
}
