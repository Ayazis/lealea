// What the trees look like. Every model is one geometry with vertex colours for
// the leaf material (nature/leaf-material.js); `rng` decides the shape, so each
// call gives a slightly different tree. `far`: fewer triangles, for trees in the distance.
import * as THREE from 'three';
import { fbm, lerp, clamp, mulberry32 } from './noise.js';
import { SHEET } from './nature/leaf-textures.js';
import { ShapeCollector } from './nature/shape-collector.js';

const col = (hex) => new THREE.Color(hex);
const UP = new THREE.Vector3(0, 1, 0);

// ---- palm tree --------------------------------------------------------------

// A trunk that leans and gets thinner towards the top.
function bentTrunk(height, bend, r0, r1, { rings, radial }) {
  const pos = [], idx = [];
  for (let j = 0; j <= rings; j++) {
    const t = (j / rings) ** 1.4; // more rings near the foot, where it flares out
    const cx = bend * t * t, cy = height * t;
    const tx = 2 * bend * t, ty = height;
    const len = Math.hypot(tx, ty);
    const px = ty / len, py = -tx / len; // sideways, perpendicular to the trunk
    const r = lerp(r0, r1, t) * (1 + 0.6 * Math.exp(-t * 22)); // flared foot
    for (let a = 0; a < radial; a++) {
      const ang = (a / radial) * Math.PI * 2;
      pos.push(cx + px * Math.cos(ang) * r, cy + py * Math.cos(ang) * r, Math.sin(ang) * r);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let a = 0; a < radial; a++) {
      const a2 = (a + 1) % radial;
      const i0 = j * radial + a, i1 = j * radial + a2, i2 = (j + 1) * radial + a, i3 = (j + 1) * radial + a2;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  return geometry;
}

// One curved palm leaf pointing along +x, folded down on both sides of its stalk.
export function frond({ length, width, rise, droop, parts }) {
  const pos = [], normals = [], uvs = [], idx = [];
  for (let k = 0; k <= parts; k++) {
    const s = k / parts;
    const angle = rise - droop * s * s * 1.5;
    const x = length * s * Math.cos(angle * 0.55), y = length * (rise * s - droop * s * s);
    const half = width * (1 - 0.25 * s);
    const fold = half * (0.3 + 0.35 * s); // the side leaves hang more towards the tip
    pos.push(x, y - fold, -half, x, y, 0, x, y - fold, half);
    const lean = Math.sin(angle);
    normals.push(-lean, 0.85, -0.5, -lean, 1, 0, -lean, 0.85, 0.5);
    uvs.push(s, 1, s, 0.5, s, 0);
  }
  for (let k = 0; k < parts; k++) {
    const a = k * 3, b = (k + 1) * 3;
    idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(idx);
  geometry.normalizeNormals();
  return geometry;
}

const DARK_PALM = col('#467c33'), LIGHT_PALM = col('#a0c258'), DRY_PALM = col('#b99a56');

function addPalmLeaves(shape, top, rng, far) {
  const count = 15 + Math.floor(rng() * 3);
  for (let k = 0; k < count; k++) {
    const layer = (k % 3) / 2; // 0 = young leaves that point up, 1 = old ones that hang
    const dry = layer === 1 && rng() < 0.18;
    const length = 3.5 + rng() * 1.1 - (1 - layer) * 0.5;
    const leaf = frond({
      length, width: 0.85 + rng() * 0.15, parts: far ? 3 : 7,
      rise: dry ? -0.5 : 0.85 - 0.75 * layer + rng() * 0.2, droop: dry ? 0.35 : 0.75 + rng() * 0.35,
    });
    leaf.rotateX((rng() - 0.5) * 0.5);
    leaf.rotateY((k / count) * Math.PI * 2 * 3.1 + rng() * 0.4);
    leaf.translate(top.x, top.y, top.z);
    const light = 0.8 + rng() * 0.3 - 0.2 * layer;
    const reach = (x, z) => Math.hypot(x - top.x, z - top.z) / 4.2;
    shape.add(leaf, {
      sheet: SHEET.frond,
      sway: (x, y, z) => 0.02 + 0.28 * reach(x, z) ** 2,
      color: (x, y, z, out) => (dry ? out.copy(DRY_PALM) : out.copy(DARK_PALM).lerp(LIGHT_PALM, Math.min(1, reach(x, z)))).multiplyScalar(light),
    });
  }
}

// The coconuts are not part of this model: they hang in coconuts.js, so they
// can be plucked. The geometry only tells where the top of the trunk is.
export function makePalm(rng, far = false) {
  const shape = new ShapeCollector();
  const height = 6.5 + rng() * 3, bend = (rng() - 0.3) * 3.2;
  const top = new THREE.Vector3(bend, height, 0);
  shape.add(bentTrunk(height, bend, 0.27, 0.15, far ? { rings: 3, radial: 5 } : { rings: 12, radial: 10 }), { color: col('#a88f6c'), bark: 1 });
  addPalmLeaves(shape, top, rng, far);
  const geometry = shape.build();
  geometry.userData.crown = top;
  return geometry;
}

// ---- leafy tree ------------------------------------------------------------

function addLeafyTrunk(shape, height, blobs, far) {
  const trunk = new THREE.CylinderGeometry(0.2, 0.36, height, far ? 5 : 9, far ? 1 : 4, true).translate(0, height / 2, 0);
  const pos = trunk.attributes.position;
  for (let i = 0; i < pos.count; i++) { // roots spread out at the foot
    const wider = 1 + 0.7 * Math.exp(-pos.getY(i) * 3);
    pos.setX(i, pos.getX(i) * wider);
    pos.setZ(i, pos.getZ(i) * wider);
  }
  const wood = { color: col('#86694a'), bark: 2 };
  shape.add(trunk, wood);
  if (far) return;
  for (const { middle } of blobs.slice(1)) { // a branch to every bunch of leaves
    const from = new THREE.Vector3(0, height * 0.8, 0), way = middle.clone().sub(from);
    const branch = new THREE.CylinderGeometry(0.06, 0.13, way.length(), 5, 1, true).translate(0, way.length() / 2, 0);
    branch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()));
    branch.translate(from.x, from.y, from.z);
    shape.add(branch, wood);
  }
}

// a dark ball inside the leaves, so you can't look right through the crown
function core({ middle, radius }, size, far) {
  const blob = new THREE.IcosahedronGeometry(radius * size, far ? 1 : 2);
  const p = blob.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    const bump = 1 + fbm(x * 0.9 + middle.x * 7, y * 0.9 + z * 0.9, 2) * 0.25;
    p.setXYZ(v, x * bump, y * bump * 0.8, z * bump);
  }
  return blob.translate(middle.x, middle.y, middle.z);
}

// cards with leaves all over a ball
function addLeafCards(shape, { middle, radius }, crownMiddle, paint) {
  const rng = mulberry32(Math.round(middle.x * 1000 + middle.y * 77));
  const CARDS = 24;
  const facing = new THREE.Vector3(), turn = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < CARDS; i++) {
    const up = 1 - (2 * (i + 0.5)) / CARDS, around = i * 2.39996 + rng() * 0.5, flat = Math.sqrt(1 - up * up);
    facing.set(Math.cos(around) * flat, up, Math.sin(around) * flat);
    const at = facing.clone().multiply(new THREE.Vector3(1, 0.8, 1)).multiplyScalar(radius * (0.82 + rng() * 0.2)).add(middle);
    facing.add(new THREE.Vector3(rng() - 0.5, rng() * 0.6, rng() - 0.5)).normalize();
    const size = radius * (0.95 + rng() * 0.35);
    const card = new THREE.PlaneGeometry(size, size).rotateZ(rng() * Math.PI * 2);
    card.applyQuaternion(turn.setFromUnitVectors(front, facing)).translate(at.x, at.y, at.z);
    const light = 0.85 + rng() * 0.3;
    shape.add(card, {
      sheet: SHEET.clump, sway: 0.09, outward: middle.clone().lerp(crownMiddle, 0.5),
      color: (x, y, z, out) => paint(y, out).multiplyScalar(light),
    });
  }
}

// a few bunches of leaves: the first on top of the trunk, the rest around it
function leafBunches(trunkHeight, rng) {
  const count = 4 + Math.floor(rng() * 3);
  const turned = rng() * Math.PI * 2;
  return Array.from({ length: count }, (_, k) => {
    const around = turned + (k / (count - 1)) * Math.PI * 2, out = k === 0 ? 0 : 1.2 + rng() * 0.8;
    const middle = new THREE.Vector3(Math.cos(around) * out, trunkHeight + 0.7 + rng() * 1.1 + (k === 0 ? 1.4 : 0), Math.sin(around) * out);
    return { middle, radius: 1.5 + rng() * 0.8 };
  });
}

// `withTrunk`: false gives only the leaves
export function makeLeafy(rng, far = false, withTrunk = true) {
  const shape = new ShapeCollector();
  const trunkHeight = 3 + rng() * 2.2;
  const bunches = leafBunches(trunkHeight, rng);
  if (withTrunk) addLeafyTrunk(shape, trunkHeight + 0.6, bunches, far);

  const green = col('#55893a').lerp(col('#93b34e'), rng() * 0.6);
  const crownMiddle = new THREE.Vector3(0, trunkHeight + 1, 0);
  // darker underneath, sunlit on top
  const paint = (y, out) => out.copy(green).multiplyScalar(0.5 + 0.65 * clamp((y - trunkHeight + 0.8) / 4.2, 0, 1));
  for (const bunch of bunches) {
    const inside = far ? 0.72 : 0.5;
    shape.add(core(bunch, far ? 1.05 : 0.8, far), { color: (x, y, z, out) => paint(y, out).multiplyScalar(inside), sway: 0.05, outward: bunch.middle });
    if (!far) addLeafCards(shape, bunch, crownMiddle, paint);
  }
  const geometry = shape.build();
  geometry.userData.bunches = bunches; // where the leaves are
  geometry.userData.top = new THREE.Vector3(0, Math.max(...bunches.map(({ middle, radius }) => middle.y + radius * 0.7)), 0); // here you can stand
  return geometry;
}
