// Animals of the beach and the sea: crab, turtle, frog, dolphin and fish.
import * as THREE from 'three';
import { mulberry32, simplex2, smoothstep } from '../../noise.js';
import { remember } from '../../remember.js';
import { COAT, clay, coarser, eyes, fin, line, painted } from '../../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, melted, mirrored, roundStick } from '../../shaping/distance.js';
import { mergeShapes } from '../../shaping/merge.js';
import { figure } from '../figure.js';
import { shades, spot } from '../paint.js';

// ---- crab ------------------------------------------------------------------

// surprise: every crab wears a sun hat
function sunHat() {
  const outline = [[0.09, 0], [0.15, -0.004], [0.195, 0.006], [0.198, 0.012], [0.15, 0.006], [0.102, 0.012], [0.098, 0.06], [0.085, 0.09], [0.05, 0.1], [0, 0.1]].map(([radius, up]) => new THREE.Vector2(radius, up));
  const [straw, darker] = shades('#f2d98c', '#cfa750');
  const weave = (x, y, z, color) => color.lerpColors(darker, straw, 0.65 + 0.35 * Math.sin(Math.atan2(z, x) * 26) * Math.sin(Math.hypot(x, z) * 260 + y * 260));
  const ribbon = new THREE.CylinderGeometry(0.1, 0.104, 0.03, 24, 1, true).translate(0, 0.03, 0);
  return [painted(new THREE.LatheGeometry(outline, 28), weave, COAT.cloth), painted(ribbon, '#3070d0', COAT.cloth)]
    .map((geometry) => geometry.rotateZ(0.12).translate(-0.02, 0.29, 0));
}

export const crab = figure(() => {
  const [red, dark, pale] = shades('#e2512e', '#a92f1c', '#f7c79a');
  const paint = (x, y, z, color) => {
    color.copy(red).lerp(pale, smoothstep(0.17, 0.1, y));
    color.lerp(dark, smoothstep(0.35, 0.75, simplex2(x * 22, z * 22 + y * 9)) * 0.55 * smoothstep(0.2, 0.26, y));
  };
  const shell = bumpy(0.004, (x, y, z) => simplex2(x * 26, z * 26), melted(0.03, [
    egg([0, 0.2, 0], [0.165, 0.095, 0.25]), mirrored(egg([0.09, 0.19, 0.13], [0.09, 0.065, 0.09])),
  ]));
  const claws = mirrored(melted(0.02, [
    bendy([[0.1, 0.19, 0.2], [0.19, 0.2, 0.33], [0.27, 0.22, 0.3]], [0.036, 0.04, 0.036]),
    chain([[0.29, 0.225, 0.29], [0.36, 0.26, 0.26], [0.45, 0.25, 0.19]], [0.052, 0.058, 0.011]),
    chain([[0.31, 0.2, 0.27], [0.4, 0.185, 0.2]], [0.036, 0.009]),
  ]));
  const stalks = mirrored(roundStick([0.13, 0.25, 0.075], [0.16, 0.345, 0.085], 0.02, 0.016));
  const legs = [-1, 1].flatMap((side) => [-0.11, -0.01, 0.09].map((x) => ({ at: [x, 0.17, 0.2 * side], shapes: [
    clay(bendy([[0, 0, 0], [0, 0.055, 0.11 * side], [0, -0.05, 0.2 * side], [0, -0.165, 0.225 * side]], [0.032, 0.028, 0.02, 0.006], 3), { step: 0.021, paint: (px, y, z, color) => color.lerpColors(dark, red, smoothstep(-0.16, -0.02, y)), coat: 0.35 }),
  ] })));
  return {
    body: [
      clay(melted(0.015, [shell, claws, stalks]), { step: 0.022, paint, coat: 0.32 }),
      ...eyes([0.163, 0.37, 0.087], 0.038, [1, 0, 0.12], { iris: '#2f6fb0', white: '#fdf8ee' }),
      line(shell, [[0.17, 0.19, -0.05], [0.18, 0.165, 0], [0.17, 0.19, 0.05]], 0.006, '#6e1c10'),
      ...sunHat(),
    ],
    legs,
  };
});

// ---- turtles ---------------------------------------------------------------

// the middles of the plates on a turtle's back, as shares of the shell
const PLATES = [[0.72, 0], [0.37, 0], [0, 0], [-0.37, 0], [-0.72, 0], [0.58, 0.55], [0.2, 0.62], [-0.2, 0.62], [-0.58, 0.55]];
const RIM_PLATES = 22;

// how close a spot is to the groove between two plates: 0 = on it
function toGroove(x, z) {
  let nearest = 9, second = 9;
  for (const [px, pz] of PLATES) {
    const away = Math.hypot(x - px, Math.abs(z) - pz);
    if (away < nearest) { second = nearest; nearest = away; } else if (away < second) second = away;
  }
  return second - nearest;
}

function shellParts([length, height, width], y, [light, dark, groove, belly]) {
  const onRim = (x, z) => Math.hypot(x / length, z / width) > 0.9;
  const depth = (x, py, z) => {
    if (onRim(x, z)) return Math.abs(Math.sin(Math.atan2(z / width, x / length) * RIM_PLATES / 2)) < 0.12 ? 1 : 0;
    return 1 - smoothstep(0.02, 0.14, toGroove(x / length, z / width)) - 0.4;
  };
  const dome = bumpy(height * 0.035, depth, egg([0, y, 0], [length, height, width]));
  const rim = flattened(1, 3.2, y, egg([0, y, 0], [length * 1.09, height * 0.55, width * 1.1]));
  return clay(melted(0.02, [dome, rim]), {
    step: 0.027, coat: 0.3,
    paint(x, py, z, color, normal) {
      if (normal.y < -0.3) { color.copy(belly); return; }
      const edge = onRim(x, z) ? Math.abs(Math.sin(Math.atan2(z / width, x / length) * RIM_PLATES / 2)) : smoothstep(0, 0.2, toGroove(x / length, z / width));
      color.lerpColors(groove, dark, smoothstep(0, 0.5, edge)).lerp(light, smoothstep(0.45, 1, edge) * (0.7 + 0.3 * simplex2(x * 14, z * 14)));
    },
  });
}

const paintScales = (skin, gap) => (x, y, z, color) => color.lerpColors(gap, skin, 0.55 + 0.45 * smoothstep(-0.25, 0.2, simplex2(x * 38, z * 38 + y * 30)));

export const turtle = figure(() => {
  const [skin, gap] = shades('#93b765', '#5d8242');
  const paint = paintScales(skin, gap);
  const neck = melted(0.03, [
    chain([[0.3, 0.17, 0], [0.46, 0.22, 0], [0.54, 0.28, 0]], [0.09, 0.075, 0.075], 0.04),
    egg([0.6, 0.31, 0], [0.125, 0.095, 0.095]), egg([0.675, 0.295, 0], [0.06, 0.055, 0.06]),
    roundStick([-0.36, 0.14, 0], [-0.54, 0.1, 0], 0.045, 0.01),
  ]);
  return {
    body: [
      shellParts([0.42, 0.24, 0.35], 0.19, shades('#a58a45', '#6b5a2c', '#33301a', '#e6d59c')),
      clay(neck, { step: 0.022, paint, coat: 0.5 }),
      ...eyes([0.655, 0.345, 0.068], 0.027, [1, 0.1, 0.7], { iris: '#6b4a1c' }),
      line(neck, [[0.66, 0.28, 0.07], [0.725, 0.27, 0.03], [0.74, 0.268, 0], [0.725, 0.27, -0.03], [0.66, 0.28, -0.07]], 0.0055, '#41582c'),
    ],
    legs: [1, -1].flatMap((front) => [1, -1].map((side) => ({ at: [0.26 * front, 0.15, 0.24 * side], shapes: [
      clay(melted(0.03, [chain([[0, 0, 0], [0.03 * front, -0.03, 0.12 * side], [0.05, -0.105, 0.15 * side]], [0.075, 0.07, 0.058]), flattened(1, 1.8, -0.125, egg([0.075, -0.125, 0.155 * side], [0.075, 0.045, 0.06]))]), { step: 0.024, paint, coat: 0.5 }),
    ] }))),
  };
});

// a sea turtle swims with long flippers: legs 0 and 1 are the big ones in front
export const seaTurtle = figure(() => {
  const [skin, gap] = shades('#86a98f', '#3f6152');
  const paint = paintScales(skin, gap);
  const flipper = (side, long) => clay(flattened(1, 3.2, 0, bendy([[0, 0, 0], [0.1 * long, 0, 0.22 * long * side], [-0.12 * long, 0, 0.52 * long * side], [-0.36 * long, 0, 0.7 * long * side]], [0.1, 0.105 * long + 0.02, 0.075 * long + 0.02, 0.012])), { step: 0.026, paint, coat: 0.35 });
  const head = melted(0.03, [
    chain([[0.34, 0, 0], [0.52, 0.03, 0]], [0.1, 0.085]), egg([0.6, 0.05, 0], [0.135, 0.1, 0.1]), egg([0.7, 0.03, 0], [0.055, 0.055, 0.055]),
  ]);
  return {
    body: [
      shellParts([0.46, 0.19, 0.37], 0.03, shades('#c98f45', '#7a4f25', '#35271a', '#efe2ae')),
      clay(head, { step: 0.024, paint, coat: 0.35 }),
      ...eyes([0.655, 0.075, 0.08], 0.027, [0.8, 0.1, 1], { iris: '#2c2016' }),
      line(head, [[0.67, 0.02, 0.075], [0.745, 0.012, 0], [0.67, 0.02, -0.075]], 0.0055, '#2f4a3c'),
    ],
    legs: [[0.27, 1.15], [-0.34, 0.5]].flatMap(([x, long]) => [1, -1].map((side) => ({ at: [x, 0.0, 0.22 * side], shapes: [flipper(side, long)] }))),
  };
});

// ---- frog ------------------------------------------------------------------

const toes = ([x, y, z], side, spread) => [-0.6, 0, 0.6].map((turn) => {
  const tip = [x + Math.cos(turn) * spread, y - 0.004, z + (Math.sin(turn) + 0.25) * spread * side];
  return melted(0.006, [roundStick([x, y, z], tip, 0.012, 0.008), egg(tip, [0.013, 0.01, 0.013])]);
});

export const frog = figure(() => {
  const [green, dark, cream, stripe] = shades('#5cb83f', '#2f7a2a', '#eef0bb', '#b4e066');
  const paint = (x, y, z, color) => {
    color.copy(green).lerp(dark, smoothstep(0.35, 0.6, simplex2(x * 17 + 3, z * 17)) * smoothstep(0.12, 0.17, y));
    color.lerp(stripe, spot([0, 0, 0.075], 0.012, 0.012)(0, 0, z) * smoothstep(0.16, 0.2, y) * 0.7);
    color.lerp(cream, smoothstep(0.115, 0.085, y) * smoothstep(-0.18, -0.05, x));
  };
  const shape = melted(0.035, [
    chain([[-0.13, 0.085, 0], [0, 0.125, 0], [0.09, 0.155, 0]], [0.075, 0.108, 0.095], 0.05),
    egg([0.145, 0.175, 0], [0.095, 0.064, 0.115]),
    mirrored(egg([0.125, 0.232, 0.066], [0.042, 0.042, 0.038])),
    mirrored(bendy([[0.07, 0.11, 0.09], [0.075, 0.065, 0.155], [0.12, 0.018, 0.135]], [0.034, 0.024, 0.017])),
    mirrored(melted(0.008, toes([0.125, 0.012, 0.135], 1, 0.05))),
  ]);
  return {
    body: [
      clay(shape, { step: 0.0165, paint, coat: 0.2 }),
      ...eyes([0.14, 0.243, 0.076], 0.034, [0.8, 0.1, 0.75], { iris: '#e8b52a', white: '#f4d04a' }),
      line(shape, [[0.13, 0.155, 0.112], [0.2, 0.15, 0.075], [0.242, 0.152, 0], [0.2, 0.15, -0.075], [0.13, 0.155, -0.112]], 0.0045, '#2a5c22'),
    ],
    legs: [-1, 1].map((side) => ({ at: [-0.1, 0.095, 0.1 * side], shapes: [clay(melted(0.012, [
      bendy([[0, 0, 0], [0.11, 0.015, 0.06 * side], [0.01, -0.025, 0.1 * side], [-0.075, -0.06, 0.085 * side], [0.02, -0.08, 0.1 * side]], [0.052, 0.05, 0.03, 0.022, 0.015]),
      ...toes([0.02, -0.083, 0.1 * side], side, 0.07),
    ]), { step: 0.0155, paint: (x, y, z, color) => color.copy(green).lerp(dark, smoothstep(0.2, 0.45, Math.sin(x * 75))), coat: 0.2 })] })),
  };
});

// ---- dolphin ---------------------------------------------------------------

export const dolphin = figure(() => {
  const [back, side, belly] = shades('#4c6f8f', '#8fb0c6', '#f3f7f8');
  const paint = (x, y, z, color) => {
    const wave = Math.sin(x * 3.2 + 0.6) * 0.05;
    color.copy(back).lerp(side, smoothstep(0.12, 0.02, y + wave)).lerp(belly, smoothstep(-0.05, -0.12, y + wave * 0.6) * smoothstep(-1.1, -0.7, x));
    if (Math.abs(z) > 0.24) color.copy(back); // the flippers
  };
  const shape = melted(0.05, [
    chain([[-1.15, 0.01, 0], [-0.75, 0.02, 0], [-0.25, 0.02, 0], [0.25, 0.01, 0], [0.62, 0, 0]], [0.055, 0.12, 0.23, 0.265, 0.2], 0.2),
    egg([0.68, 0.055, 0], [0.19, 0.155, 0.155]), // the forehead
    chain([[0.78, -0.045, 0], [1.02, -0.065, 0]], [0.085, 0.048]),
    flattened(2, 4, 0, bendy([[0.08, 0.2, 0], [-0.06, 0.38, 0], [-0.2, 0.5, 0]], [0.16, 0.09, 0.015])),
    mirrored(flattened(1, 3, -0.16, bendy([[0.36, -0.16, 0.16], [0.26, -0.16, 0.36], [0.08, -0.16, 0.52]], [0.1, 0.085, 0.015]))),
    mirrored(flattened(1, 3.4, 0.01, bendy([[-1.12, 0.01, 0.01], [-1.23, 0.01, 0.2], [-1.4, 0.01, 0.38]], [0.1, 0.085, 0.014]))),
  ]);
  return {
    body: [
      clay(shape, { step: 0.036, paint, coat: 0.12 }),
      ...eyes([0.7, 0.015, 0.142], 0.027, [0.5, 0.05, 1], { iris: '#2b3a4a' }),
      line(shape, [[0.72, -0.075, 0.13], [0.84, -0.07, 0.08], [1.03, -0.062, 0.04], [1.07, -0.062, 0], [1.03, -0.062, -0.04], [0.84, -0.07, -0.08], [0.72, -0.075, -0.13]], 0.0075, '#3a566e', 0.2),
    ],
  };
});

// ---- fish ------------------------------------------------------------------

const PALE = new THREE.Color('#fffbe8'), INK = new THREE.Color('#1c1c2a');
const above = (value, edge) => smoothstep(edge - 0.12, edge + 0.12, value);
const inBand = (value, middle, half) => 1 - smoothstep(half - 0.005, half + 0.005, Math.abs(value - middle));
// every colour of fish has its own pattern: (x, y) -> [how white, how dark]
const PATTERNS = [
  (x) => [Math.max(inBand(x, 0.09, 0.022), inBand(x, -0.09, 0.02)), Math.max(inBand(x, 0.09, 0.033), inBand(x, -0.09, 0.031))], // clownfish
  (x, y) => [above(-y * 14, 0.5) * 0.7, above(Math.sin(x * 48 + y * 18), 0.45) * above(y * 14, -0.4) * 0.75], // tiger stripes
  (x, y) => [above(-y * 14, 0.5) * 0.8, inBand(y, 0.018, 0.011) * 0.9], // one long stripe
  (x, y) => [above(Math.sin(x * 78) * Math.sin(y * 78 + 0.8), 0.42) * 0.9, 0], // dots
];

// `pattern`: a number, see PATTERNS (none: one colour all over)
function fishShapes(colorName, pattern, finName = colorName) {
  const [color, finColor] = shades(colorName, finName);
  const deep = color.clone().multiplyScalar(0.55), finEdge = finColor.clone().multiplyScalar(0.55);
  const paint = (x, y, z, out) => {
    const [white, dark] = PATTERNS[pattern]?.(x, y) ?? [0, 0];
    out.copy(color).lerp(deep, smoothstep(0.03, 0.1, y) * 0.7).lerp(INK, dark * (1 - white)).lerp(PALE, white);
  };
  const body = flattened(2, 1.9, 0, chain([[-0.24, 0, 0], [-0.1, 0.002, 0], [0.06, 0, 0], [0.18, -0.008, 0]], [0.026, 0.078, 0.094, 0.05], 0.07));
  // dark at the edge, where a fin is thinnest
  const fins = (rootX, rootY, size) => (x, y, z, out) => out.copy(finColor).lerp(finEdge, smoothstep(0.4, 1.1, Math.hypot(x - rootX, y - rootY) / size));
  const sideFin = fin([[0.01, 0.012], [-0.05, 0.03], [-0.1, 0], [-0.07, -0.04], [0, -0.016]], { paint: fins(0, 0, 0.1) });
  return {
    body: [
      clay(body, { step: 0.0145, paint, coat: 0.18 }),
      fin([[0.1, 0.07], [0.05, 0.135], [-0.04, 0.14], [-0.14, 0.095], [-0.17, 0.04], [0, 0.05]], { paint: fins(0, 0.05, 0.1) }),
      fin([[-0.02, -0.07], [-0.08, -0.125], [-0.15, -0.09], [-0.16, -0.035]], { paint: fins(-0.08, -0.05, 0.09) }),
      ...[1, -1].map((side) => sideFin.clone().rotateY(side * 0.7).rotateX(side * 0.35).translate(0.06, -0.025, side * 0.044)),
      ...eyes([0.153, 0.016, 0.03], 0.018, [0.45, 0.05, 1], { iris: '#e8c04a', white: '#fff6da' }),
      line(body, [[0.222, -0.022, 0.012], [0.23, -0.018, 0], [0.222, -0.022, -0.012]], 0.0035, '#5a2a2a'),
    ],
    tail: [{ at: [-0.235, 0, 0], shapes: [
      fin([[0.02, 0.018], [-0.06, 0.06], [-0.15, 0.115], [-0.125, 0.045], [-0.105, 0], [-0.125, -0.045], [-0.15, -0.115], [-0.06, -0.06], [0.02, -0.018]], { paint: fins(0, 0, 0.17) }),
    ] }],
  };
}
const fishKind = remember((color, pattern) => figure(() => fishShapes(color, pattern)));

// a whole fish in one simple shape, for a big school (see underwater/shoals.js)
export const smallFish = remember((color, pattern, fins) => {
  const { body, tail: [{ at, shapes }] } = coarser(2.4, () => fishShapes(color, pattern, fins));
  return mergeShapes([...body, ...shapes.map((shape) => shape.translate(...at))]);
});

const kindOfColor = new Map(); // colour -> its pattern, given out in turns
export function fish(color) {
  if (!kindOfColor.has(color)) kindOfColor.set(color, kindOfColor.size % PATTERNS.length);
  const { body, tail: [tail] } = fishKind(color, kindOfColor.get(color))();
  return { body, tail };
}

// ---- octopus ---------------------------------------------------------------

const ARMS = 8;

// arms wave: `arms` are the joints, `tips` hang on their ends
export const octopus = figure(() => {
  const [purple, dark, pale] = shades('#c2506e', '#7d2b52', '#f6c3b4');
  const rng = mulberry32(8);
  const dots = Array.from({ length: 26 }, () => [rng() * 6.3, rng()]);
  const paint = (x, y, z, color) => {
    color.copy(purple).lerp(dark, smoothstep(0.3, 0.7, simplex2(x * 5 + y * 3, z * 5 + y * 4)) * 0.7);
    const around = Math.atan2(z, x) + Math.PI;
    for (const [angle, up] of dots) color.lerp(pale, 0.65 * smoothstep(0.075, 0.02, Math.hypot((around - angle) * 0.4, y - 0.4 - up * 0.7)));
  };
  const head = melted(0.12, [egg([-0.1, 0.75, 0], [0.38, 0.45, 0.35], 0.35), egg([0.08, 0.36, 0], [0.27, 0.2, 0.27]), mirrored(egg([0.23, 0.47, 0.16], [0.1, 0.1, 0.09]))]);
  const arm = bendy([[0, 0, 0], [0.3, -0.06, 0], [0.62, -0.17, 0.04], [0.92, -0.16, 0.14], [1.1, -0.02, 0.22], [1.08, 0.12, 0.2]], [0.12, 0.1, 0.075, 0.055, 0.042, 0.033]);
  const paintArm = (x, y, z, color, normal) => color.copy(purple).lerp(dark, smoothstep(0.2, 0.7, simplex2(x * 6, z * 8)) * 0.6).lerp(pale, smoothstep(-0.35, -0.65, normal.y));
  const suckers = Array.from({ length: 9 }, (_, i) => line(arm, [[0.16 + i * 0.09, -0.4, 0], [0.18 + i * 0.09, -0.4, 0.0]], 0.022 - i * 0.0013, '#fbe3d6', 0.3));
  const armShape = clay(arm, { step: 0.04, paint: paintArm, coat: 0.18 });
  return {
    body: [
      clay(head, { step: 0.04, paint, coat: 0.18 }),
      ...eyes([0.3, 0.52, 0.18], 0.075, [1, 0.05, 0.4], { iris: '#f0b43c', white: '#fdf0d2' }),
      line(head, [[0.36, 0.33, -0.09], [0.4, 0.29, 0], [0.36, 0.33, 0.09]], 0.014, '#5c1d38'),
    ],
    arms: Array.from({ length: ARMS }, (_, i) => {
      const turn = ((i + 0.5) / ARMS) * Math.PI * 2;
      return { at: [0.06 + Math.cos(turn) * 0.16, 0.27, Math.sin(turn) * 0.16], shapes: [armShape, ...suckers].map((shape) => shape.clone().rotateY(-turn)) };
    }),
  };
});

// ---- seal ------------------------------------------------------------------

// legs: two flippers in front, two behind
export const seal = figure(() => {
  const [grey, dark, pale] = shades('#8d99a3', '#59646e', '#dfe3e2');
  const paint = (x, y, z, color) => color.copy(grey).lerp(dark, smoothstep(0.3, 0.6, simplex2(x * 9 + y * 3, z * 9 + 4)) * smoothstep(0.12, 0.24, y)).lerp(pale, smoothstep(0.16, 0.06, y) * smoothstep(-0.7, -0.4, x));
  const shape = melted(0.06, [
    bendy([[-0.85, 0.08, 0], [-0.45, 0.16, 0], [0, 0.23, 0], [0.32, 0.34, 0], [0.47, 0.52, 0]], [0.06, 0.16, 0.225, 0.18, 0.12]),
    egg([0.54, 0.6, 0], [0.15, 0.125, 0.13]), mirrored(egg([0.67, 0.56, 0.035], [0.055, 0.045, 0.05])),
  ]);
  const flipper = (long, side) => clay(flattened(1, 2.6, -0.06, bendy([[0, 0, 0], [0.03, -0.06, 0.16 * long * side], [-0.1, -0.07, 0.3 * long * side]], [0.07, 0.085, 0.03])), { step: 0.022, paint: '#59646e', coat: 0.3 });
  return {
    body: [
      clay(shape, { step: 0.03, paint, coat: 0.22 }),
      ...eyes([0.63, 0.65, 0.075], 0.032, [1, 0.1, 0.55]),
      clay(egg([0.725, 0.585, 0], [0.022, 0.018, 0.026]), { step: 0.009, paint: '#25201f', coat: 0.1 }),
      line(shape, [[0.68, 0.535, -0.06], [0.72, 0.54, 0], [0.68, 0.535, 0.06]], 0.005, '#3a4148'),
    ],
    legs: [[0.22, 0.17, 1], [-0.8, 0.12, 0.8]].flatMap(([x, y, long]) => [1, -1].map((side) => ({ at: [x, y, (x > 0 ? 0.17 : 0.03) * side], shapes: [flipper(long, side)] }))),
  };
});
