// The farmland of the mainland: a patchwork of fields that goes on until the
// horizon. Only colours: the grass that grows there takes them too.
import * as THREE from 'three';
import { mulberry32, smoothstep } from './noise.js';
import { CITY, LIVELY, MAINLAND } from './world.js';

const WIDTH = 105, DEPTH = 70; // metres of one field
const HEDGE = 3.5; // metres of dark green between two fields
const FROM_CITY = [620, 760]; // metres to the west and the east from which the fields start
const FROM_COAST = 190; // metres inland: first comes the beach and some wild land
const FIELDS = ['#c8b04e', '#8fb84e', '#5f933c', '#a9bd58', '#8a6b45', '#d3bd62'].map((color) => new THREE.Color(color));
const HEDGE_COLOR = new THREE.Color('#3d6a2c');

// how much of a field this spot is: 0 = wild land, 1 = farmland
export function fieldShare(x, z) {
  const inland = MAINLAND.z + MAINLAND.radius - z;
  if (inland < FROM_COAST) return 0;
  const north = smoothstep(LIVELY.z1 + 160, LIVELY.z1 + 60, z);
  const aside = smoothstep(...FROM_CITY, Math.abs(x - CITY.x)) * smoothstep(FROM_COAST, FROM_COAST + 60, inland);
  return Math.max(north, aside);
}

const fieldNumber = (column, row) => Math.floor(mulberry32(Math.imul(column, 73856093) ^ Math.imul(row, 19349663))() * FIELDS.length);

// mixes the colour of the field here into `out`
export function tintField(x, z, out) {
  const share = fieldShare(x, z);
  if (share === 0) return out;
  const across = x / WIDTH, along = z / DEPTH + Math.floor(across) * 0.37; // no straight rows of fields
  const toEdge = Math.min((across % 1 + 1) % 1 * WIDTH, (along % 1 + 1) % 1 * DEPTH);
  const color = toEdge < HEDGE ? HEDGE_COLOR : FIELDS[fieldNumber(Math.floor(across), Math.floor(along))];
  return out.lerp(color, share * 0.85);
}
