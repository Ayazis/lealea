// What you can come across on the bottom of the sea. Add a new surprise here.
// `create(sprite)` gives { object, animate(time) }; the object stands on the sea floor.
import * as THREE from 'three';
import { matte } from '../materials.js';

function part(group, geometry, color, x, y, z, extra) {
  const mesh = new THREE.Mesh(geometry, matte(color, extra));
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

// a few emoji creatures that swim circles at some height
const swimmers = (emoji, { count, size, height, radius, speed }) => (sprite) => {
  const object = new THREE.Group();
  const animals = Array.from({ length: count }, () => {
    const animal = sprite(emoji, size);
    object.add(animal);
    return animal;
  });
  return {
    object,
    animate(time) {
      animals.forEach((animal, i) => {
        const angle = time * speed + (i / count) * Math.PI * 2;
        animal.position.set(Math.cos(angle) * radius, height + Math.sin(time * 1.5 + i * 2) * 0.5, Math.sin(angle) * radius);
      });
    },
  };
};

function wreck() {
  const object = new THREE.Group();
  part(object, new THREE.BoxGeometry(7, 1.6, 2.6), '#6b4526', 0, 0.6, 0).rotation.z = 0.18;
  part(object, new THREE.CylinderGeometry(0.15, 0.2, 5), '#54371f', 0.5, 3, 0).rotation.z = -0.3;
  part(object, new THREE.BoxGeometry(2.4, 1.8, 0.08), '#cfc6ae', 1.4, 3.8, 0).rotation.z = -0.3;
  return { object };
}

function clam() {
  const object = new THREE.Group();
  const shell = new THREE.SphereGeometry(1.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1);
  part(object, shell, '#c98bb4', 0, 0.6, 0).rotation.x = Math.PI;
  const lid = part(object, shell, '#e3a9cc', 0, 1.1, -0.9, { side: THREE.DoubleSide });
  part(object, new THREE.SphereGeometry(0.4, 16, 12), '#fffaf0', 0, 0.7, 0, { emissive: '#8a8470' });
  return { object, animate: (time) => { lid.rotation.x = -0.6 - Math.sin(time) * 0.35; } };
}

function temple() {
  const object = new THREE.Group();
  for (const [x, height] of [[-3, 4], [-1, 2.2], [1, 4], [3, 3]]) {
    part(object, new THREE.CylinderGeometry(0.4, 0.45, height, 10), '#b9b6a4', x, height / 2, 0);
  }
  part(object, new THREE.BoxGeometry(5, 0.5, 1.2), '#a8a594', -1, 4.2, 0);
  return { object };
}

function submarine() {
  const object = new THREE.Group();
  const boat = new THREE.Group();
  part(boat, new THREE.CapsuleGeometry(1.1, 3, 6, 14).rotateZ(Math.PI / 2), '#ffcf26', 0, 0, 0);
  part(boat, new THREE.CylinderGeometry(0.5, 0.6, 1, 12), '#ffcf26', 0, 1.3, 0);
  for (const x of [-1, 0, 1]) part(boat, new THREE.SphereGeometry(0.3, 12, 8), '#bfeaff', x, 0.1, 1.05, { emissive: '#3a7ea0' });
  object.add(boat);
  return { object, animate: (time) => { boat.position.set(Math.sin(time * 0.2) * 6, 4 + Math.sin(time) * 0.3, 0); } };
}

export const KINDS = [
  { name: 'jellyfish', middle: 4, say: '🪼 Glibberige kwallen! Ze dansen op en neer.', create: swimmers('🪼', { count: 6, size: 1.1, height: 4, radius: 3, speed: 0.1 }) },
  { name: 'fish', middle: 3, say: '🐠 Een hele school vissen! Ze zwemmen rondjes.', create: swimmers('🐠', { count: 14, size: 0.6, height: 3, radius: 4, speed: 0.6 }) },
  { name: 'turtles', middle: 3, say: '🐢 Zeeschildpadden! Wat zwemmen ze rustig.', create: swimmers('🐢', { count: 3, size: 1.4, height: 3, radius: 5, speed: 0.15 }) },
  { name: 'whale', middle: 6, say: '🐋 WOW! Een reuzenwalvis! Hij zingt een liedje voor je.', create: swimmers('🐋', { count: 1, size: 7, height: 6, radius: 9, speed: 0.12 }) },
  { name: 'octopus', middle: 1.5, say: '🐙 Een octopus! Hij zwaait met alle acht zijn armen.', create: swimmers('🐙', { count: 1, size: 2.2, height: 1.5, radius: 0.6, speed: 1.2 }) },
  { name: 'crabs', middle: 0.5, say: '🦀 Een krabbendisco! Klik-klak!', create: swimmers('🦀', { count: 7, size: 0.8, height: 0.9, radius: 2.2, speed: 0.9 }) },
  { name: 'mermaid', middle: 3, say: '🧜 Een zeemeermin! "Psst... op de hoogste berg wappert een vlag!"', create: swimmers('🧜', { count: 1, size: 2.4, height: 3, radius: 3, speed: 0.3 }) },
  { name: 'ducks', middle: 1, say: '🦆 Badeendjes?! Op de bodem van de zee?', create: swimmers('🦆', { count: 5, size: 0.8, height: 1, radius: 1.6, speed: 0.2 }) },
  { name: 'wreck', middle: 1.5, say: '⚓ Een gezonken boot! Zou er nog een kapitein zijn?', create: wreck },
  { name: 'clam', middle: 0.8, say: '🦪 Een reuzenschelp met een enorme parel!', create: clam },
  { name: 'temple', middle: 2, say: '🏛️ Een oude stad onder water! Wie woonde hier?', create: temple },
  { name: 'submarine', middle: 4, say: '🟡 Een gele duikboot! Toet toet!', create: submarine },
];
