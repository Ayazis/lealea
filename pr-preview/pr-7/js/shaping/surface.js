// Turns a distance shape (see distance.js) into a smooth mesh ("surface nets"):
// every little cube of space that the surface goes through gets one corner point.
import * as THREE from 'three';

const BLOCK = 4; // cubes; whole blocks far from the surface are skipped

function measure(distance, min, step, counts) {
  const [nx, ny, nz] = counts;
  const values = new Float32Array(nx * ny * nz);
  const half = (BLOCK - 1) / 2;
  const reach = (half * step * Math.sqrt(3) + step) * 1.5; // (eggs only know their distance roughly)
  for (let bk = 0; bk < nz; bk += BLOCK) for (let bj = 0; bj < ny; bj += BLOCK) for (let bi = 0; bi < nx; bi += BLOCK) {
    const middle = distance(min[0] + (bi + half) * step, min[1] + (bj + half) * step, min[2] + (bk + half) * step);
    const skip = Math.abs(middle) > reach;
    for (let k = bk; k < Math.min(bk + BLOCK, nz); k++) for (let j = bj; j < Math.min(bj + BLOCK, ny); j++) for (let i = bi; i < Math.min(bi + BLOCK, nx); i++) {
      values[i + nx * (j + ny * k)] = skip ? middle : distance(min[0] + i * step, min[1] + j * step, min[2] + k * step);
    }
  }
  return values;
}

// Slides `point` exactly onto the surface; `normal` becomes the way the surface looks there.
const NUDGE = 0.0003;
export function slideOnto(distance, point, normal) {
  const { x, y, z } = point;
  const here = distance(x, y, z);
  normal.set(distance(x + NUDGE, y, z) - here, distance(x, y + NUDGE, z) - here, distance(x, y, z + NUDGE) - here);
  const steepness = normal.length() / NUDGE || 1;
  point.addScaledVector(normal.normalize(), -here / steepness);
}

// where the surface crosses the edges of the cube at (i, j, k), on average
function crossing(values, offsets, start) {
  let x = 0, y = 0, z = 0, found = 0;
  for (let a = 0; a < 8; a++) for (let axis = 1; axis < 8; axis <<= 1) {
    if (a & axis) continue;
    const from = values[start + offsets[a]], to = values[start + offsets[a | axis]];
    if ((from < 0) === (to < 0)) continue;
    const share = from / (from - to);
    x += (a & 1) + (axis === 1 ? share : 0);
    y += ((a >> 1) & 1) + (axis === 2 ? share : 0);
    z += ((a >> 2) & 1) + (axis === 4 ? share : 0);
    found++;
  }
  return [x / found, y / found, z / found];
}

// most cubes are completely inside or outside: a quick look saves a lot of work
function isCrossed(values, offsets, start) {
  const inside = values[start] < 0;
  for (let a = 1; a < 8; a++) if (values[start + offsets[a]] < 0 !== inside) return true;
  return false;
}

// `step`: metres between the points of the mesh; `colorAt(x, y, z, color, normal)` paints each point
export function surfaceOf(distance, { step, colorAt, min = distance.min.map((v) => v - step * 2), max = distance.max.map((v) => v + step * 2) }) {
  const counts = max.map((end, axis) => Math.ceil((end - min[axis]) / step) + 1);
  const [nx, ny, nz] = counts;
  const strides = [1, nx, nx * ny];
  const values = measure(distance, min, step, counts);
  const offsets = Array.from({ length: 8 }, (_, a) => (a & 1) + ((a >> 1) & 1) * strides[1] + ((a >> 2) & 1) * strides[2]);
  const corners = new Int32Array(values.length).fill(-1);
  const positions = [], normals = [], colors = [], indices = [];
  const point = new THREE.Vector3(), normal = new THREE.Vector3(), color = new THREE.Color();

  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = i + strides[1] * j + strides[2] * k;
    if (!isCrossed(values, offsets, at)) continue;
    const spot = crossing(values, offsets, at);
    point.set(min[0] + (i + spot[0]) * step, min[1] + (j + spot[1]) * step, min[2] + (k + spot[2]) * step);
    slideOnto(distance, point, normal);
    corners[at] = positions.length / 3;
    positions.push(point.x, point.y, point.z);
    normals.push(normal.x, normal.y, normal.z);
    colorAt(point.x, point.y, point.z, color, normal);
    colors.push(color.r, color.g, color.b);
  }

  // a square between the four cubes around every edge that the surface crosses
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = i + strides[1] * j + strides[2] * k;
    const inside = values[at] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if (inside === values[at + strides[axis]] < 0) continue;
      const u = strides[(axis + 1) % 3], v = strides[(axis + 2) % 3];
      const [a, b, c, d] = [corners[at], corners[at - u], corners[at - u - v], corners[at - v]];
      if (inside) indices.push(a, b, c, a, c, d);
      else indices.push(a, c, b, a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return geometry;
}
