// Wings for the animals that fly. `side`: 1 or -1 (the animals look towards +x,
// so their wings stick out to +z and -z).
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';
import { remember } from '../remember.js';
import { COAT, drape, turnedInsideOut, withBothSides } from '../shaping/clay.js';
import { createFeatherMaterial } from '../wings/feather-material.js';
import { DETAIL, FeatherCollector, WRIST, addArm, addHand } from '../wings/wing-shape.js';

const WING_LENGTH = 1.03; // how long the feathered wing is before it is made to fit
const WIDER = 1.35; // small birds have broad wings

const featherMaterial = remember(() => createFeatherMaterial().material);

const wingGeometry = remember((body, wing) => {
  const feathers = new FeatherCollector(DETAIL.simple);
  const [bodyColor, wingColor] = [new THREE.Color(body), new THREE.Color(wing)];
  const look = {
    long: [wingColor, wingColor.clone().multiplyScalar(0.55)],
    middle: [wingColor, wingColor.clone().lerp(new THREE.Color('#ffffff'), 0.25)],
    short: [bodyColor, bodyColor],
  };
  addArm(feathers, look);
  addHand(feathers, look, WRIST);
  return feathers.build();
});

export function birdWing(side, bodyColor, wingColor, length) {
  const wing = new THREE.Mesh(wingGeometry(bodyColor, wingColor), featherMaterial());
  const size = length / WING_LENGTH;
  wing.scale.set(side * size, size, size * WIDER);
  wing.rotation.y = -Math.PI / 2;
  wing.castShadow = true;
  return wing;
}

// ---- feathers that lie still ------------------------------------------------

// feathers made of clay colours, so they can be part of an animal's body
function stillFeathers(feathers) {
  const geometry = feathers.build();
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('flex');
  const { position } = geometry.attributes;
  geometry.setAttribute('coat', new THREE.BufferAttribute(new Float32Array(position.count).fill(COAT.fur), 1));
  return geometry;
}

const WHOLE_FEATHER = { rows: 6, across: [-1, 0, 1], density: 1 };

// a fan of feathers from the spot `at` backwards; `tilt`: how far it stands up
export function tailFan({ at, tilt, length, width, count, spread, colors }) {
  const feathers = new FeatherCollector(WHOLE_FEATHER);
  for (let i = 0; i < count; i++) {
    const share = i / (count - 1) - 0.5;
    feathers.add({ root: new THREE.Vector3(), turn: share * spread, length: length * (1 - Math.abs(share) * 0.35), width, height: -Math.abs(share) * 0.02, droop: 0.2, colors, flex: 0 });
  }
  const fan = stillFeathers(feathers);
  return [withBothSides(fan.rotateX(-tilt).rotateY(-Math.PI / 2).translate(...at))];
}

// a wing folded against each side of the `body` shape, with its shoulder at `at`
export function foldedWing(body, { at: [x, y], length, colors }) {
  return [1, -1].map((side) => {
    const feathers = new FeatherCollector(WHOLE_FEATHER);
    const ROWS = [{ count: 5, from: 0.1, long: 0.9 }, { count: 5, from: 0.05, long: 0.6 }, { count: 4, from: 0, long: 0.36 }];
    ROWS.forEach(({ count, from, long }, row) => {
      for (let i = 0; i < count; i++) {
        const share = i / (count - 1);
        feathers.add({
          root: new THREE.Vector3((share - 0.4) * length * 0.42, 0, from * length), turn: (0.5 - share) * 0.35,
          length: length * long * (1 - share * 0.25), width: length * 0.2, height: 0.006 + row * 0.007 + i * 0.001, droop: 0.1, colors, flex: 0,
        });
      }
    });
    // from "x aside, y up, z back" to "lying against the body"
    const flat = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, side), new THREE.Vector3(-1, 0, 0));
    const wing = stillFeathers(feathers).applyMatrix4(flat).rotateZ(0.1).translate(x, y, 0);
    return drape(body, flat.determinant() < 0 ? turnedInsideOut(wing) : wing, side);
  });
}

// ---- butterflies -----------------------------------------------------------

const PICTURE = 256; // pixels; the body is on the left, the head is up
const CARD = { x: 0.34, z: 0.25 }; // metres

function wingPath(ctx, shrink) {
  const spot = (x, y) => [((x - 0.45) * shrink + 0.45) * PICTURE, ((y - 0.5) * shrink + 0.5) * PICTURE];
  const curve = (...points) => ctx.bezierCurveTo(...points.flatMap(([x, y]) => spot(x, y)));
  ctx.beginPath();
  ctx.moveTo(...spot(0, 0.47)); // the big wing in front
  curve([0.1, 0.2], [0.5, 0], [0.9, 0.04]);
  curve([1.02, 0.1], [0.9, 0.42], [0.72, 0.52]);
  curve([0.5, 0.58], [0.2, 0.54], [0, 0.47]);
  ctx.moveTo(...spot(0, 0.48)); // the round one behind it
  curve([0.3, 0.5], [0.75, 0.5], [0.76, 0.68]);
  curve([0.78, 0.86], [0.6, 0.98], [0.44, 0.96]);
  curve([0.24, 0.94], [0.08, 0.7], [0, 0.48]);
}

function drawOn(background, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PICTURE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, PICTURE, PICTURE);
  draw(ctx);
  return new THREE.CanvasTexture(canvas);
}

function drawPattern(ctx, color) {
  const pale = new THREE.Color(color).lerp(new THREE.Color('#fff6c8'), 0.6).getStyle();
  const glow = ctx.createRadialGradient(0, PICTURE / 2, 10, 0, PICTURE / 2, PICTURE * 0.8);
  glow.addColorStop(0, pale);
  glow.addColorStop(0.55, color);
  ctx.fillStyle = glow;
  wingPath(ctx, 0.84); // what is left around it is the dark border
  ctx.fill();
  ctx.strokeStyle = 'rgba(25, 15, 20, 0.75)'; // veins
  ctx.lineWidth = 2.5;
  for (const [x, y] of [[0.75, 0.1], [0.85, 0.25], [0.75, 0.42], [0.68, 0.64], [0.6, 0.82], [0.4, 0.9]]) {
    ctx.beginPath();
    ctx.moveTo(0, PICTURE * 0.48);
    ctx.quadraticCurveTo(x * PICTURE * 0.5, PICTURE * (0.48 + (y - 0.48) * 0.3), x * PICTURE, y * PICTURE);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; // little dots along the border
  const rng = mulberry32(5);
  for (const [x, y] of [[0.86, 0.09], [0.9, 0.16], [0.89, 0.24], [0.85, 0.33], [0.79, 0.42], [0.72, 0.68], [0.71, 0.78], [0.64, 0.87], [0.54, 0.92]]) {
    ctx.beginPath();
    ctx.arc(x * PICTURE, y * PICTURE, 3 + rng() * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

const butterflyShape = remember(() => drawOn('#000', (ctx) => {
  ctx.fillStyle = '#fff';
  wingPath(ctx, 1);
  ctx.fill();
}));

const butterflyMaterial = remember((color) => {
  const map = drawOn('#1d1218', (ctx) => drawPattern(ctx, color));
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, alphaMap: butterflyShape(), alphaTest: 0.4, roughness: 0.6, side: THREE.DoubleSide });
});

const butterflyCard = remember((side) => new THREE.PlaneGeometry(CARD.z, CARD.x)
  .translate(CARD.z / 2, 0, 0)
  .applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, side), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, side, 0))));

export function butterflyWing(side, color) {
  const wing = new THREE.Mesh(butterflyCard(side), butterflyMaterial(color));
  wing.castShadow = true;
  return wing;
}
