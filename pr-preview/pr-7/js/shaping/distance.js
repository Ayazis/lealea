// Shapes as distances: how far is a point from the surface (below 0 = inside)?
// Shapes made this way melt together smoothly, like clay. surface.js makes a mesh of them.
// Points are [x, y, z]. Every shape knows the box it fits in (`min` and `max`).

const boxed = (shape, min, max) => Object.assign(shape, { min, max });
const around = (shapes, extra) => [
  [0, 1, 2].map((axis) => Math.min(...shapes.map(({ min }) => min[axis])) - extra),
  [0, 1, 2].map((axis) => Math.max(...shapes.map(({ max }) => max[axis])) + extra),
];

// a stick with round ends, `ra` thick at a and `rb` thick at b
export function roundStick(a, b, ra, rb = ra) {
  const [ax, ay, az] = a;
  const dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az;
  const lengthSq = dx * dx + dy * dy + dz * dz;
  const shape = (x, y, z) => {
    const px = x - ax, py = y - ay, pz = z - az;
    const along = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / lengthSq));
    const ox = px - along * dx, oy = py - along * dy, oz = pz - along * dz;
    return Math.sqrt(ox * ox + oy * oy + oz * oz) - ra - along * (rb - ra);
  };
  return boxed(shape, a.map((v, i) => Math.min(v - ra, b[i] - rb)), a.map((v, i) => Math.max(v + ra, b[i] + rb)));
}

// a ball or an egg; `tilt` turns it nose up (radians)
export function egg([cx, cy, cz], [rx, ry, rz], tilt = 0) {
  const cos = Math.cos(tilt), sin = Math.sin(tilt);
  const shape = (x, y, z) => {
    const px = (x - cx) * cos + (y - cy) * sin, py = (y - cy) * cos - (x - cx) * sin, pz = z - cz;
    const ax = px / rx, ay = py / ry, az = pz / rz;
    const k = Math.sqrt(ax * ax + ay * ay + az * az);
    if (k < 0.001) return -Math.min(rx, ry, rz);
    const bx = ax / rx, by = ay / ry, bz = az / rz;
    return (k * (k - 1)) / Math.sqrt(bx * bx + by * by + bz * bz);
  };
  const reach = [Math.hypot(rx * cos, ry * sin), Math.hypot(rx * sin, ry * cos), rz];
  return boxed(shape, [cx, cy, cz].map((v, i) => v - reach[i]), [cx, cy, cz].map((v, i) => v + reach[i]));
}

// `melt`: how wide the seam between the two is smoothed out
function meltTogether(a, b, melt) {
  const near = Math.max(melt - Math.abs(a - b), 0) / melt;
  return Math.min(a, b) - near * near * melt * 0.25;
}

const outsideBox = ({ min, max }, x, y, z) => Math.max(min[0] - x, x - max[0], min[1] - y, y - max[1], min[2] - z, z - max[2]);

export function melted(melt, shapes) {
  const [first, ...others] = shapes;
  const shape = (x, y, z) => {
    let distance = first(x, y, z);
    for (const other of others) {
      if (other.parts && outsideBox(other, x, y, z) > distance + melt) continue; // too far away to matter
      distance = meltTogether(distance, other(x, y, z), melt);
    }
    return distance;
  };
  return Object.assign(boxed(shape, ...around(shapes, melt / 4)), { parts: shapes.length });
}

// not melted, only side by side
export function together(shapes) {
  const shape = (x, y, z) => {
    let distance = Infinity;
    for (const each of shapes) distance = Math.min(distance, each(x, y, z));
    return distance;
  };
  return Object.assign(boxed(shape, ...around(shapes, 0)), { parts: shapes.length });
}

// flat on top, as if the rest was sawn off at height `top`
export const sawnOff = (top, shape) => Object.assign(
  boxed((x, y, z) => Math.max(shape(x, y, z), y - top), shape.min, [shape.max[0], Math.min(shape.max[1], top), shape.max[2]]), { parts: shape.parts });

// with the shape `hole` taken out
export const hollowed = (shape, hole) => Object.assign(boxed((x, y, z) => Math.max(shape(x, y, z), -hole(x, y, z)), shape.min, shape.max), { parts: shape.parts });

// a chain of sticks through the points, with a thickness at each point
export const chain = (points, radii, melt = 0.02) => melted(melt,
  points.slice(1).map((point, i) => roundStick(points[i], point, radii[i], radii[i + 1])));

// the same, but bending smoothly: tails, necks, locks of hair. `pieces`: sticks between two points
export function bendy(points, radii, pieces = 4) {
  const last = points.length - 1;
  const at = (i) => points[Math.min(last, Math.max(0, i))];
  const smoothPoints = [], smoothRadii = [];
  for (let i = 0; i < last * pieces + 1; i++) {
    const k = Math.min(last - 1, Math.floor(i / pieces)), t = i / pieces - k;
    const [before, from, to, after] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    smoothPoints.push(from.map((v, axis) => 0.5 * (2 * v + (to[axis] - before[axis]) * t // (a Catmull-Rom curve)
      + (2 * before[axis] - 5 * v + 4 * to[axis] - after[axis]) * t * t + (3 * v - before[axis] - 3 * to[axis] + after[axis]) * t * t * t)));
    smoothRadii.push(radii[k] + (radii[k + 1] - radii[k]) * t);
  }
  return chain(smoothPoints, smoothRadii, 0.006);
}

// the same on the left and on the right (z and -z): describe only the z > 0 side
export function mirrored(shape) {
  const { min, max } = shape;
  const both = (x, y, z) => shape(x, y, Math.abs(z));
  return Object.assign(boxed(both, [min[0], min[1], -max[2]], max), { parts: shape.parts });
}

// pressed flat along one axis (0 = x, 1 = y, 2 = z) towards `middle`: fins, ears, feet
export function flattened(axis, times, middle, shape) {
  const flat = (x, y, z) => {
    const point = [x, y, z];
    point[axis] = middle + (point[axis] - middle) * times;
    return shape(...point) / times;
  };
  const press = (corner) => corner.map((v, i) => (i === axis ? middle + (v - middle) / times : v));
  return Object.assign(boxed(flat, press(shape.min), press(shape.max)), { parts: shape.parts });
}

// bumps of `depth` metres on the surface; `bump(x, y, z)` is between -1 and 1
export function bumpy(depth, bump, shape) {
  const rough = (x, y, z) => {
    const distance = shape(x, y, z);
    return Math.abs(distance) < depth * 4 ? distance + bump(x, y, z) * depth : distance;
  };
  return Object.assign(boxed(rough, ...around([shape], depth)), { parts: shape.parts });
}
