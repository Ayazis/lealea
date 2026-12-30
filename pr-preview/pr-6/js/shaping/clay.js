// Clay for animals and people: smooth shapes, painted, with eyes and little
// things stuck on. Everything has a "coat", so one material fits all of it.
import * as THREE from 'three';
import { windUniforms } from '../nature/wind.js';
import { remember } from '../remember.js';
import { VALUE_NOISE } from '../shader-noise.js';
import { mergeShapes } from './merge.js';
import { slideOnto, surfaceOf } from './surface.js';

// how the surface looks, from mirror-smooth to fluffy; stone is a kind of its own, with cracks and bumps
export const COAT = { shiny: 0, wet: 0.25, skin: 0.55, cloth: 0.72, fur: 1, stone: 2 };

const toColor = remember((value) => new THREE.Color(value));
const painter = (paint) => (typeof paint === 'function' ? paint : (x, y, z, color) => color.copy(toColor(paint)));

function withCoat(geometry, coat) {
  const { position } = geometry.attributes;
  const coats = Float32Array.from({ length: position.count }, (_, i) =>
    (typeof coat === 'function' ? coat(position.getX(i), position.getY(i), position.getZ(i)) : coat));
  geometry.setAttribute('coat', new THREE.BufferAttribute(coats, 1));
  return geometry;
}

// Everything made inside `make` is this many times coarser: for things you only see from far away.
let coarseness = 1;
export function coarser(times, make) {
  coarseness = times;
  const made = make();
  coarseness = 1;
  return made;
}

// `paint`: a colour, or a function (x, y, z, color, normal) that sets `color`
export const clay = (shape, { step, paint, coat = COAT.fur }) => withCoat(surfaceOf(shape, { step: step * coarseness, colorAt: painter(paint) }), coat);

// the same for any other geometry
export function painted(geometry, paint, coat = COAT.skin) {
  const { position, normal } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color(), way = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    painter(paint)(position.getX(i), position.getY(i), position.getZ(i), color, way.fromBufferAttribute(normal, i));
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.deleteAttribute('uv');
  geometry.index ?? geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));
  return withCoat(geometry, coat);
}

// ---- eyes ------------------------------------------------------------------

const UP = new THREE.Vector3(0, 1, 0);
const RINGS = [0, 27, 28, 47, 48, 75, 110, 180]; // degrees from where the eye looks
const EYE_SEGMENTS = 14;

// `look`: the direction it looks in; without a `white` it is a big dark animal eye
export function eye(at, radius, look, { iris = '#4a2c16', white = '#1c1210' } = {}) {
  const way = new THREE.Vector3(...look).normalize();
  const profile = RINGS.map((ring) => THREE.MathUtils.degToRad(ring)).map((angle) => new THREE.Vector2(Math.sin(angle) * radius, -Math.cos(angle) * radius));
  const ball = new THREE.LatheGeometry(profile, Math.ceil(EYE_SEGMENTS / coarseness));
  const degrees = (y) => THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(-y / radius, -1, 1)));
  painted(ball, (x, y, z, color) => {
    const ring = degrees(y);
    color.copy(toColor(ring < 27.5 ? '#050404' : ring < 47.5 ? iris : white));
  }, COAT.shiny);
  ball.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP.clone().negate(), way)).translate(...at);
  if (coarseness > 1) return [ball];
  // the little light that makes an eye look alive
  const glint = way.clone().addScaledVector(UP, 0.42).normalize().multiplyScalar(radius * 0.93);
  const light = painted(new THREE.SphereGeometry(radius * 0.2, 8, 6), '#ffffff', COAT.shiny).translate(at[0] + glint.x, at[1] + glint.y, at[2] + glint.z);
  return [ball, light];
}

// one on each side of the head
export const eyes = ([x, y, z], radius, [lx, ly, lz], options) => [
  ...eye([x, y, z], radius, [lx, ly, lz], options),
  ...eye([x, y, -z], radius, [lx, ly, -lz], options),
];

// ---- stuck on --------------------------------------------------------------

function ontoSkin(shape, point) {
  const normal = new THREE.Vector3();
  for (let i = 0; i < 5; i++) slideOnto(shape, point, normal);
  return normal;
}

// a line drawn on the skin through these points: a mouth, a seam
export function line(shape, points, radius, paint, coat = COAT.skin) {
  const onSkin = points.map((point) => { const at = new THREE.Vector3(...point); ontoSkin(shape, at); return at; });
  return painted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(onSkin), Math.ceil((points.length * 4) / coarseness), radius, coarseness > 1 ? 3 : 5), paint, coat);
}

// a flat shape (drawn in x and y, 1 = `size` metres) that follows the skin around `at`
export function patch(shape, at, flat, { size, spin = 0, lift = 0.002, paint, coat = COAT.cloth }) {
  const middle = new THREE.Vector3(...at);
  const out = ontoSkin(shape, middle);
  const right = new THREE.Vector3().crossVectors(UP, out).normalize();
  const up = new THREE.Vector3().crossVectors(out, right);
  const geometry = flat.clone().rotateZ(spin);
  const { position, normal } = geometry.attributes;
  const point = new THREE.Vector3();
  painted(geometry, paint, coat); // (while it is still flat, so you can paint it by its own x and y)
  for (let i = 0; i < position.count; i++) {
    point.copy(middle).addScaledVector(right, position.getX(i) * size).addScaledVector(up, position.getY(i) * size);
    const way = ontoSkin(shape, point);
    point.addScaledVector(way, lift + position.getZ(i) * size);
    position.setXYZ(i, point.x, point.y, point.z);
    normal.setXYZ(i, way.x, way.y, way.z);
  }
  return geometry;
}

// ---- thin things ----------------------------------------------------------

export function turnedInsideOut(geometry) {
  const { array } = geometry.index;
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]];
  return geometry;
}

// clay has only an outside; something thin needs the other side too
export function withBothSides(geometry) {
  const back = turnedInsideOut(geometry.clone());
  const { array } = back.attributes.normal;
  for (let i = 0; i < array.length; i++) array[i] = -array[i];
  return mergeShapes([geometry, back]);
}

// a thin fin: a smooth outline through these [x, y] points
export function fin(points, { paint, coat = COAT.wet }) {
  const outline = new THREE.SplineCurve([...points, points[0]].map(([x, y]) => new THREE.Vector2(x, y)));
  return withBothSides(painted(new THREE.ShapeGeometry(new THREE.Shape(outline.getPoints(points.length * 5).slice(0, -1))), paint, coat));
}

// Lays a flat thing against one side of a body. It lies in the plane z = 0: its z says
// how far it sticks out. `side`: 1 = the z > 0 side of the body, -1 = the other one
export function drape(shape, geometry, side) {
  const { position, normal } = geometry.attributes;
  const point = new THREE.Vector3(), own = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const out = Math.abs(position.getZ(i));
    point.set(position.getX(i), position.getY(i), side * shape.max[2]);
    const way = ontoSkin(shape, point);
    point.addScaledVector(way, out);
    own.fromBufferAttribute(normal, i).multiplyScalar(0.6).add(way).normalize();
    position.setXYZ(i, point.x, point.y, point.z);
    normal.setXYZ(i, own.x, own.y, own.z);
  }
  return geometry;
}

// ---- material --------------------------------------------------------------

const COAT_COLOR = /* glsl */`
  #include <color_fragment>
  float stony = step(1.5, vCoat);
  float fluffy = smoothstep(0.8, 1.0, vCoat) * (1.0 - stony);
  float stoneBumps = 0.0;
  if (stony > 0.5) {
    vec2 a = vClay.xz + vClay.y * vec2(0.7, -0.5), b = vClay.xy * vec2(1.0, 1.4) + vClay.z * vec2(0.6, 0.3);
    float big = valueNoise(a * 3.1) * 0.4 + valueNoise(b * 7.0) * 0.32;
    float fine = valueNoise(a * 17.0 + b * 3.0);
    float rough = big * 0.85 + fine * 0.26 + valueNoise(b * 43.0) * 0.18 - 0.05;
    float crack = smoothstep(0.0, 0.07, abs(valueNoise(a * 1.7 + b * 0.9) - 0.5));
    stoneBumps = big * 0.6 + fine * 0.05 + crack * 0.12; // (the finest grain would only flicker)
    diffuseColor.rgb *= (0.45 + 1.05 * rough) * (0.6 + 0.4 * crack);
  }
  {
    vec2 hair = vec2(vClay.x * 34.0 + vClay.z * 12.0, vClay.y * 85.0 + vClay.z * 60.0);
    float strands = valueNoise(hair) * 0.6 + valueNoise(hair * 2.3 + 7.0) * 0.4;
    float weave = valueNoise(vClay.xy * 160.0 + vClay.z * 130.0);
    diffuseColor.rgb *= mix(1.0 + 0.06 * (weave - 0.5) * (1.0 - stony), 0.76 + 0.44 * strands, fluffy);
  }`;
const COAT_SHINE = /* glsl */`
  float roughnessFactor = mix(0.12, 0.9, min(vCoat, 1.0));`;
const STONE_BUMPS = /* glsl */`
  #include <normal_fragment_maps>
  if (stony > 0.5) {
    vec3 alongX = dFdx(vViewPosition), alongY = dFdy(vViewPosition);
    vec3 r1 = cross(alongY, normal), r2 = cross(normal, alongX);
    float area = dot(alongX, r1);
    vec3 slope = sign(area) * (dFdx(stoneBumps) * r1 + dFdy(stoneBumps) * r2) * 0.45 * (1.0 - smoothstep(12.0, 35.0, length(vViewPosition)));
    normal = normalize(abs(area) * normal + slope);
  }`;
// fluff catches the light at the edges
const COAT_EDGE = /* glsl */`
  #include <lights_fragment_end>
  {
    float edge = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
    reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * edge * (0.25 + fluffy * 0.9);
  }`;

// `move`: extra shader code that may change `transformed`; it knows the time as uTime
export const clayMaterial = remember((move = '') => {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true });
  material.customProgramCacheKey = () => `clay${move}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float coat;\nvarying float vCoat;\nvarying vec3 vClay;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCoat = coat;\nvClay = position;\n${move}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vCoat;\nvarying vec3 vClay;\n${VALUE_NOISE}`)
      .replace('#include <color_fragment>', COAT_COLOR)
      .replace('#include <roughnessmap_fragment>', COAT_SHINE)
      .replace('#include <normal_fragment_maps>', STONE_BUMPS)
      .replace('#include <lights_fragment_end>', COAT_EDGE);
  };
  return material;
});

export function clayMesh(geometry) {
  const mesh = new THREE.Mesh(geometry, clayMaterial());
  mesh.castShadow = true;
  return mesh;
}
