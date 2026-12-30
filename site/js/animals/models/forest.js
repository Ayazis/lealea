// Animals of the hills and the meadows: monkey, pig, chicken, snail and unicorn.
import * as THREE from 'three';
import { simplex2, smoothstep } from '../../noise.js';
import { COAT, clay, eye, eyes, line, painted, patch } from '../../shaping/clay.js';
import { bendy, bumpy, chain, egg, flattened, melted, mirrored, roundStick } from '../../shaping/distance.js';
import { figure, fourLegs } from '../figure.js';
import { anyOf, shades, spot } from '../paint.js';
import { foldedWing, tailFan } from '../wings.js';

const NOSTRIL = new THREE.CircleGeometry(1, 8);

// ---- monkey ----------------------------------------------------------------

export const monkey = figure(() => {
  const [fur, dark, pale, skin] = shades('#8f5f36', '#5e3a20', '#c89a68', '#eab98f');
  const face = anyOf(spot([0.46, 0.965, 0.065], 0.066), spot([0.5, 0.85, 0], 0.115), spot([0.33, 0.95, 0.225], 0.05, 0.01));
  const bald = (x, y, z) => (x > 0.36 || Math.abs(z) > 0.195 ? face(x, y, z) : 0);
  const paint = (x, y, z, color) => {
    color.copy(fur).lerp(dark, smoothstep(0.62, 0.8, y) * smoothstep(0.1, -0.1, x) * 0.6 + smoothstep(1.02, 1.12, y) * 0.7);
    color.lerp(pale, smoothstep(0.52, 0.4, y) * smoothstep(-0.3, 0, x));
    color.lerp(skin, bald(x, y, z));
  };
  const head = melted(0.05, [
    egg([0.31, 0.93, 0], [0.18, 0.175, 0.17]),
    egg([0.45, 0.85, 0], [0.095, 0.075, 0.095]), // the muzzle
    roundStick([0.43, 1.005, -0.06], [0.43, 1.005, 0.06], 0.035), // brow
  ]);
  const ears = mirrored(flattened(0, 2.2, 0.3, egg([0.3, 0.95, 0.205], [0.075, 0.075, 0.06])));
  const tail = bendy([[-0.3, 0.5, 0], [-0.46, 0.5, 0.02], [-0.6, 0.62, 0.04], [-0.62, 0.82, 0.05], [-0.5, 0.95, 0.05], [-0.38, 0.88, 0.05], [-0.42, 0.78, 0.05]], [0.05, 0.036, 0.033, 0.031, 0.029, 0.026, 0.022]);
  const shape = melted(0.05, [chain([[-0.2, 0.5, 0], [0, 0.56, 0], [0.17, 0.66, 0], [0.26, 0.8, 0]], [0.165, 0.175, 0.155, 0.1], 0.08), head, ears, tail]);
  return {
    body: [
      clay(shape, { step: 0.034, paint, coat: (x, y, z) => 1 - 0.45 * bald(x, y, z) }),
      ...eyes([0.462, 0.96, 0.066], 0.032, [1, 0, 0.25], { iris: '#a8672a', white: '#f4ece0' }),
      line(shape, [[0.5, 0.835, -0.075], [0.55, 0.81, -0.04], [0.56, 0.803, 0], [0.55, 0.81, 0.04], [0.5, 0.835, 0.075]], 0.006, '#7a3f2c'),
      ...[-1, 1].map((side) => patch(shape, [0.56, 0.875, side * 0.017], NOSTRIL, { size: 0.0085, paint: '#5a3020' })),
    ],
    legs: fourLegs({ front: 0.17, back: -0.17, y: 0.52, z: 0.13 }, (side, front) => [clay(melted(0.03, [
      chain([[0, 0, 0], [front ? -0.03 : 0.05, -0.24, 0.025 * side], [0, -0.47, 0.02 * side]], [front ? 0.075 : 0.09, 0.055, 0.04]),
      egg([0.035, -0.49, 0.02 * side], [0.075, 0.028, 0.045]),
      roundStick([0.03, -0.487, -0.02 * side], [0.06, -0.49, -0.045 * side], 0.017),
    ]), { step: 0.028, paint: (x, y, z, color) => color.copy(fur).lerp(skin, smoothstep(-0.42, -0.45, y)), coat: (x, y) => (y < -0.44 ? COAT.skin : COAT.fur) })]),
  };
});

// ---- pig -------------------------------------------------------------------

export const pig = figure(() => {
  const [pink, rosy, pale, mud] = shades('#f2a5ab', '#e07f8c', '#f9cdca', '#a9735e');
  const paint = (x, y, z, color) => {
    color.copy(pink).lerp(pale, smoothstep(0.42, 0.2, y));
    color.lerp(rosy, Math.max(smoothstep(0.66, 0.7, x), spot([0.56, 0.52, 0.17], 0.02, 0.06)(x, y, z) * 0.6, smoothstep(0.77, 0.86, y) * 0.5));
    const patchy = simplex2(x * 3.1 + 5, y * 3.1 + z * 2.2);
    color.lerp(mud, smoothstep(0.5, 0.58, patchy) * smoothstep(0.3, 0.1, x) * 0.5);
  };
  const ears = mirrored(flattened(0, 2.4, 0.47, chain([[0.47, 0.76, 0.12], [0.5, 0.86, 0.165], [0.62, 0.84, 0.19]], [0.075, 0.07, 0.022])));
  const shape = melted(0.05, [
    chain([[-0.26, 0.47, 0], [0.02, 0.45, 0], [0.24, 0.49, 0]], [0.265, 0.285, 0.25], 0.1),
    egg([0.45, 0.6, 0], [0.21, 0.2, 0.2]),
    mirrored(egg([0.52, 0.53, 0.1], [0.1, 0.09, 0.08])),
    roundStick([0.58, 0.58, 0], [0.685, 0.565, 0], 0.1, 0.08),
    ears,
  ]);
  const curl = Array.from({ length: 13 }, (_, i) => [-0.5 - i * 0.009, 0.58 + Math.sin(i * 0.95) * 0.045, Math.cos(i * 0.95) * 0.045 - 0.045]);
  const snout = roundStick([0.735, 0.56, 0], [0.75, 0.56, 0], 0.078, 0.066);
  return {
    body: [
      clay(shape, { step: 0.037, paint, coat: COAT.skin }),
      clay(flattened(0, 1.6, 0.74, snout), { step: 0.018, paint: rosy.getStyle(), coat: 0.4 }),
      ...[-1, 1].map((side) => patch(flattened(0, 1.6, 0.74, snout), [0.82, 0.565, side * 0.028], NOSTRIL, { size: 0.015, lift: 0.001, paint: '#8c3f4c' })),
      clay(chain(curl, curl.map((_, i) => 0.021 - i * 0.0009)), { step: 0.013, paint: rosy.getStyle(), coat: COAT.skin }),
      ...eyes([0.595, 0.675, 0.107], 0.03, [1, 0.05, 0.6], { iris: '#4c6f8c' }),
      line(shape, [[0.7, 0.5, -0.06], [0.72, 0.475, 0], [0.7, 0.5, 0.06]], 0.007, '#a84f5e'),
    ],
    legs: fourLegs({ front: 0.24, back: -0.26, y: 0.32, z: 0.155 }, () => [clay(chain([[0, 0, 0], [0, -0.17, 0], [0.012, -0.27, 0]], [0.095, 0.066, 0.056]),
      { step: 0.031, paint: (x, y, z, color) => color.copy(pink).lerp(mud, smoothstep(-0.22, -0.245, y)), coat: COAT.skin })]),
  };
});

// ---- chicken ---------------------------------------------------------------

const CHICKENS = [['#fbf7ee', '#e6dcc8'], ['#c06a30', '#7c3a18'], ['#f3dcae', '#c99a58']]; // [body, tail and wing tips]
const HENS = CHICKENS.map(([plumage, tips]) => figure(() => {
  const [body, end, red] = shades(plumage, tips, '#d6282c');
  const shape = bumpy(0.0022, (x, y, z) => simplex2(x * 20, y * 24 + z * 16), melted(0.06, [
    egg([-0.02, 0.34, 0], [0.215, 0.165, 0.15], 0.15),
    chain([[0.1, 0.38, 0], [0.18, 0.5, 0], [0.2, 0.575, 0]], [0.115, 0.075, 0.068], 0.05),
    roundStick([-0.12, 0.38, 0], [-0.25, 0.5, 0], 0.1, 0.03),
  ]));
  const comb = flattened(2, 2, 0, melted(0.012, [[0.255, 0.638, 0.02], [0.222, 0.665, 0.028], [0.182, 0.66, 0.028], [0.15, 0.632, 0.02]].map(([x, y, r]) => egg([x, y, 0], [r, r * 1.15, r]))));
  const wattles = mirrored(egg([0.252, 0.51, 0.014], [0.018, 0.032, 0.013]));
  return {
    body: [
      clay(shape, { step: 0.025, paint: (x, y, z, color) => color.copy(body).lerp(end, smoothstep(-0.15, -0.26, x) * 0.8) }),
      clay(comb, { step: 0.011, paint: red.getStyle(), coat: COAT.skin }),
      clay(wattles, { step: 0.01, paint: red.getStyle(), coat: COAT.skin }),
      clay(melted(0.006, [roundStick([0.262, 0.575, 0], [0.33, 0.556, 0], 0.024, 0.006), roundStick([0.262, 0.558, 0], [0.31, 0.546, 0], 0.017, 0.006)]), { step: 0.009, paint: '#f0a02a', coat: 0.4 }),
      ...eyes([0.243, 0.598, 0.05], 0.014, [0.5, 0.05, 1], { iris: '#d2701c' }),
      ...tailFan({ at: [-0.2, 0.46, 0], tilt: 1.0, length: 0.2, width: 0.075, count: 7, spread: 0.8, colors: [body, end] }),
      ...foldedWing(shape, { at: [0.1, 0.4], length: 0.29, colors: [body, end] }),
    ],
    legs: [-1, 1].map((side) => ({ at: [0, 0.2, 0.065 * side], shapes: [clay(melted(0.01, [
      roundStick([0, 0.02, 0], [0, -0.075, 0], 0.05, 0.018),
      roundStick([0, -0.06, 0], [0.005, -0.185, 0], 0.0115),
      ...[-0.55, 0, 0.55, Math.PI].map((turn) => roundStick([0.005, -0.19, 0], [0.005 + Math.cos(turn) * (turn > 3 ? 0.035 : 0.065), -0.193, Math.sin(turn) * 0.065], 0.0095, 0.006)),
    ]), { step: 0.0125, paint: (x, y, z, color) => (y > -0.07 ? color.copy(body) : color.set('#eb9a2c')), coat: (x, y) => (y > -0.07 ? COAT.fur : 0.45) })] })),
  };
}));
export const chicken = () => HENS[Math.floor(Math.random() * HENS.length)]();

// ---- snail -----------------------------------------------------------------

export const snail = figure(() => {
  const [skin, foot, cream, brown] = shades('#c9ae86', '#e8d9bb', '#f1cf94', '#a24f1d');
  const TURNS = 2.4, STEPS = 52;
  const middle = { x: -0.035, y: 0.185 };
  const coil = Array.from({ length: STEPS }, (_, i) => {
    const share = i / (STEPS - 1), angle = -0.9 + (1 - share) * TURNS * Math.PI * 2, away = 0.004 + 0.098 * share ** 1.25;
    return { at: [middle.x + Math.cos(angle) * away, middle.y + Math.sin(angle) * away, 0.035 * (1 - share)], radius: 0.016 + 0.044 * share ** 1.1 };
  });
  const shell = chain(coil.map(({ at }) => at), coil.map(({ radius }) => radius), 0.004);
  const paintShell = (x, y, z, color) => { // stripes that run along with the coil
    const nearest = coil.reduce((best, each) => (Math.hypot(x - each.at[0], y - each.at[1]) - each.radius < Math.hypot(x - best.at[0], y - best.at[1]) - best.radius ? each : best));
    const across = (z - nearest.at[2]) / nearest.radius;
    const rib = simplex2(coil.indexOf(nearest) * 0.9, 3);
    color.lerpColors(cream, brown, 0.25 + 0.55 * smoothstep(-0.2, 0.5, Math.cos(across * 7)) + rib * 0.2);
  };
  const shape = bumpy(0.0009, (x, y, z) => simplex2(x * 50, z * 50 + y * 50), melted(0.03, [
    chain([[-0.25, 0.014, 0], [-0.1, 0.036, 0], [0.08, 0.042, 0], [0.165, 0.07, 0], [0.2, 0.12, 0]], [0.012, 0.045, 0.05, 0.048, 0.045]),
    flattened(1, 3, 0.012, roundStick([-0.2, 0.012, 0], [0.17, 0.012, 0], 0.035, 0.065)),
    mirrored(roundStick([0.215, 0.145, 0.018], [0.245, 0.235, 0.042], 0.012, 0.0085)),
    mirrored(roundStick([0.235, 0.09, 0.016], [0.275, 0.075, 0.028], 0.009, 0.006)),
  ]));
  return {
    body: [
      clay(shape, { step: 0.0125, paint: (x, y, z, color) => color.lerpColors(foot, skin, smoothstep(0.01, 0.05, y)), coat: 0.3 }),
      clay(shell, { step: 0.0125, paint: paintShell, coat: 0.22 }),
      ...eyes([0.248, 0.247, 0.044], 0.016, [1, 0.1, 0.35], { iris: '#3a2a1c' }),
      line(shape, [[0.24, 0.1, -0.022], [0.25, 0.09, 0], [0.24, 0.1, 0.022]], 0.0035, '#7a5a3c'),
    ],
    legs: [],
  };
});

// ---- unicorn ---------------------------------------------------------------

const MANE = ['#ff6b7a', '#ffb457', '#ffe873', '#7be08a', '#6fbcff', '#b98bff'];

export const unicorn = figure(() => {
  const [white, blush, gold] = shades('#fdfaff', '#f6cfe2', '#ffcf5a');
  const paint = (x, y, z, color) => color.copy(white).lerp(blush, Math.max(smoothstep(0.84, 0.95, x), smoothstep(0.62, 0.5, y) * 0.35));
  const shape = melted(0.08, [
    chain([[-0.36, 0.8, 0], [0, 0.76, 0], [0.32, 0.82, 0]], [0.215, 0.205, 0.215], 0.1),
    chain([[0.36, 0.92, 0], [0.5, 1.12, 0], [0.62, 1.31, 0]], [0.165, 0.115, 0.095], 0.06),
    chain([[0.62, 1.34, 0], [0.76, 1.27, 0], [0.9, 1.185, 0]], [0.108, 0.085, 0.066], 0.04),
    mirrored(flattened(0, 2, 0.58, chain([[0.57, 1.42, 0.06], [0.58, 1.52, 0.085], [0.59, 1.58, 0.08]], [0.045, 0.036, 0.01]))),
  ]);
  const horn = new THREE.ConeGeometry(0.034, 0.34, 14, 40);
  const { position } = horn.attributes;
  for (let i = 0; i < position.count; i++) { // twisted
    const twist = 1 + 0.16 * Math.sin(Math.atan2(position.getZ(i), position.getX(i)) * 2 + position.getY(i) * 70);
    position.setX(i, position.getX(i) * twist);
    position.setZ(i, position.getZ(i) * twist);
  }
  horn.computeVertexNormals();
  horn.rotateZ(-0.5).translate(0.8, 1.56, 0);
  // locks of hair in every colour, over the neck and down from the tail
  const locks = MANE.flatMap((color, i) => {
    const x = 0.63 - i * 0.056, y = 1.43 - i * 0.082;
    const neck = mirrored(bendy([[x + 0.02, y + 0.01, 0], [x - 0.06, y + 0.005, 0.06], [x - 0.09, y - 0.12, 0.125], [x - 0.03, y - 0.24, 0.14], [x - 0.07, y - 0.36, 0.15]], [0.05, 0.052, 0.042, 0.032, 0.006]));
    const across = (i - 2.5) * 0.022;
    const tail = bendy([[-0.55, 0.9, across * 0.5], [-0.7, 0.95, across], [-0.82, 0.78, across * 1.6], [-0.8, 0.52, across * 2.2], [-0.9, 0.36 + i * 0.015, across * 2.6]], [0.03, 0.042, 0.045, 0.034, 0.008]);
    return [neck, tail].map((lock) => clay(lock, { step: 0.028, paint: color }));
  });
  return {
    body: [
      clay(shape, { step: 0.036, paint, coat: 0.9 }), painted(horn, gold.getStyle(), COAT.shiny), ...locks,
      ...eyes([0.72, 1.35, 0.077], 0.029, [0.6, 0, 1], { iris: '#9a62d8' }),
      line(shape, [[0.9, 1.15, 0.058], [0.945, 1.15, 0], [0.9, 1.15, -0.058]], 0.006, '#c47a9a'),
      ...[-1, 1].map((side) => patch(shape, [0.96, 1.2, side * 0.03], NOSTRIL, { size: 0.0095, paint: '#b06a88' })),
    ],
    legs: fourLegs({ front: 0.32, back: -0.36, y: 0.66, z: 0.12 }, (side, front) => [clay(
      chain([[0, 0, 0], [front ? 0.015 : -0.05, -0.29, 0], [0, -0.52, 0], [0.018, -0.61, 0]], [0.1, 0.056, 0.042, 0.056]),
      { step: 0.025, paint: (x, y, z, color) => color.copy(white).lerp(gold, smoothstep(-0.55, -0.565, y)), coat: (x, y) => (y < -0.56 ? 0.15 : 0.9) },
    )]),
  };
});

// ---- firefly ---------------------------------------------------------------

export const fireflyBody = figure(() => ({
  body: [
    clay(melted(0.02, [egg([0.03, 0.005, 0], [0.1, 0.045, 0.05]), egg([0.13, 0.01, 0], [0.04, 0.036, 0.04])]), { step: 0.012, paint: '#4a2f1c', coat: 0.15 }),
    clay(mirrored(chain([[0.15, 0.035, 0.015], [0.2, 0.085, 0.035], [0.235, 0.09, 0.05]], [0.007, 0.005, 0.008])), { step: 0.007, paint: '#4a2f1c', coat: 0.3 }),
    ...[-1, 1].flatMap((side) => eye([0.152, 0.02, side * 0.026], 0.017, [1, 0.1, side * 0.6], { iris: '#7ac24a' })),
  ],
}));
