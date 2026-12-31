// What you see from your seat inside the rocket: a metal wall with a round
// window, and a few blinking buttons.
import * as THREE from 'three';

const DISTANCE = 0.6; // metres in front of your eyes
const WINDOW = 0.29; // radius
const WALL = 4; // half the size of the wall: it has to fill the whole view
const BOLTS = 12;
const BUTTONS = ['#ff4a3a', '#ffd23e', '#4ade6a', '#4ab8ff', '#ff6fd8'];
const BLINKS_PER_SECOND = 2;
const SHRINK = 0.3; // drawn small and close, so it looks the same but is in front of your hands

const flat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function createWall() {
  const wall = new THREE.Shape();
  wall.moveTo(-WALL, -WALL).lineTo(WALL, -WALL).lineTo(WALL, WALL).lineTo(-WALL, WALL);
  wall.holes.push(new THREE.Path().absarc(0, 0, WINDOW, 0, Math.PI * 2, true));
  return new THREE.Mesh(new THREE.ShapeGeometry(wall, 48), flat('#33415a'));
}

function createFrame() {
  const frame = new THREE.Group();
  frame.add(new THREE.Mesh(new THREE.TorusGeometry(WINDOW, 0.025, 12, 48), flat('#c9d3de')));
  const bolt = new THREE.SphereGeometry(0.008, 8, 6);
  for (let i = 0; i < BOLTS; i++) {
    const angle = (i / BOLTS) * Math.PI * 2;
    const mesh = new THREE.Mesh(bolt, flat('#5a6678'));
    mesh.position.set(Math.cos(angle) * WINDOW, Math.sin(angle) * WINDOW, 0.025);
    frame.add(mesh);
  }
  return frame;
}

// `eye`: the camera, or something in the same place
export function createCockpit(eye) {
  const cockpit = new THREE.Group();
  cockpit.scale.setScalar(SHRINK);
  cockpit.position.z = -DISTANCE * SHRINK;
  const button = new THREE.SphereGeometry(0.022, 12, 8);
  const buttons = BUTTONS.map((color, i) => {
    const mesh = new THREE.Mesh(button, flat(color));
    mesh.position.set((i - (BUTTONS.length - 1) / 2) * 0.09, -0.36, 0.01);
    return mesh;
  });
  cockpit.add(createWall(), createFrame(), ...buttons);
  cockpit.visible = false;
  eye.add(cockpit);

  return {
    set visible(shown) { cockpit.visible = shown; },
    // `seconds` since you got in
    blink(seconds) {
      buttons.forEach((mesh, i) => { mesh.visible = Math.floor(seconds * BLINKS_PER_SECOND + i * 0.7) % 3 !== 0; });
    },
  };
}
