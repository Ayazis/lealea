// The sleeves you see around your arms: a shirt by day, pyjamas with moons and
// stars by night.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { remember } from '../remember.js';
import { ELBOW } from './hand-model.js';

const FLATTER = 0.86; // an arm is not quite round
const ALONG_ARM = new THREE.Vector3(...ELBOW).sub(new THREE.Vector3(0.004, -0.006, 0.04)).normalize();

// a sleeve from the elbow to a spot on the arm `from` metres from the hand; `wide`: how
// loose it hangs there; `cuff`: the colour of its edge
function createSleeve(from, wide, material, cuff) {
  const start = new THREE.Vector3(...ELBOW).addScaledVector(ALONG_ARM, from - ELBOW[2]);
  const length = ELBOW[2] - from + 0.1;
  const outline = [[wide * 0.86, 0.004], [wide, 0], [wide * 1.06, 0.012], [wide, 0.028], [wide * 1.08, 0.05], [0.057, length * 0.6], [0.066, length]];
  const sleeve = new THREE.Group();
  sleeve.add(
    new THREE.Mesh(new THREE.LatheGeometry(outline.map(([radius, up]) => new THREE.Vector2(radius, up)), 28), material),
    new THREE.Mesh(new THREE.TorusGeometry(wide, 0.0055, 8, 28).rotateX(Math.PI / 2).translate(0, 0.008, 0), cuff),
  );
  sleeve.scale.z = FLATTER;
  sleeve.position.copy(start);
  sleeve.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, ALONG_ARM);
  return sleeve;
}

// rolled up, so you still see your bracelet; dye() gives it another colour
export function createShirtSleeve() {
  const cloth = matte('#2f9e8f', { side: THREE.DoubleSide }), edge = matte('#ffffff');
  const sleeve = createSleeve(0.08, 0.04, cloth, edge);
  sleeve.userData.dye = (color) => { cloth.color.set(color); edge.color.set(color).multiplyScalar(0.75); };
  return sleeve;
}

const starryCloth = remember(() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4a5fc4';
  ctx.fillRect(0, 0, 256, 256);
  const star = (x, y, size) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const turn = (i / 10) * Math.PI * 2 - Math.PI / 2, out = i % 2 ? size * 0.45 : size;
      ctx.lineTo(x + Math.cos(turn) * out, y + Math.sin(turn) * out);
    }
    ctx.fill();
  };
  ctx.fillStyle = '#ffe27a';
  for (const [x, y, size] of [[50, 50, 24], [180, 30, 14], [120, 130, 16], [215, 165, 24], [40, 205, 15]]) star(x, y, size);
  ctx.fillStyle = '#fdf6e0';
  for (const [x, y] of [[125, 215], [195, 90]]) { ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#4a5fc4'; // takes a bite out of the moons
  for (const [x, y] of [[134, 209], [204, 84]]) { ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, side: THREE.DoubleSide });
});

// much too long: it nearly covers your hands
export const createPyjamaSleeve = () => createSleeve(0.042, 0.047, starryCloth(), matte('#ffe27a'));
