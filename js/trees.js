// Trees: palm trees along the beach, leafy trees on the hills.
// Each kind has a few shape variants; every variant is one InstancedMesh,
// so hundreds of trees cost only a handful of draw calls.
import * as THREE from 'three';
import { fbm, smoothstep, lerp } from './noise.js';
import { heightAt, ISLAND } from './world.js';

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Collects many small shapes (with vertex colours) into one geometry.
class Builder {
  constructor() { this.p = []; this.c = []; this.i = []; }

  // colour: THREE.Color, or (x, y, z) => THREE.Color
  add(geo, colour) {
    const pos = geo.attributes.position;
    const base = this.p.length / 3;
    const tmp = new THREE.Color();
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      this.p.push(x, y, z);
      const col = typeof colour === 'function' ? colour(x, y, z, tmp) : colour;
      this.c.push(col.r, col.g, col.b);
    }
    if (geo.index) for (const k of geo.index.array) this.i.push(base + k);
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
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
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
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
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

function makePalm(rng) {
  const b = new Builder();
  const height = 6.5 + rng() * 3, bend = (rng() - 0.3) * 3.2;

  const trunk = bentTrunk(height, bend, 0.3, 0.16);
  b.add(trunk, (x, y, z, out) => {
    // faint bands, like old leaf scars
    const band = 0.5 + 0.5 * Math.sin(y * 7);
    return out.set('#7b6446').lerp(col('#a28c68'), band * 0.55);
  });

  const top = new THREE.Vector3(bend, height, 0);
  const n = 9 + Math.floor(rng() * 3);
  for (let k = 0; k < n; k++) {
    const len = 3.6 + rng() * 1.2;
    const f = frond(len, 0.55 + rng() * 0.15, 0.25 + rng() * 0.25, 0.7 + rng() * 0.5);
    f.rotateZ((rng() - 0.5) * 0.3);
    f.rotateY((k / n) * Math.PI * 2 + rng() * 0.3);
    f.translate(top.x, top.y, top.z);
    const dark = col('#2f5a22'), light = col('#6f9a38');
    b.add(f, (x, y, z, out) => {
      const d = Math.hypot(x - top.x, z - top.z) / 4.2;
      return out.copy(dark).lerp(light, Math.min(1, d + (rng() - 0.5) * 0.05));
    });
  }

  // a little bunch of coconuts under the leaves
  for (let k = 0; k < 3; k++) {
    const nut = new THREE.SphereGeometry(0.2, 6, 5);
    const a = (k / 3) * Math.PI * 2 + rng();
    nut.translate(top.x + Math.cos(a) * 0.3, top.y - 0.45 - rng() * 0.15, Math.sin(a) * 0.3);
    b.add(nut, col('#4a3320'));
  }
  return b.build();
}

// ---- leafy tree ------------------------------------------------------------

function makeLeafy(rng) {
  const b = new Builder();
  const h = 3 + rng() * 2.2;

  const trunk = new THREE.CylinderGeometry(0.2, 0.42, h, 7, 1, true);
  trunk.translate(0, h / 2, 0);
  b.add(trunk, (x, y, z, out) => out.set('#5b4128').lerp(col('#7a6044'), (Math.sin(y * 9 + x * 5) + 1) * 0.18));

  const baseGreen = col('#3f7a2c').lerp(col('#6a9a34'), rng() * 0.6);
  const blobs = 4 + Math.floor(rng() * 3);
  for (let k = 0; k < blobs; k++) {
    const r = 1.9 + rng() * 1.1;
    const a = rng() * Math.PI * 2, d = k === 0 ? 0 : 0.9 + rng() * 1.2;
    const cx = Math.cos(a) * d, cy = h + 0.8 + rng() * 1.6 + (k === 0 ? 0.8 : 0), cz = Math.sin(a) * d;
    const blob = new THREE.SphereGeometry(r, 9, 7);
    const p = blob.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
      const bump = 1 + fbm(x * 0.9 + k * 7, y * 0.9 + z * 0.9, 2) * 0.22;
      p.setXYZ(v, x * bump, y * bump * 0.8, z * bump);
    }
    blob.translate(cx, cy, cz);
    const tint = baseGreen.clone().offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.06);
    b.add(blob, (x, y, z, out) => {
      // darker underneath, sunlit on top
      const t = Math.max(0, Math.min(1, (y - (cy - r)) / (r * 1.7)));
      return out.copy(tint).multiplyScalar(0.55 + 0.6 * t);
    });
  }
  return b.build();
}

// ---- placing them -----------------------------------------------------------

export function createTrees() {
  const rng = mulberry32(2024);
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  });

  const kinds = {
    palm: { variants: [makePalm(rng), makePalm(rng), makePalm(rng)], spots: [], spacing: 3.2, radius: 0.5 },
    leafy: { variants: [makeLeafy(rng), makeLeafy(rng), makeLeafy(rng)], spots: [], spacing: 5, radius: 0.6 },
  };

  // Keep trees from growing inside each other.
  const cell = 6, grid = new Map();
  const key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  const free = (x, z, spacing) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of grid.get((cx + i) + ',' + (cz + j)) || []) {
        if (Math.hypot(o.x - x, o.z - z) < Math.max(spacing, o.spacing)) return false;
      }
    }
    return true;
  };

  const R = ISLAND.radius * 1.2;
  const trees = [];
  for (let tries = 0; tries < 40000 && trees.length < 1100; tries++) {
    const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * R;
    const x = ISLAND.x + Math.cos(a) * r, z = ISLAND.z + Math.sin(a) * r;
    const y = heightAt(x, z);
    if (y < 1.3) continue;
    const slope = Math.hypot(heightAt(x + 1, z) - y, heightAt(x, z + 1) - y);
    if (slope > 0.7) continue;

    // groves: some places get trees, some stay open meadows
    const grove = fbm(x * 0.025 + 40, z * 0.025 - 9, 2) * 0.5 + 0.5;

    let kind;
    if (y < 4.5) kind = rng() < 0.35 + 0.4 * smoothstep(0.3, 0.6, grove) ? 'palm' : null;
    else kind = rng() < smoothstep(0.35, 0.65, grove) * 0.9 ? 'leafy' : null;
    if (!kind) continue;

    const K = kinds[kind];
    if (!free(x, z, K.spacing)) continue;
    const spot = { x, y, z, spacing: K.spacing, kind };
    const k = key(x, z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(spot);
    spot.variant = Math.floor(rng() * K.variants.length);
    spot.yaw = rng() * Math.PI * 2;
    spot.scale = 0.8 + rng() * 0.5;
    K.spots.push(spot);
    trees.push({ x, y, z, kind, radius: K.radius * spot.scale });
  }

  const group = new THREE.Group();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tint = new THREE.Color();

  for (const K of Object.values(kinds)) {
    K.variants.forEach((geo, v) => {
      const spots = K.spots.filter((t) => t.variant === v);
      if (!spots.length) return;
      const mesh = new THREE.InstancedMesh(geo, material, spots.length);
      spots.forEach((t, i) => {
        q.setFromAxisAngle(up, t.yaw);
        p.set(t.x, t.y - 0.2, t.z);
        s.setScalar(t.scale);
        mesh.setMatrixAt(i, m.compose(p, q, s));
        // every tree a tiny bit different in colour
        const light = 0.88 + rng() * 0.24;
        mesh.setColorAt(i, tint.setRGB(light, light, light * (0.95 + rng() * 0.1)));
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false; // instances are spread over the whole island
      group.add(mesh);
    });
  }

  return { group, trees };
}
