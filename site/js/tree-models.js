// What the trees look like. Every model is one geometry with vertex colours;
// `rng` decides the shape, so each call gives a slightly different tree.
import * as THREE from 'three';
import { fbm, lerp, clamp } from './noise.js';

// Collects many small shapes (with vertex colours) into one geometry.
class ShapeCollector {
  constructor() { this.positions = []; this.colors = []; this.indices = []; }

  // colour: THREE.Color, or (x, y, z) => THREE.Color
  add(geo, colour) {
    const pos = geo.attributes.position;
    const base = this.positions.length / 3;
    const scratch = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      this.positions.push(x, y, z);
      const col = typeof colour === 'function' ? colour(x, y, z, scratch) : colour;
      this.colors.push(col.r, col.g, col.b);
    }
    if (geo.index) for (const k of geo.index.array) this.indices.push(base + k);
    else for (let k = 0; k < pos.count; k++) this.indices.push(base + k);
  }

  build() {
    const g = indexedGeometry(this.positions, this.indices);
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    return g;
  }
}

function indexedGeometry(positions, indices) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  return g;
}

const col = (hex) => new THREE.Color(hex);

// ---- palm tree --------------------------------------------------------------

// A trunk that leans and gets thinner towards the top.
function bentTrunk(height, bend, r0, r1, rings = 10, radial = 7) {
  const pos = [], idx = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const cx = bend * t * t, cy = height * t;
    const tx = 2 * bend * t, ty = height;
    const len = Math.hypot(tx, ty);
    const px = ty / len, py = -tx / len; // sideways, perpendicular to the trunk
    const r = lerp(r0, r1, t) * (j === 0 ? 1.5 : 1); // flared foot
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
  return indexedGeometry(pos, idx);
}

// One curved palm leaf, folded a bit down the middle, pointing along +x.
function frond(len, width, rise, droop) {
  const N = 7, pos = [], idx = [];
  for (let k = 0; k <= N; k++) {
    const s = k / N;
    const x = len * s;
    const y = len * (rise * s - droop * s * s);
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.08 + 0.02)), 0.7);
    pos.push(x, y - w * 0.35, -w, x, y, 0, x, y - w * 0.35, w);
  }
  for (let k = 0; k < N; k++) {
    const a = k * 3, b = (k + 1) * 3;
    idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }
  return indexedGeometry(pos, idx);
}

function addPalmTrunk(shape, height, bend) {
  shape.add(bentTrunk(height, bend, 0.3, 0.16), (x, y, z, out) => {
    // faint bands, like old leaf scars
    const band = 0.5 + 0.5 * Math.sin(y * 7);
    return out.set('#7b6446').lerp(col('#a28c68'), band * 0.55);
  });
}

function addPalmLeaves(shape, top, rng) {
  const dark = col('#2f5a22'), light = col('#6f9a38');
  const count = 9 + Math.floor(rng() * 3);
  for (let k = 0; k < count; k++) {
    const len = 3.6 + rng() * 1.2;
    const leaf = frond(len, 0.55 + rng() * 0.15, 0.25 + rng() * 0.25, 0.7 + rng() * 0.5);
    leaf.rotateZ((rng() - 0.5) * 0.3);
    leaf.rotateY((k / count) * Math.PI * 2 + rng() * 0.3);
    leaf.translate(top.x, top.y, top.z);
    shape.add(leaf, (x, y, z, out) => {
      const d = Math.hypot(x - top.x, z - top.z) / 4.2;
      return out.copy(dark).lerp(light, Math.min(1, d + (rng() - 0.5) * 0.05));
    });
  }
}

// a little bunch under the leaves
function addCoconuts(shape, top, rng) {
  for (let k = 0; k < 3; k++) {
    const nut = new THREE.SphereGeometry(0.2, 6, 5);
    const a = (k / 3) * Math.PI * 2 + rng();
    nut.translate(top.x + Math.cos(a) * 0.3, top.y - 0.45 - rng() * 0.15, Math.sin(a) * 0.3);
    shape.add(nut, col('#4a3320'));
  }
}

export function makePalm(rng) {
  const shape = new ShapeCollector();
  const height = 6.5 + rng() * 3, bend = (rng() - 0.3) * 3.2;
  const top = new THREE.Vector3(bend, height, 0);
  addPalmTrunk(shape, height, bend);
  addPalmLeaves(shape, top, rng);
  addCoconuts(shape, top, rng);
  return shape.build();
}

// ---- leafy tree ------------------------------------------------------------

function addLeafyTrunk(shape, height) {
  const trunk = new THREE.CylinderGeometry(0.2, 0.42, height, 7, 1, true);
  trunk.translate(0, height / 2, 0);
  shape.add(trunk, (x, y, z, out) => out.set('#5b4128').lerp(col('#7a6044'), (Math.sin(y * 9 + x * 5) + 1) * 0.18));
}

// a ball of leaves with bumps; a different `seed` gives different bumps
function leafBlob(radius, seed) {
  const blob = new THREE.SphereGeometry(radius, 9, 7);
  const p = blob.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    const bump = 1 + fbm(x * 0.9 + seed * 7, y * 0.9 + z * 0.9, 2) * 0.22;
    p.setXYZ(v, x * bump, y * bump * 0.8, z * bump);
  }
  return blob;
}

function addLeafyCrown(shape, trunkHeight, rng) {
  const baseGreen = col('#3f7a2c').lerp(col('#6a9a34'), rng() * 0.6);
  const count = 4 + Math.floor(rng() * 3);
  for (let k = 0; k < count; k++) {
    const middle = k === 0; // the first blob sits on top of the trunk, the rest around it
    const r = 1.9 + rng() * 1.1;
    const a = rng() * Math.PI * 2, d = middle ? 0 : 0.9 + rng() * 1.2;
    const cy = trunkHeight + 0.8 + rng() * 1.6 + (middle ? 0.8 : 0);
    const blob = leafBlob(r, k);
    blob.translate(Math.cos(a) * d, cy, Math.sin(a) * d);
    const tint = baseGreen.clone().offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.06);
    shape.add(blob, (x, y, z, out) => {
      // darker underneath, sunlit on top
      const t = clamp((y - (cy - r)) / (r * 1.7), 0, 1);
      return out.copy(tint).multiplyScalar(0.55 + 0.6 * t);
    });
  }
}

export function makeLeafy(rng) {
  const shape = new ShapeCollector();
  const trunkHeight = 3 + rng() * 2.2;
  addLeafyTrunk(shape, trunkHeight);
  addLeafyCrown(shape, trunkHeight, rng);
  return shape.build();
}
