// A message in a bottle on the beach, with a riddle and a treasure map inside.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { distanceToHeight, heightAt, pointAt } from '../world.js';

const ALONG_THE_BEACH = 11; // metres from where you start
const REACH = 2.4;
const RIDDLES = [
  { riddle: 'Ik heb vier pootjes en een schild op mijn rug. Ik heb nooit haast. Wie ben ik?', answer: 'Een schildpad! 🐢' },
  { riddle: 'Ik ben geel en krom, en apen vinden mij heerlijk. Wie ben ik?', answer: 'Een banaan! 🍌' },
  { riddle: 'Ik heb geen benen, maar ik ren de hele dag naar het strand. Wie ben ik?', answer: 'Een golf! 🌊' },
  { riddle: 'Ik heb vleugels en kleurtjes, en ik was eerst een rupsje. Wie ben ik?', answer: 'Een vlinder! 🦋' },
];

function createBottle() {
  const bottle = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: '#7fe0b0', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 });
  const part = (geometry, material, x, y = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(x, y, 0);
    mesh.castShadow = true;
    bottle.add(mesh);
  };
  part(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12), glass, 0);
  part(new THREE.CylinderGeometry(0.03, 0.08, 0.1, 12), glass, 0.22);
  part(new THREE.CylinderGeometry(0.028, 0.028, 0.06, 8), matte('#9a6a3a'), 0.3);
  part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), matte('#f6ecd0'), -0.02);
  bottle.position.y = 0.09;
  return bottle;
}

export function createBottleMessage({ scene, player, hud, inventory, sound, needs }) {
  const spawnAngle = Math.atan2(player.pos.z, player.pos.x);
  const angle = spawnAngle + ALONG_THE_BEACH / Math.hypot(player.pos.x, player.pos.z);
  const spot = pointAt(angle, distanceToHeight(angle, 0.5) - 0.6);
  const group = new THREE.Group();
  const bottle = createBottle();
  const sparkle = textSprite('✨', 0.5, false);
  sparkle.position.y = 0.9;
  group.add(bottle, sparkle);
  group.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
  group.rotation.y = Math.random() * Math.PI;
  scene.add(group);
  let opened = false;
  let age = 0;

  return {
    spot,
    save: () => ({ opened }),
    load(data) {
      opened = data.opened;
      group.visible = !opened;
    },
    source: {
      prompt: () => (!opened && Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z) < REACH ? 'de flessenpost openen 🍾' : null),
      act() {
        opened = true;
        group.visible = false;
        const { riddle, answer } = RIDDLES[Math.floor(Math.random() * RIDDLES.length)];
        inventory.giveMap();
        needs.delight(15);
        sound.play('magic');
        hud.speak([
          `🍾 Een raadsel!\n\n"${riddle}"`,
          `Het antwoord is: ${answer}`,
          '🗺️ Er zit ook een schatkaart in!\nDruk op K om te kijken.',
        ]);
      },
    },
    update(dt) {
      age += dt;
      sparkle.position.y = 0.9 + Math.sin(age * 3) * 0.08;
    },
  };
}
