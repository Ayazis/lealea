// Creatures you only meet deep in the sea: jellyfish, a whale, a mermaid... and rubber ducks.
import * as THREE from 'three';
import { figure } from '../animals/figure.js';
import { shades, spot } from '../animals/paint.js';
import { mulberry32, simplex2, smoothstep } from '../noise.js';
import { remember } from '../remember.js';
import { COAT, clay, eyes, fin, line, patch, withBothSides, painted } from '../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, melted, mirrored, roundStick } from '../shaping/distance.js';
import { mergeShapes } from '../shaping/merge.js';
import { windUniforms } from '../nature/wind.js';

// ---- jellyfish -------------------------------------------------------------

const TENTACLES = 12, FRILLS = 5;

// the bell sits above y = 0, everything that hangs from it is below
const jellyShape = remember(() => {
  const profile = new THREE.SplineCurve([[0, 0.42], [0.18, 0.4], [0.34, 0.31], [0.45, 0.16], [0.49, 0.02], [0.45, -0.03], [0.4, 0.05], [0.28, 0.19], [0, 0.26]].map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)));
  const bell = new THREE.LatheGeometry(profile.getPoints(30), 40);
  const threads = Array.from({ length: TENTACLES }, (_, i) => {
    const angle = (i / TENTACLES) * Math.PI * 2, long = 1.1 + (i % 3) * 0.3;
    const way = new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map((share) => new THREE.Vector3(Math.cos(angle) * (0.45 - share * 0.16), -share * long, Math.sin(angle) * (0.45 - share * 0.16))));
    return new THREE.TubeGeometry(way, 14, 0.009, 4);
  });
  const frills = Array.from({ length: FRILLS }, (_, i) => {
    const ribbon = new THREE.PlaneGeometry(0.15, 0.95, 3, 16).translate(0, -0.4, 0);
    const { position } = ribbon.attributes;
    for (let v = 0; v < position.count; v++) {
      const down = -position.getY(v);
      position.setZ(v, Math.sin(down * 24 + i) * 0.035 * Math.sign(position.getX(v) || 1) + 0.07);
      position.setX(v, position.getX(v) * (1.1 - down * 0.75));
    }
    ribbon.computeVertexNormals();
    return ribbon.rotateY((i / FRILLS) * Math.PI * 2);
  });
  return mergeShapes([bell, ...threads, ...frills].map((geometry) => painted(geometry, '#ffffff')));
});

// see-through, brighter at the edges, and it pumps itself up through the water
const jellyMaterial = remember((color) => {
  const material = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.25, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float beat = uTime * 2.2 + modelMatrix[3].x + modelMatrix[3].z;
        float hang = max(-position.y, 0.0);
        transformed.xz *= 1.0 + 0.13 * sin(beat - hang * 2.5) * step(-0.1, position.y);
        transformed.xz += vec2(sin(beat * 0.6 - hang * 3.2), cos(beat * 0.5 - hang * 2.7)) * hang * 0.17;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      diffuseColor.a = mix(0.28, 0.95, rim * rim);
      #include <opaque_fragment>`);
  };
  return material;
});

const JELLY_COLORS = ['#ff9ad0', '#9fb4ff', '#8ff0e0'];
export const jellyfish = (i) => ({ body: new THREE.Mesh(jellyShape(), jellyMaterial(JELLY_COLORS[i % JELLY_COLORS.length])) });

// ---- whale -----------------------------------------------------------------

export const whale = figure(() => {
  const [slate, dark, white] = shades('#4f6b86', '#2f4459', '#e9eef0');
  const rng = mulberry32(31);
  const barnacles = Array.from({ length: 22 }, () => [1.2 + rng() * 2.6, -0.2 + rng() * 0.9, 0.3 + rng() * 0.8]);
  const under = (y) => smoothstep(-0.15, -0.5, y);
  const paint = (x, y, z, color) => {
    color.copy(slate).lerp(dark, smoothstep(0.1, 0.7, simplex2(x * 0.9, z * 1.2 + y) * 0.5 + 0.5) * 0.7);
    color.lerp(white, under(y + simplex2(x * 1.5, z * 2) * 0.1) * smoothstep(-1.5, 0.2, x));
    color.lerp(white, 0.8 * smoothstep(0.32, 0.16, Math.hypot(x - 2.55, y, Math.abs(z) - 0.93))); // around its eyes
    for (const [bx, by, bz] of barnacles) color.lerp(white, 0.6 * smoothstep(0.24, 0.06, Math.hypot(x - bx, y - by, Math.abs(z) - bz)));
  };
  const grooves = (x, y, z) => (y < -0.1 && x > -0.3 ? Math.sin(Math.atan2(z, -y - 0.05) * 26) * under(y) : 0);
  const shape = bumpy(0.022, grooves, melted(0.4, [
    bendy([[-3.3, 0.05, 0], [-1.6, 0.05, 0], [0.4, 0, 0], [2.2, 0, 0], [3.3, 0.05, 0]], [0.24, 0.72, 1.06, 1.02, 0.56]),
    egg([2.5, -0.35, 0], [1.4, 0.62, 0.82]), // the big chin
    flattened(2, 3, 0, bendy([[-1.2, 0.65, 0], [-1.65, 0.95, 0], [-1.95, 1.0, 0]], [0.42, 0.24, 0.12])),
    mirrored(flattened(1, 3, -0.4, bendy([[1.2, -0.4, 0.75], [0.8, -0.4, 1.7], [0.1, -0.4, 2.5]], [0.45, 0.45, 0.25]))),
  ]));
  const fluke = mirrored(flattened(1, 3, 0, bendy([[0.05, 0, 0], [-0.4, 0, 0.7], [-0.95, 0, 1.35]], [0.36, 0.4, 0.2])));
  return {
    body: [
      clay(shape, { step: 0.12, paint, coat: 0.45 }),
      ...eyes([2.55, 0.0, 0.93], 0.095, [0.5, 0, 1], { iris: '#33302c' }),
      line(shape, [[2.4, -0.12, 0.9], [3.0, 0.02, 0.75], [3.7, 0.16, 0.3], [3.86, 0.18, 0], [3.7, 0.16, -0.3], [3.0, 0.02, -0.75], [2.4, -0.12, -0.9]], 0.03, '#26384a'),
    ],
    tail: [{ at: [-3.25, 0.05, 0], shapes: [clay(fluke, { step: 0.11, paint: (x, y, z, color) => color.copy(dark).lerp(white, y < 0 ? 0.35 : 0), coat: 0.22 })] }],
  };
}, { far: 35 });

// ---- manta ray -------------------------------------------------------------

// it flies through the water: `wings` flap (4 metres from tip to tip)
export const manta = figure(() => {
  const [back, belly, mark] = shades('#2c3e58', '#eef3f4', '#d8e2e8');
  const paint = (x, y, z, color, normal) => {
    color.copy(back).lerp(mark, smoothstep(0.16, 0.05, Math.abs(Math.hypot(x - 0.1, Math.abs(z) - 0.1) - 0.42)) * smoothstep(0.35, 0.5, x + Math.abs(z)) * 0.8);
    if (normal.y < -0.15) color.copy(belly);
  };
  const body = melted(0.15, [
    egg([0, 0, 0], [0.95, 0.19, 0.55]), mirrored(bendy([[0.72, 0, 0.26], [0.98, -0.02, 0.27], [1.14, -0.09, 0.2]], [0.11, 0.075, 0.05])),
    flattened(2, 3, 0, bendy([[-0.7, 0.1, 0], [-0.92, 0.24, 0]], [0.13, 0.08])),
  ]);
  const wing = (side) => flattened(1, 4, 0, melted(0.2, [
    chain([[0.12, 0, 0], [0.04, 0, 0.55 * side], [-0.22, 0, 1.1 * side], [-0.62, 0, 1.68 * side]], [0.68, 0.52, 0.32, 0.12], 0.3),
  ]));
  const tail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.8, 0.02, 0], [-1.5, 0.05, 0.04], [-2.3, 0, -0.05]].map((point) => new THREE.Vector3(...point))), 14, 0.022, 6);
  return {
    body: [
      clay(body, { step: 0.055, paint, coat: 0.3 }), painted(tail, '#2c3e58', 0.3),
      ...eyes([0.72, 0.03, 0.36], 0.05, [0.4, 0.1, 1]),
      line(body, [[0.85, -0.05, -0.2], [0.93, -0.06, 0], [0.85, -0.05, 0.2]], 0.016, '#6a7a88'),
    ],
    wings: [1, -1].map((side) => ({ at: [0, 0, 0.3 * side], shapes: [clay(wing(side), { step: 0.055, paint, coat: 0.3 })] })),
  };
}, { far: 25 });

// ---- mermaid ---------------------------------------------------------------

export const mermaid = figure(() => {
  const [skin, blush, green, blue, shine] = shades('#e8b08c', '#e58e78', '#2fae8f', '#2a78b8', '#b8f0c8');
  const cheeks = spot([0.13, 0.625, 0.065], 0.012, 0.03);
  const paintSkin = (x, y, z, color) => {
    color.copy(skin).lerp(blush, cheeks(x, y, z) * 0.7);
    if (y > 0.185 && y < 0.325 && Math.abs(z) < 0.115) color.set('#8a55c4'); // her top
  };
  // rows of round scales
  const paintScales = (x, y, z, color) => {
    const along = y * 26 - x * 14, around = Math.atan2(z, x + 0.3) * 13 + (Math.floor(along) % 2) * 0.5;
    const inScale = Math.hypot((along - Math.floor(along)) - 0.5, (around - Math.floor(around)) - 0.5);
    color.lerpColors(green, blue, smoothstep(-0.3, -1, y)).lerp(shine, smoothstep(0.45, 0.1, inScale) * 0.45);
  };
  const chest = chain([[0, -0.04, 0], [0.005, 0.12, 0], [0.01, 0.3, 0]], [0.105, 0.09, 0.105], 0.05);
  const trunk = melted(0.05, [
    chest, roundStick([0.005, 0.355, -0.115], [0.005, 0.355, 0.115], 0.05), roundStick([0, 0.38, 0], [0.01, 0.52, 0], 0.045),
    bendy([[0.0, 0.355, 0.13], [0.05, 0.16, 0.24], [0.2, 0.1, 0.3]], [0.043, 0.034, 0.028]), egg([0.24, 0.1, 0.315], [0.045, 0.02, 0.032]),
  ]);
  const head = melted(0.03, [egg([0.03, 0.655, 0], [0.12, 0.135, 0.112]), egg([0.07, 0.6, 0], [0.075, 0.07, 0.07]), egg([0.152, 0.635, 0], [0.016, 0.014, 0.014])]);
  const strands = (x, y, z) => simplex2(z * 26 + x * 14, y * 5);
  const hair = bumpy(0.007, strands, melted(0.05, [
    egg([-0.015, 0.69, 0], [0.13, 0.135, 0.135]),
    bendy([[-0.06, 0.68, 0], [-0.2, 0.5, 0], [-0.24, 0.24, 0], [-0.36, 0.0, 0]], [0.12, 0.12, 0.085, 0.015]),
    mirrored(bendy([[-0.02, 0.68, 0.1], [-0.03, 0.5, 0.135], [-0.1, 0.32, 0.15], [-0.16, 0.12, 0.13]], [0.05, 0.05, 0.042, 0.01])),
  ]));
  const tail = bendy([[0, 0.02, 0], [0.0, -0.2, 0], [-0.08, -0.5, 0], [-0.32, -0.8, 0], [-0.62, -0.94, 0]], [0.115, 0.145, 0.12, 0.08, 0.04]);
  const waving = melted(0.03, [bendy([[0, 0, 0], [0.05, 0.05, -0.16], [0.07, 0.24, -0.2]], [0.043, 0.034, 0.027]), egg([0.075, 0.29, -0.2], [0.02, 0.05, 0.036])]);
  const paintFin = (x, y, z, color) => color.lerpColors(green, shine, smoothstep(0.1, 0.5, Math.hypot(x, y)));
  const shell = new THREE.CircleGeometry(1, 18, 0.35, Math.PI * 2 - 0.7).rotateZ(-Math.PI / 2);
  return {
    body: [
      clay(trunk, { step: 0.017, paint: paintSkin, coat: COAT.skin }), clay(head, { step: 0.018, paint: paintSkin, coat: COAT.skin }),
      clay(hair, { step: 0.02, paint: (x, y, z, color) => color.set('#d8452c').multiplyScalar(0.85 + strands(x, y, z) * 0.25), coat: COAT.fur }),
      clay(tail, { step: 0.02, paint: paintScales, coat: 0.18 }),
      ...eyes([0.128, 0.668, 0.045], 0.024, [1, 0, 0.25], { iris: '#2f9a72', white: '#fbf8f2' }),
      line(head, [[0.14, 0.59, -0.032], [0.155, 0.578, 0], [0.14, 0.59, 0.032]], 0.0055, '#c4485a'),
      ...[-1, 1].map((side) => patch(trunk, [0.12, 0.27, side * 0.05], shell, { size: 0.05, lift: 0.012, paint: '#c79af0', coat: 0.3 })),
      patch(hair, [0.09, 0.79, 0.07], flower(), { size: 0.04, lift: 0.012, paint: '#ffd84f' }),
    ],
    arm: [{ at: [0.0, 0.355, -0.13], shapes: [clay(waving, { step: 0.02, paint: '#e8b08c', coat: COAT.skin })] }],
    tail: [{ at: [-0.62, -0.94, 0], shapes: [fin([[0.04, 0.03], [-0.12, 0.16], [-0.36, 0.3], [-0.3, 0.08], [-0.24, 0], [-0.3, -0.1], [-0.3, -0.34], [-0.1, -0.16], [0.03, -0.03]], { paint: paintFin }).rotateX(Math.PI / 2 - 0.4)] }],
  };
});

// a flat star with round points: a starfish in her hair
function flower() {
  const outline = Array.from({ length: 40 }, (_, i) => {
    const angle = (i / 40) * Math.PI * 2, out = 0.62 + 0.38 * Math.cos(angle * 5);
    return new THREE.Vector2(Math.cos(angle) * out, Math.sin(angle) * out);
  });
  return new THREE.ShapeGeometry(new THREE.Shape(outline));
}

// ---- rubber duck -----------------------------------------------------------

export const rubberDuck = figure(() => {
  const shape = melted(0.05, [
    egg([0, 0.15, 0], [0.24, 0.16, 0.18]), roundStick([-0.16, 0.2, 0], [-0.27, 0.3, 0], 0.08, 0.02),
    egg([0.14, 0.4, 0], [0.13, 0.125, 0.12]), mirrored(egg([-0.03, 0.18, 0.165], [0.12, 0.075, 0.04], 0.25)),
  ]);
  const beak = melted(0.012, [flattened(1, 2, 0.385, egg([0.27, 0.385, 0], [0.075, 0.05, 0.065])), flattened(1, 2, 0.36, egg([0.26, 0.36, 0], [0.055, 0.04, 0.05]))]);
  return {
    body: [
      clay(shape, { step: 0.027, paint: '#ffd21e', coat: 0.12 }), clay(beak, { step: 0.015, paint: '#f5821f', coat: 0.12 }),
      ...eyes([0.215, 0.445, 0.07], 0.027, [1, 0.1, 0.8], { iris: '#17120e', white: '#ffffff' }),
    ],
  };
});

// ---- disco ball ------------------------------------------------------------

const DISCO_COLORS = ['#ff5a9a', '#ffd84f', '#5ae0ff', '#8dff7a', '#b98bff'];

// for the crabs: a mirror ball, with a beam of light in every colour
export function discoBall() {
  const ball = new THREE.Group();
  const mirrors = new THREE.IcosahedronGeometry(0.32, 3);
  const colors = [];
  for (let i = 0; i < mirrors.attributes.position.count; i += 3) {
    const { r, g, b } = new THREE.Color(DISCO_COLORS[(i / 3) % DISCO_COLORS.length]).lerp(new THREE.Color('#ffffff'), (i % 7) / 10);
    for (let corner = 0; corner < 3; corner++) colors.push(r, g, b);
  }
  mirrors.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  ball.add(new THREE.Mesh(mirrors, discoMaterial()));
  DISCO_COLORS.forEach((color, i) => {
    const beam = new THREE.Mesh(beamShape(), beamMaterial(color));
    beam.rotation.set(0, (i / DISCO_COLORS.length) * Math.PI * 2, -0.75, 'YXZ');
    ball.add(beam);
  });
  return ball;
}
const discoMaterial = remember(() => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.15, metalness: 0.35, emissive: '#554466' }));
const beamShape = remember(() => withBothSides(painted(new THREE.ConeGeometry(0.32, 3, 20, 1, true).translate(0, -1.5, 0).rotateZ(Math.PI / 2), '#ffffff')));
const beamMaterial = remember((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }));
