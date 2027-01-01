// What the diving place looks like: a jetty with a diving board, big rocks to
// jump from, and the raft of the jury. Everything is described as seen from the
// shore: x goes out to sea, z to the side, y = 0 is the water.
import * as THREE from 'three';
import { crab } from '../animals/models.js';
import { shades } from '../animals/paint.js';
import { textSprite } from '../animals/text-sprite.js';
import { createPainter } from '../city/painter.js';
import { matte } from '../materials.js';
import { simplex2, smoothstep } from '../noise.js';
import { COAT, clay, clayMesh } from '../shaping/clay.js';
import { bumpy, melted, roundStick, sawnOff } from '../shaping/distance.js';

const WOOD = '#a87f54', DARK_WOOD = '#7b5836', BOARD = '#2fb6d8';
const POST_FOOT = -7; // metres: well into the sea floor
const DECK_TOP = 0.9;
const STEPS = 6;
export const BOARD_TOP = 3.95;
const BOARD_FROM = 6.6, BOARD_TO = 10.4;

// solids of the jetty (see solids.js), still seen from the shore
export function jettyParts() {
  const steps = Array.from({ length: STEPS }, (_, i) => ({ x: 2.2 + i * 0.5, z: 0, w: 0.52, d: 1.3, top: DECK_TOP + ((i + 1) * (BOARD_TOP - 0.1 - DECK_TOP)) / STEPS }));
  return {
    deck: { x: 2.5, z: 0, w: 11, d: 2.8, top: DECK_TOP, bottom: -0.1 },
    steps,
    tower: { x: 5.9, z: 0, w: 2, d: 1.6, top: BOARD_TOP - 0.1 },
    board: { x: (BOARD_FROM + BOARD_TO) / 2, z: 0, w: BOARD_TO - BOARD_FROM, d: 0.95, top: BOARD_TOP, bottom: BOARD_TOP - 0.15 },
    // just under water, so you can swim onto it and walk up
    swimSteps: [-1, 1].map((side) => ({ x: 6.6, z: side * 1.95, w: 1.6, d: 1.1, top: -0.15 })),
  };
}

const box = (paint, { x, z, w, d, top }, thick, color) => paint.box(w, thick, d, color, x, top - thick, z);

export function createJetty() {
  const group = new THREE.Group();
  const paint = createPainter();
  const { deck, steps, tower, board, swimSteps } = jettyParts();
  const from = deck.x - deck.w / 2;
  for (let x = from + 0.15; x < from + deck.w; x += 0.3) paint.box(0.27, 0.09, deck.d, Math.round(x / 0.3) % 3 ? WOOD : '#b98f62', x, deck.top - 0.09, 0);
  for (const side of [-1, 1]) {
    paint.box(deck.w, 0.16, 0.12, DARK_WOOD, deck.x, deck.top - 0.26, side * 1.15);
    for (let x = from + 0.6; x < from + deck.w; x += 2.4) paint.add(new THREE.CylinderGeometry(0.11, 0.13, deck.top - POST_FOOT, 8).translate(x, (deck.top + POST_FOOT) / 2, side * 1.3), DARK_WOOD);
    paint.box(steps.length * 0.5 + 0.2, 0.12, 0.08, DARK_WOOD, steps[2].x + 0.25, 4.2 - 0.1, side * 0.72); // a handrail
    for (const x of [steps[0].x - 0.2, tower.x - 1, tower.x + 0.95]) paint.box(0.1, x < 3 ? 3.3 : 4.1, 0.1, DARK_WOOD, x, DECK_TOP, side * 0.75);
    paint.box(2, 0.1, 0.08, DARK_WOOD, tower.x, 4.9, side * 0.75);
  }
  for (const step of steps) box(paint, step, 0.1, WOOD);
  box(paint, tower, 0.14, WOOD);
  for (const step of swimSteps) box(paint, step, 0.12, DARK_WOOD);
  group.add(paint.mesh());

  // the board bends when you jump: it turns around its fixed end
  const spring = new THREE.Group();
  spring.position.set(BOARD_FROM, BOARD_TOP - 0.05, 0);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(board.w, 0.09, board.d).translate(board.w / 2, 0, 0), matte(BOARD, { roughness: 0.5 }));
  const grip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, board.d * 0.8).translate(board.w - 0.7, 0.055, 0), matte('#ffd21e'));
  plank.castShadow = true;
  spring.add(plank, grip);
  const sign = textSprite('🤿 Duikplank', 0.55);
  sign.position.set(from + 0.4, 3.2, 0);
  group.add(spring, sign);
  return { group, bend(angle) { spring.rotation.z = angle; } };
}

// every rock is a step up to the next one; radius and top are what you stand on
export const ROCKS = [
  { x: -2.7, z: 0.2, radius: 1.3, top: 1.2 }, { x: -0.6, z: 1.3, radius: 1.35, top: 2.3 }, { x: 1.2, z: -0.3, radius: 1.45, top: 3.5 },
  { x: 3.0, z: 1.2, radius: 1.45, top: 4.7 }, { x: 4.7, z: -0.4, radius: 1.6, top: 5.9 },
  { x: 2.9, z: -2.3, radius: 1.1, top: 1.4 }, { x: -1.4, z: -1.9, radius: 0.9, top: 0.9 },
];

export function createRocks() {
  const [dark, light, moss, wet] = shades('#6d6660', '#b0a698', '#7f9a4c', '#4a4744');
  const lumps = (x, y, z) => simplex2(x * 0.9 + y * 0.4, z * 0.9 - y * 0.5) * 0.6 + simplex2(x * 2.3 - z, y * 2.1 + z) * 0.4;
  const columns = ROCKS.map(({ x, z, radius, top }) => sawnOff(top, roundStick([x, POST_FOOT, z], [x, top - radius * 0.2, z], radius * 1.35, radius * 1.12)));
  const paint = (x, y, z, color, normal) => {
    color.lerpColors(dark, light, 0.5 + 0.5 * simplex2(x * 0.8 + y * 0.3, y * 1.9 + z * 0.8));
    color.lerp(moss, smoothstep(0.75, 0.98, normal.y) * smoothstep(-0.2, 0.5, simplex2(x * 1.3, z * 1.3)) * smoothstep(0.8, 2, y) * 0.8);
    color.lerp(wet, smoothstep(0.7, 0.1, y) * 0.7);
  };
  const rocks = clayMesh(clay(bumpy(0.12, lumps, melted(0.3, columns)), { step: 0.2, paint, coat: COAT.stone }));
  rocks.receiveShadow = true;
  return rocks;
}

// Surprise: three crabs on a raft give you points for every jump.
export function createJury() {
  const raft = new THREE.Group();
  const paint = createPainter();
  for (let i = 0; i < 6; i++) paint.add(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 8).rotateX(Math.PI / 2).translate(-0.8 + i * 0.32, 0.05, 0), i % 2 ? WOOD : DARK_WOOD);
  paint.box(0.25, 0.5, 3.4, '#d8453a', -0.75, 0.2, 0);
  raft.add(paint.mesh());
  const seats = [-1.1, 0, 1.1].map((z) => {
    const { body } = crab();
    body.scale.setScalar(1.3);
    body.position.set(0, 0.2, z);
    body.rotation.y = Math.PI; // they look at the diving board
    raft.add(body);
    return { body, z, score: null };
  });
  return {
    raft,
    // hold up a number each; no numbers = put the signs away
    show(scores = []) {
      seats.forEach((seat, i) => {
        if (seat.score) raft.remove(seat.score);
        seat.score = scores[i] === undefined ? null : textSprite(String(scores[i]), 0.6);
        if (!seat.score) return;
        seat.score.position.set(0, 1.25, seat.z);
        raft.add(seat.score);
      });
    },
    // they jump for joy as long as they show their numbers
    update(time) {
      raft.position.y = Math.sin(time * 1.3) * 0.05;
      raft.rotation.z = Math.sin(time * 0.9) * 0.03;
      seats.forEach(({ body, score }, i) => { body.position.y = 0.2 + (score ? Math.abs(Math.sin(time * 7 + i)) * 0.25 : 0); });
    },
  };
}
