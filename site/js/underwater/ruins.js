// Things people lost in the sea long ago: a sunken ship, an old temple... and a
// giant clam and a little yellow submarine.
import * as THREE from 'three';
import { figure } from '../animals/figure.js';
import { frog } from '../animals/models.js';
import { headGeometry } from '../grandpa/head.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { remember } from '../remember.js';
import { COAT, clay, painted, withBothSides } from '../shaping/clay.js';
import { chain, egg, flattened, melted, mirrored, roundStick } from '../shaping/distance.js';

const ALGAE = new THREE.Color('#4f7a4a');
// old things under water turn green, most of all on top
const overgrown = (base, amount) => {
  const plain = new THREE.Color(base);
  return (x, y, z, color, normal) => {
    const patchy = simplex2(x * 1.3 + y * 0.7, z * 1.3 + y * 0.9) * 0.5 + 0.5;
    color.copy(plain).multiplyScalar(0.82 + 0.3 * simplex2(x * 5, y * 5 + z * 5) * 0.5 + 0.1);
    color.lerp(ALGAE, amount * smoothstep(0.35, 0.8, patchy + normal.y * 0.25));
  };
};
const tube = (points, radius, paint, pieces = 16) => painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), pieces, radius, 7), paint, COAT.cloth);

// ---- shipwreck -------------------------------------------------------------

const SHIP = { length: 8.4, width: 1.55, depth: 1.75 };
const STRAKES = 7, PIECES = 18; // planks from the rail to the keel, and pieces along the ship

// a spot on the hull: `along` 0 = the stern, 1 = the bow; `down` 0 = the rail, 1 = the keel
function hullSpot(along, down, side) {
  const wide = SHIP.width * Math.min(1, 0.66 + along * 1.4) * (1 - smoothstep(0.55, 1.02, along) ** 1.6);
  const rail = 0.35 * (along - 0.45) ** 2 * 4;
  return new THREE.Vector3((along - 0.5) * SHIP.length + down * -0.35 * smoothstep(0.7, 1, along), SHIP.depth + rail - down * (SHIP.depth + rail), side * wide * Math.sqrt(Math.max(0, 1 - down ** 2.4)));
}

function planks() {
  const rng = mulberry32(17);
  const positions = [], normals = [], indices = [];
  const holeInside = (along, down) => Math.hypot((along - 0.6) * 7, (down - 0.5) * 2.2) < 0.75;
  for (const side of [1, -1]) for (let strake = 0; strake < STRAKES; strake++) for (let i = 0; i < PIECES; i++) {
    const along = i / PIECES, down = strake / STRAKES;
    if ((side > 0 && holeInside(along, down)) || (strake < 2 && rng() < 0.22)) continue; // rotten away
    const out = 0.02 + rng() * 0.05, overlap = 1.12;
    const corners = [[along, down], [along + 1 / PIECES, down], [along + 1 / PIECES, Math.min(1, down + overlap / STRAKES)], [along, Math.min(1, down + overlap / STRAKES)]].map(([a, d]) => hullSpot(a, d, side));
    const way = new THREE.Vector3().crossVectors(corners[1].clone().sub(corners[0]), corners[3].clone().sub(corners[0])).normalize().multiplyScalar(-side);
    const first = positions.length / 3;
    corners.forEach((corner, k) => { corner.addScaledVector(way, k < 2 ? 0 : out).toArray(positions, positions.length); way.toArray(normals, normals.length); });
    indices.push(...(side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map((k) => first + k));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return withBothSides(painted(geometry, (x, y, z, color, normal) => {
    overgrown('#a87a50', 0.6)(x, y, z, color, normal);
    color.multiplyScalar(0.8 + 0.3 * Math.abs(simplex2(Math.floor(x * 2.2), y * 5)));
  }, COAT.cloth));
}

function raggedSail() {
  const rng = mulberry32(6);
  const outline = [[-1.2, 0], [1.2, 0], [1.25, -0.9]].map(([x, y]) => new THREE.Vector2(x, y));
  for (let x = 1.1; x > -1.2; x -= 0.18) outline.push(new THREE.Vector2(x, -1.2 - rng() * 1.1)); // torn along the bottom
  const sail = new THREE.ShapeGeometry(new THREE.Shape(outline));
  const { position } = sail.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, Math.sin(position.getX(i) * 2 + position.getY(i)) * 0.12);
  sail.computeVertexNormals();
  return withBothSides(painted(sail, overgrown('#d8cfb4', 0.55), COAT.cloth));
}

function anchor() {
  const iron = overgrown('#5a5f63', 0.5);
  const arc = new THREE.TorusGeometry(0.42, 0.06, 7, 18, Math.PI).rotateZ(Math.PI).translate(0, 0.45, 0);
  return [painted(arc, iron, 0.5), painted(new THREE.CylinderGeometry(0.055, 0.065, 1.15, 8).translate(0, 0.6, 0), iron, 0.5),
    painted(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8).rotateZ(Math.PI / 2).translate(0, 1.0, 0), iron, 0.5), painted(new THREE.TorusGeometry(0.12, 0.035, 7, 16).translate(0, 1.28, 0), iron, 0.5)]
    .map((part) => part.rotateX(1.25).rotateY(0.6).translate(3.4, 0.1, 2.3));
}

export const wreck = figure(() => {
  const wood = overgrown('#85603c', 0.6);
  const ribs = [0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.9].flatMap((along) => [1, -1].map((side) =>
    tube([-0.12, 0.1, 0.35, 0.6, 0.85, 1].map((down) => hullSpot(along, Math.max(0, down), side).multiplyScalar(0.97).add(new THREE.Vector3(0, down < 0 ? 0.3 : 0, 0))), 0.065, wood)));
  const keel = tube([0, 0.3, 0.7, 0.92, 1].map((along, i) => (i < 4 ? hullSpot(along, 1, 1) : hullSpot(1, 0, 1).add(new THREE.Vector3(0.25, 0.35, 0)))), 0.12, wood);
  const rails = [1, -1].map((side) => tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((along) => hullSpot(along, 0, side)), 0.075, wood, 28));
  const deck = [0, 1, 2, 3, 4].filter((i) => i !== 2).map((i) => painted(new THREE.BoxGeometry(2.6, 0.06, 0.42).translate(-2.4 + i * 0.05, 1.42, -0.98 + i * 0.49), wood, COAT.cloth));
  const mast = [
    tube([[-0.3, 0.2, 0], [-0.1, 2.4, 0.1], [0.35, 4.5, 0.2]].map((point) => new THREE.Vector3(...point)), 0.13, wood),
    painted(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 8).rotateX(Math.PI / 2).rotateY(0.25).translate(0.2, 3.75, 0.15), wood, COAT.cloth),
    painted(new THREE.CylinderGeometry(0.42, 0.34, 0.42, 14, 1, true).translate(0.33, 4.3, 0.2), wood, COAT.cloth), // the crow's nest
    raggedSail().rotateY(Math.PI / 2 + 0.25).translate(0.28, 3.7, 0.15),
  ];
  const ship = [planks(), ...ribs, keel, ...rails, ...deck, ...mast].map((part) => part.rotateX(0.32).rotateZ(0.07).translate(0, -0.1, 0));
  return { body: [...ship, ...anchor()] };
});

// ---- giant clam ------------------------------------------------------------

const CLAM_RIBS = 5.5;

// a fan with folds, round like a bowl; also used small, for the shells on the sand
export function shellGeometry({ rings, spokes, paint, folds = CLAM_RIBS, height = 0.45 }) {
  const REACH = 1.45; // radians to each side
  const positions = [], indices = [];
  for (let ring = 0; ring <= rings; ring++) for (let spoke = 0; spoke <= spokes; spoke++) {
    const away = ring / rings, turn = (spoke / spokes * 2 - 1) * REACH;
    const fold = Math.cos(turn * folds * 2);
    const out = away * (1 + fold * 0.07 * away) * (1 - 0.18 * Math.abs(Math.sin(turn)));
    positions.push(Math.cos(turn) * out * 1.5, Math.sin(Math.min(1, away) * Math.PI * 0.93) ** 0.8 * height + fold * 0.075 * away, Math.sin(turn) * out * 1.25);
    if (ring === rings || spoke === spokes) continue;
    const a = ring * (spokes + 1) + spoke, b = a + spokes + 1;
    indices.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return withBothSides(painted(geometry, paint, 0.35));
}

export const clam = figure(() => {
  const [outside, stripe, lip] = ['#e6d3c2', '#b98f86', '#7a4fc0'].map((value) => new THREE.Color(value));
  const paint = (x, y, z, color) => color.lerpColors(outside, stripe, 0.5 + 0.5 * Math.sin(Math.hypot(x / 1.5, z / 1.25) * 34));
  const flesh = shellGeometry({ rings: 5, spokes: 60, height: 0.16, paint: (x, y, z, color) => color.copy(lip).lerp(new THREE.Color('#38d0d8'), 0.5 + 0.5 * Math.sin(x * 9) * Math.sin(z * 11)) });
  const pearl = painted(new THREE.SphereGeometry(0.3, 28, 20).translate(0.75, 0.52, 0), (x, y, z, color, normal) => color.set('#fff6f0').lerp(new THREE.Color('#ffc9e6'), 0.5 - normal.y * 0.5).multiplyScalar(1.15), COAT.shiny);
  const half = () => shellGeometry({ rings: 12, spokes: 72, paint });
  return {
    body: [half().rotateX(Math.PI).translate(0, 0.42, 0), flesh.scale(0.86, 1, 0.86).translate(0.05, 0.25, 0), pearl],
    lid: [{ at: [0, 0.42, 0], shapes: [half()] }],
  };
});

// ---- temple ----------------------------------------------------------------

const MARBLE = '#cfcab8';

// a pillar with grooves; a broken one has a jagged top
function pillar(height, broken) {
  const shaft = new THREE.CylinderGeometry(0.36, 0.43, height, 60, 10).translate(0, height / 2, 0);
  const { position } = shaft.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const groove = 1 - 0.07 * Math.abs(Math.sin(Math.atan2(z, x) * 10));
    const jag = broken && y > height * 0.92 ? simplex2(x * 3 + height, z * 3) * 0.35 : 0;
    position.setXYZ(i, x * groove, y + jag, z * groove);
  }
  shaft.computeVertexNormals();
  const slab = (size, y) => new THREE.BoxGeometry(size, 0.18, size).translate(0, y, 0);
  const ring = (y) => new THREE.TorusGeometry(0.4, 0.09, 8, 28).rotateX(Math.PI / 2).translate(0, y, 0);
  return [shaft, slab(1.1, 0.02), ring(0.18), ...(broken ? [] : [ring(height - 0.06), slab(1.05, height + 0.1)])];
}

export const temple = figure(() => {
  const stone = overgrown(MARBLE, 0.65);
  const at = (parts, x, y, z) => parts.map((part) => part.translate(x, y, z));
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d, 4, 1, 2).translate(x, y, z);
  const gable = new THREE.ExtrudeGeometry(new THREE.Shape([[-2.7, 0], [2.7, 0], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.7, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 });
  const sun = new THREE.TorusGeometry(0.26, 0.07, 8, 24).translate(0, 4.99, 0.95);
  const parts = [
    box(9, 0.3, 4.6, 0, 0.1, 0), box(8.2, 0.3, 3.9, 0, 0.4, 0),
    ...at(pillar(3.4, false), -3, 0.55, 0.6), ...at(pillar(3.4, false), -1.1, 0.55, 0.6), ...at(pillar(3.4, false), 1, 0.55, 0.6), ...at(pillar(1.7, true), 3.1, 0.55, 0.6),
    ...at(pillar(2.2, true), -3, 0.55, -1.3), ...at(pillar(1.1, true), 1, 0.55, -1.3),
    ...pillar(2.8, true).map((part) => part.rotateZ(Math.PI / 2 - 0.06).rotateY(0.5).translate(6.2, 0.35, 1.4)), // this one fell over
    box(5.2, 0.42, 0.95, -1, 4.35, 0.6), gable.translate(-1, 4.6, 0.25), sun.translate(-1, 0, 0),
    box(0.9, 0.7, 0.9, 3.1, 0.75, -1.2), // for the statue
  ].map((part) => painted(part, stone, COAT.cloth));
  // surprise: the statue of the old king looks a lot like somebody you know
  const king = painted(headGeometry().clone(), overgrown(MARBLE, 0.4), COAT.cloth).translate(0, -1.4, 0).scale(2.1, 2.1, 2.1).rotateY(-0.9).translate(3.1, 1.05, -1.2);
  return { body: [...parts, king] };
});

// ---- submarine -------------------------------------------------------------

const submarineBody = figure(() => {
  const YELLOW = '#ffcb1f', RED = '#d8402f', BRASS = '#b98a3a';
  const hull = melted(0.15, [
    egg([0, 0, 0], [2.35, 1.1, 1.08]), roundStick([-0.15, 0.95, 0], [-0.15, 1.6, 0], 0.55, 0.48),
    flattened(2, 4, 0, chain([[-1.7, 0.2, 0], [-2.35, 1.0, 0]], [0.55, 0.4])), flattened(1, 4, 0, mirrored(chain([[-1.7, 0, 0.3], [-2.3, 0, 1.1]], [0.5, 0.35]))),
  ]);
  const ring = (radius, thick) => new THREE.TorusGeometry(radius, thick, 9, 30);
  const windows = [-0.75, 0.1].flatMap((x) => [1, -1].flatMap((side) => [
    painted(ring(0.3, 0.06).translate(x, 0.12, side * 1.07), BRASS, COAT.shiny),
    painted(new THREE.SphereGeometry(0.28, 18, 12).scale(1, 1, 0.4).translate(x, 0.12, side * 1.03), '#a8e4ff', COAT.shiny),
  ]));
  const periscope = painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.15, 1.9, 0], [-0.15, 2.55, 0], [-0.1, 2.72, 0], [0.2, 2.75, 0]].map((point) => new THREE.Vector3(...point))), 18, 0.075, 9), BRASS, 0.2);
  const blade = flattened(0, 4, 0, melted(0.05, [0, 1, 2].map((i) => roundStick([0, 0, 0], [0, Math.cos(i * 2.094) * 0.5, Math.sin(i * 2.094) * 0.5], 0.1, 0.19))));
  return {
    body: [
      clay(hull, { step: 0.085, paint: (x, y, z, color) => color.set(y < -0.35 ? RED : YELLOW), coat: 0.18 }),
      ...windows, periscope,
      painted(ring(0.68, 0.085).rotateY(Math.PI / 2).translate(1.93, 0.06, 0), BRASS, COAT.shiny),
      painted(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 16).rotateZ(Math.PI / 2).translate(1.75, -0.78, 0), BRASS, COAT.shiny),
    ],
    propeller: [{ at: [-2.45, 0, 0], shapes: [clay(blade, { step: 0.045, paint: BRASS, coat: 0.15 })] }],
  };
}, { far: 30 });

const glass = remember(() => new THREE.MeshStandardMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false }));
const lampLight = remember(() => new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));

// surprise: look who is the captain
export function submarine() {
  const boat = submarineBody();
  const captain = frog().body;
  captain.scale.setScalar(1.75);
  captain.position.set(2.34, -0.24, 0);
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.68, 28, 18), glass());
  bubble.position.set(2.2, 0.06, 0);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5, 24, 1, true).translate(0, -2.5, 0).rotateZ(Math.PI / 2 - 0.12), lampLight());
  beam.position.set(1.95, -0.78, 0);
  boat.body.add(captain, bubble, beam);
  return boat;
}
