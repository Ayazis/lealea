// A big balloon high above the building spot, so you can see from anywhere
// that there is something there. What it is, the label only says after `tell()`.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';

const HEIGHT = 10; // metres above the tower: well above the palms
const RADIUS = 2.3;

// drawn after everything else and through the leaves, like opa's star
const bright = (color) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, depthTest: false, transparent: true });

// `tied`: {x, y, z}, where the rope is tied
export function createLaunchBalloon(tied) {
  const group = new THREE.Group();
  group.position.set(tied.x, tied.y, tied.z);

  const balloon = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 20, 14), bright('#ff3b30'));
  ball.scale.y = 1.2;
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.4, 10), bright('#c4271f'));
  knot.position.y = -RADIUS * 1.2 - 0.1;
  const label = textSprite('🚀 Raket', 2);
  label.position.y = -RADIUS * 1.2 - 1.5;
  label.visible = false;
  Object.assign(label.material, { fog: false, depthTest: false });
  balloon.add(ball, knot, label);
  [ball, knot, label].forEach((part, order) => { part.renderOrder = 3 + order; });
  balloon.position.y = HEIGHT;

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, HEIGHT, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  rope.position.y = HEIGHT / 2;
  group.add(rope, balloon);

  return {
    group,
    tell() { label.visible = true; },
    update() { balloon.position.y = HEIGHT + Math.sin(performance.now() * 0.0012) * 0.3; },
  };
}
