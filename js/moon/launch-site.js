// The old building spot of the rocket: a round stone floor with a scorched
// middle, and a wooden tower next to it. It does not say what it is for: that
// is for opa to tell.
import * as THREE from 'three';
import { part } from '../animals/shapes.js';
import { glue } from '../glue.js';
import { matte } from '../materials.js';
import { heightAt } from '../world.js';

export const FLOOR_RADIUS = 2.8; // metres
const ABOVE_GROUND = 0.07; // the ground between two of its points can be a bit higher
const PICTURE_SIZE = 512; // pixels
const TOWER_AWAY = 2.7; // metres from the middle: past the fins of the rocket
const TOWER_HEIGHT = 6.4;
const TOWER_HALF = 0.45; // half its width
const LEGS_IN_GROUND = 0.6;
const FLOORS = [2, 4, 6]; // metres
const ARMS = [3.4, 5]; // metres
const ARM_LENGTH = 1.3; // stops just before the rocket
const WOOD = '#8a6a48';
const DARK_WOOD = '#5f452d';
const STONES = 11;

const box = new THREE.BoxGeometry(1, 1, 1);
const rock = new THREE.DodecahedronGeometry(1);

function paintedFloor() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PICTURE_SIZE;
  const ctx = canvas.getContext('2d');
  const middle = PICTURE_SIZE / 2;
  ctx.fillStyle = '#a39c8d';
  ctx.fillRect(0, 0, PICTURE_SIZE, PICTURE_SIZE);
  ctx.translate(middle, middle);

  // the seams between the stones
  ctx.strokeStyle = 'rgba(70, 64, 54, .55)';
  ctx.lineWidth = 4;
  const rings = [0.3, 0.55, 0.8];
  for (const [index, ring] of rings.entries()) {
    ctx.beginPath();
    ctx.arc(0, 0, ring * middle, 0, Math.PI * 2);
    ctx.stroke();
    const seams = 8 + index * 5, outer = rings[index + 1] ?? 1;
    for (let i = 0; i < seams; i++) {
      const angle = (i / seams) * Math.PI * 2 + index;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * ring * middle, Math.sin(angle) * ring * middle);
      ctx.lineTo(Math.cos(angle) * outer * middle, Math.sin(angle) * outer * middle);
      ctx.stroke();
    }
  }

  // worn white paint: a circle with four marks
  ctx.strokeStyle = 'rgba(245, 241, 228, .8)';
  ctx.lineWidth = 15;
  ctx.setLineDash([95, 9, 50, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, middle * 0.68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(middle * 0.56, 0);
    ctx.lineTo(middle * 0.88, 0);
    ctx.stroke();
  }

  // something very hot was here once
  const scorch = ctx.createRadialGradient(0, 0, 0, 0, 0, middle * 0.62);
  scorch.addColorStop(0, 'rgba(24, 20, 18, .9)');
  scorch.addColorStop(0.5, 'rgba(34, 28, 24, .6)');
  scorch.addColorStop(1, 'rgba(34, 28, 24, 0)');
  ctx.fillStyle = scorch;
  ctx.fillRect(-middle, -middle, PICTURE_SIZE, PICTURE_SIZE);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// the floor follows the ground, so you can just walk over it
function createFloor(site) {
  const geometry = new THREE.RingGeometry(0, FLOOR_RADIUS, 48, 12).rotateX(-Math.PI / 2);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    points.setY(i, heightAt(site.x + points.getX(i), site.z + points.getZ(i)) - site.y + ABOVE_GROUND);
  }
  geometry.computeVertexNormals();
  const floor = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: paintedFloor(), roughness: 0.95 }));
  floor.receiveShadow = true;
  return floor;
}

function addStones(group, site) {
  for (let i = 0; i < STONES; i++) {
    const angle = (i / STONES) * Math.PI * 2;
    const x = Math.cos(angle) * FLOOR_RADIUS, z = Math.sin(angle) * FLOOR_RADIUS;
    const size = 0.17 + 0.07 * Math.sin(i * 2.3);
    part(group, rock, '#8d877b', [x, heightAt(site.x + x, site.z + z) - site.y + 0.05, z], [size * 1.4, size, size], [i, i * 2, 0]);
  }
}

// All beams of the tower: { color, at, size, lean }. The arms point towards +x.
function towerBeams() {
  const beams = [];
  const beam = (color, at, size, lean = 0) => beams.push({ color, at, size, lean });
  // a slanting beam between two floors
  const brace = (from, to, side) => {
    const rise = to - from, width = TOWER_HALF * 2;
    beam(DARK_WOOD, [0, (from + to) / 2, side * TOWER_HALF], [Math.hypot(rise, width), 0.06, 0.05], side * Math.atan2(rise, width));
  };

  for (const x of [-TOWER_HALF, TOWER_HALF]) for (const z of [-TOWER_HALF, TOWER_HALF]) {
    beam(WOOD, [x, (TOWER_HEIGHT - LEGS_IN_GROUND) / 2, z], [0.12, TOWER_HEIGHT + LEGS_IN_GROUND, 0.12]);
  }
  FLOORS.forEach((height, i) => {
    beam(WOOD, [0, height, 0], [TOWER_HALF * 2.3, 0.08, TOWER_HALF * 2.3]);
    for (const side of [-1, 1]) brace(FLOORS[i - 1] ?? 0, height, side);
  });
  for (const height of ARMS) beam(DARK_WOOD, [TOWER_HALF + ARM_LENGTH / 2, height, 0], [ARM_LENGTH, 0.1, 0.3]);
  // a ladder up the back
  for (const z of [-0.2, 0.2]) beam(DARK_WOOD, [-TOWER_HALF - 0.1, 3, z], [0.05, 6, 0.05]);
  for (let height = 0.4; height < 6; height += 0.4) beam(WOOD, [-TOWER_HALF - 0.1, height, 0], [0.04, 0.05, 0.42]);
  return beams;
}

function createTower() {
  const beams = towerBeams();
  const tower = new THREE.InstancedMesh(box, matte('#ffffff'), beams.length);
  const dummy = new THREE.Object3D();
  beams.forEach(({ color, at, size, lean }, i) => {
    dummy.position.set(...at);
    dummy.scale.set(...size);
    dummy.rotation.z = lean;
    dummy.updateMatrix();
    tower.setMatrixAt(i, dummy.matrix);
    tower.setColorAt(i, new THREE.Color(color));
  });
  tower.castShadow = true;
  return tower;
}

// the side of the floor with the most room between the trees
function roomiestAngle(site, trees) {
  const room = (angle) => {
    const x = site.x + Math.cos(angle) * TOWER_AWAY, z = site.z + Math.sin(angle) * TOWER_AWAY;
    return Math.min(...trees.map((tree) => Math.hypot(tree.x - x, tree.z - z)));
  };
  const angles = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  return angles.reduce((best, angle) => (room(angle) > room(best) ? angle : best));
}

// `solid` is what you bump into: the foot of the tower; `top` is the top of it
export function createLaunchSite(site, trees) {
  const group = new THREE.Group();
  group.position.set(site.x, site.y, site.z);
  group.add(createFloor(site));
  const stones = new THREE.Group();
  addStones(stones, site);
  group.add(glue(stones));

  const angle = roomiestAngle(site, trees);
  const x = Math.cos(angle) * TOWER_AWAY, z = Math.sin(angle) * TOWER_AWAY;
  const tower = createTower();
  tower.position.set(x, heightAt(site.x + x, site.z + z) - site.y, z);
  tower.rotation.y = Math.PI - angle; // the arms reach over the floor
  group.add(tower);

  const spot = { x: site.x + x, z: site.z + z };
  return { group, solid: { ...spot, radius: 0.6 }, top: { ...spot, y: site.y + tower.position.y + TOWER_HEIGHT } };
}
