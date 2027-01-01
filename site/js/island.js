// The island you see: the terrain mesh, its colours, and the sea floor around it.
import * as THREE from 'three';
import { fbm, simplex2, smoothstep, clamp } from './noise.js';
import { VALUE_NOISE } from './shader-noise.js';
import { breathe } from './loading.js';
import { tintField } from './fields.js';
import { heightAt, ISLANDS, LIVELY, MAINLAND, SEA_FLOOR, WATER_LEVEL } from './world.js';

const TILE_REACH = 3.2; // the terrain tile is this many radii wide
const CELL = 1.3; // metres between two points of the terrain
// the mainland is so big that it needs coarser meshes: this for the part where things live, and for the empty land around it
const MAINLAND_CELL = 3.6, EMPTY_CELL = 14;
const HORIZON = 4000; // metres: the mainland ends where nobody can see it
export const SEA_SIZE = 8400;
const PIECE = 48; // cells: the ground is drawn in pieces this wide, so what is behind you costs nothing
const SEEN_FROM = 1300, SEEN_UNDER_WATER = 130; // metres
const BIT = 1500; // points of the ground to work out before the browser may get a turn
const ROOM_TO_CHANGE = 4; // metres a piece may get lower or higher by digging and building

const COLORS = {
  deepSand: new THREE.Color('#e9dfc4'),
  wetSand: new THREE.Color('#d2b483'),
  sand: new THREE.Color('#ead5ab'),
  grassLight: new THREE.Color('#86a550'),
  grassDark: new THREE.Color('#4b7434'),
  rock: new THREE.Color('#7c7468'),
  dirt: new THREE.Color('#7a5332'),
};

// the colour of the grass at this spot, also for the blades that grow there
export function grassColorAt(x, z, out) {
  out.copy(COLORS.grassDark).lerp(COLORS.grassLight, fbm(x * 0.05, z * 0.05, 3) * 0.5 + 0.5);
  return tintField(x, z, out);
}

function groundColor(x, y, z, slope, out) {
  if (y < -0.3) {
    out.copy(COLORS.deepSand).lerp(COLORS.wetSand, smoothstep(-6, -0.3, y));
  } else if (y < 1.6) {
    // beach: wet near the water line, dry higher up
    out.copy(COLORS.wetSand).lerp(COLORS.sand, smoothstep(-0.3, 0.6, y));
  } else {
    grassColorAt(x, z, out);
    // soft blend from sand into grass
    out.lerp(COLORS.sand, 1 - smoothstep(1.6, 2.6, y));
  }
  // steep places show bare rock
  const rocky = smoothstep(0.35, 0.6, slope) * smoothstep(1.0, 3.0, y);
  out.lerp(COLORS.rock, rocky);
  // tiny colour jitter so it doesn't look flat
  const j = 1 + simplex2(x * 0.9, z * 0.9) * 0.04;
  out.multiplyScalar(j);
  return out;
}

// Vertex colours only change every ~1.3 m; the shader adds everything smaller:
// sand ripples, grassy patches, cracked rock and wet sand. (The light under water: underwater/sea-light.js.)
const GROUND_PARS = /* glsl */`
  #include <common>
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  ${VALUE_NOISE}
  float grassy, rocky, wet, bumps; // worked out once, for the colour, the shine and the bumps

  float crack(float n) { return sqrt((n - 0.5) * (n - 0.5) + 0.004); } // a groove with a soft bottom
  // how high the little bumps are here, in metres
  float bumpHeight(vec2 p, float y) {
    float sand = sin(p.x * 5.0 + p.y * 2.1 + valueNoise(p * 0.7) * 7.0) * 0.006 * (1.0 - wet) + valueNoise(p * 9.0) * 0.006;
    float grass = valueNoise(p * 6.0) * 0.03 + valueNoise(p * 17.0) * 0.012;
    vec2 side = vec2(p.x + p.y * 0.4, y * 1.6 - p.y * 0.5);
    float rock = crack(valueNoise(side * 1.1)) * 0.4 + crack(valueNoise(side * 3.7)) * 0.13 + valueNoise(side * 11.0) * 0.03;
    return mix(mix(sand, grass, grassy), rock, rocky);
  }
`;
const GROUND_COLOR = /* glsl */`
  #include <color_fragment>
  {
    vec2 p = vWorldPos.xz;
    float y = vWorldPos.y;
    float n1 = valueNoise(p * 0.3), n2 = valueNoise(p * 2.7), n3 = valueNoise(p * 19.0), n4 = valueNoise(p * 61.0);
    float steep = (1.0 - normalize(vWorldNormal).y) * 2.2;
    // a hole you dug has earth on its steep sides, not rock
    float earth = smoothstep(1.25, 1.5, diffuseColor.r / max(diffuseColor.g, 0.001));
    rocky = (1.0 - earth) * smoothstep(0.36, 0.52, steep + (n2 - 0.5) * 0.16 + (n1 - 0.5) * 0.1) * smoothstep(1.0, 3.0, y);
    grassy = smoothstep(-0.02, 0.05, diffuseColor.g - diffuseColor.r + (n2 - 0.5) * 0.05) * (1.0 - rocky);
    wet = 1.0 - smoothstep(0.12, 0.42, y + (n1 - 0.5) * 0.25);
    bumps = bumpHeight(p, y);

    float sand = 0.9 + 0.12 * n1 + 0.05 * n2 + 0.09 * n3 + 0.09 * n4;
    float grass = 0.66 + 0.2 * n1 + 0.2 * n2 + 0.16 * n3 + 0.12 * n4;
    diffuseColor.rgb *= mix(sand, grass, grassy);
    // some yellower dry patches in the grass
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.12, 0.7), grassy * smoothstep(0.55, 0.85, n1) * 0.7);
    // rock in layers, with moss on it
    float layer = valueNoise(vec2(p.x * 0.15 + p.y * 0.1, y * 2.3 + n1 * 1.5));
    vec3 stone = mix(vec3(0.17, 0.145, 0.12), vec3(0.42, 0.37, 0.3), layer * 0.6 + bumps * 1.6);
    stone = mix(stone, vec3(0.13, 0.19, 0.06), smoothstep(0.55, 0.8, n1 * 0.6 + n2 * 0.4) * 0.6);
    diffuseColor.rgb = mix(diffuseColor.rgb, stone, rocky);
    // wet sand is darker
    diffuseColor.rgb *= mix(1.0, 0.7, wet * smoothstep(-0.35, 0.0, y));
  }
`;
const GROUND_SHINE = /* glsl */`
  #include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.32, wet * smoothstep(-0.3, 0.05, vWorldPos.y));
`;
// tilt the surface along the bumps (they fade out far away, where they would only sparkle)
const GROUND_BUMPS = /* glsl */`
  #include <normal_fragment_maps>
  {
    float strength = 1.0 - smoothstep(10.0, 45.0, length(vViewPosition));
    vec3 alongX = dFdx(vViewPosition), alongY = dFdy(vViewPosition);
    vec3 r1 = cross(alongY, normal), r2 = cross(normal, alongX);
    float area = dot(alongX, r1);
    vec3 slope = sign(area) * (dFdx(bumps) * r1 + dFdy(bumps) * r2) * strength;
    normal = normalize(abs(area) * normal + slope);
  }
`;

function addGroundDetail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNormal;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldNormal = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', GROUND_PARS)
      .replace('#include <color_fragment>', GROUND_COLOR)
      .replace('#include <roughnessmap_fragment>', GROUND_SHINE)
      .replace('#include <normal_fragment_maps>', GROUND_BUMPS);
  };
}

// the rectangles of ground of one island: { x1, x2, z1, z2, cell }
function tilesOf(island) {
  if (!island.mainland) {
    const half = (island.radius * TILE_REACH) / 2;
    return [{ x1: island.x - half, x2: island.x + half, z1: island.z - half, z2: island.z + half, cell: CELL }];
  }
  const { x1, x2, z1 } = LIVELY, sea = MAINLAND.z + MAINLAND.radius * 1.9;
  return [
    { x1, x2, z1, z2: sea, cell: MAINLAND_CELL },
    { x1: -HORIZON, x2: x1, z1: -HORIZON, z2: sea, cell: EMPTY_CELL },
    { x1: x2, x2: HORIZON, z1: -HORIZON, z2: sea, cell: EMPTY_CELL },
    { x1, x2, z1: -HORIZON, z2: z1, cell: EMPTY_CELL },
  ];
}

async function terrainGeometry({ x1, x2, z1, z2, cell }) {
  const width = x2 - x1, depth = z2 - z1;
  const geo = new THREE.PlaneGeometry(width, depth, Math.ceil(width / cell), Math.ceil(depth / cell));
  geo.rotateX(-Math.PI / 2);
  geo.translate((x1 + x2) / 2, 0, (z1 + z2) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    if (i % BIT === 0) await breathe();
  }
  geo.computeVertexNormals();
  return geo;
}

async function paintGround(geo) {
  const pos = geo.attributes.position, normal = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const slope = 1 - normal.getY(i);
    groundColor(pos.getX(i), pos.getY(i), pos.getZ(i), clamp(slope * 2.2, 0, 1), color);
    color.toArray(colors, i * 3);
    if (i % BIT === 0) await breathe();
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// one piece of the ground: it shares all points with the other pieces, but draws only its own triangles
function createPiece(whole, { columns, fromColumn, toColumn, fromRow, toRow }, material) {
  const { index, attributes: { position } } = whole;
  const inRow = (toColumn - fromColumn) * 6; // two triangles for each cell
  const indices = new index.array.constructor(inRow * (toRow - fromRow));
  for (let row = fromRow; row < toRow; row++) {
    const at = (row * columns + fromColumn) * 6;
    indices.set(index.array.subarray(at, at + inRow), (row - fromRow) * inRow);
  }
  const box = new THREE.Box3(), point = new THREE.Vector3();
  for (let row = fromRow; row <= toRow; row++) for (let column = fromColumn; column <= toColumn; column++) {
    box.expandByPoint(point.fromBufferAttribute(position, row * (columns + 1) + column));
  }
  box.min.y -= ROOM_TO_CHANGE;
  box.max.y += ROOM_TO_CHANGE;
  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(whole.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.boundingBox = box;
  geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

// { tile, whole, pieces }: the ground in one geometry, and the meshes that draw it
async function createTerrain(tile, material) {
  const whole = await terrainGeometry(tile);
  await paintGround(whole);
  const { widthSegments: columns, heightSegments: rows } = whole.parameters;
  const pieces = [];
  for (let fromRow = 0; fromRow < rows; fromRow += PIECE) for (let fromColumn = 0; fromColumn < columns; fromColumn += PIECE) {
    pieces.push(createPiece(whole, { columns, fromColumn, toColumn: Math.min(columns, fromColumn + PIECE), fromRow, toRow: Math.min(rows, fromRow + PIECE) }, material));
    await breathe();
  }
  return { tile, whole, pieces };
}

// how high the ground is at every point of its mesh: { x, z, width, depth, columns, rows, heightOf(column, row) },
// where one point covers a square around it (so the outer ones stick out half a cell)
function heightGrid({ tile: { x1, x2, z1, z2 }, whole }) {
  const columns = whole.parameters.widthSegments + 1, rows = whole.parameters.heightSegments + 1;
  const { position } = whole.attributes;
  return {
    x: (x1 + x2) / 2, z: (z1 + z2) / 2, columns, rows,
    width: ((x2 - x1) * columns) / (columns - 1), depth: ((z2 - z1) * rows) / (rows - 1),
    heightOf: (column, row) => position.getY(row * columns + column),
  };
}

// The ground changed around (x, z): move the points of the mesh, and paint them
// again: brown where it was dug, else like the rest.
function reshape(geo, x, z, radius, dug) {
  const { position: pos, normal, color: colors } = geo.attributes;
  const changed = [], color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const distance = Math.hypot(pos.getX(i) - x, pos.getZ(i) - z);
    if (distance > radius + CELL) continue;
    pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    if (distance < radius + CELL * 0.6) changed.push(i);
  }
  geo.computeVertexNormals();
  for (const i of changed) {
    if (dug) color.copy(COLORS.dirt);
    else groundColor(pos.getX(i), pos.getY(i), pos.getZ(i), clamp((1 - normal.getY(i)) * 2.2, 0, 1), color);
    color.toArray(colors.array, i * 3);
  }
  pos.needsUpdate = true;
  colors.needsUpdate = true;
}

// Endless sea floor beyond the island tile.
function createSeaFloor(material) {
  const geometry = new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE).rotateX(-Math.PI / 2);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => COLORS.deepSand.toArray()).flat(), 3));
  const floor = new THREE.Mesh(geometry, material);
  floor.position.y = SEA_FLOOR - 0.05;
  return floor;
}

export async function createIsland() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  addGroundDetail(material);
  const terrains = new Map(); // island -> its pieces of ground
  for (const island of ISLANDS) {
    terrains.set(island, []);
    for (const tile of tilesOf(island)) terrains.get(island).push(await createTerrain(tile, material));
  }
  const pieces = [...terrains.values()].flat().flatMap((terrain) => terrain.pieces);
  group.add(...pieces, createSeaFloor(material));
  const [home] = terrains.get(ISLANDS[0]);
  return {
    group,
    // only the ground of the island where you start can change
    reshapeHome: (x, z, radius, dug) => reshape(home.whole, x, z, radius, dug),
    heightGridOf: (island) => heightGrid(terrains.get(island)[0]),
    // leaves out what the haze hides anyway
    update(eye) {
      const reach = eye.y < WATER_LEVEL ? SEEN_UNDER_WATER : SEEN_FROM;
      for (const piece of pieces) piece.visible = piece.geometry.boundingSphere.distanceToPoint(eye) < reach;
    },
  };
}
