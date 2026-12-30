// Everything small that covers the ground around you: grass, flowers, ferns
// and pebbles. The land is split into squares; the squares near you get filled
// while you walk, and squares you left behind are used again.
import * as THREE from 'three';
import { mulberry32 } from '../noise.js';
import { heightAt } from '../world.js';

const SQUARE = 9; // metres
const FILLS_PER_FRAME = 1; // filling a square takes a moment: spread it out
const CHECK_SECONDS = 1; // how often to look if something new stands on the grass

const squareKey = (cx, cz) => `${cx},${cz}`;
// the same square always gets the same plants
const squareSeed = (cx, cz) => (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0;

// `layers`: { geometry, material, perSquare, reach, grow(spot, rng, matrixHelper, color) => is there a plant? }
// `keepClear()`: spots { x, z, clear } where nothing may grow, within `clear` metres
export function createCarpet(scene, layers, keepClear) {
  const reach = Math.max(...layers.map((layer) => layer.reach));
  const squares = new Map(); // key -> { cx, cz, meshes, stale }
  const spare = [];
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  let clearSpots = keepClear();
  let nextCheck = CHECK_SECONDS;
  let share = 1; // of all plants

  const middleOf = ({ cx, cz }) => ({ x: (cx + 0.5) * SQUARE, z: (cz + 0.5) * SQUARE });
  const distanceTo = (square, pos) => { const { x, z } = middleOf(square); return Math.hypot(x - pos.x, z - pos.z); };

  function createMeshes() {
    return layers.map(({ geometry, material, perSquare, castShadow = false }) => {
      const mesh = new THREE.InstancedMesh(geometry, material, perSquare);
      mesh.setColorAt(0, color); // makes room for the colours
      mesh.receiveShadow = true;
      mesh.castShadow = castShadow;
      mesh.boundingSphere = new THREE.Sphere();
      scene.add(mesh);
      return mesh;
    });
  }

  function fill(square) {
    const { cx, cz, meshes } = square;
    const middle = middleOf(square);
    const nearby = clearSpots.filter((spot) => Math.hypot(spot.x - middle.x, spot.z - middle.z) < SQUARE + spot.clear);
    const rng = mulberry32(squareSeed(cx, cz));
    layers.forEach((layer, i) => {
      const mesh = meshes[i];
      let count = 0, low = Infinity, high = -Infinity;
      for (let k = 0; k < layer.perSquare * share; k++) {
        const x = (cx + rng()) * SQUARE, z = (cz + rng()) * SQUARE;
        if (nearby.some((spot) => Math.hypot(spot.x - x, spot.z - z) < spot.clear)) continue;
        const y = heightAt(x, z);
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.setScalar(1);
        if (!layer.grow({ x, y, z }, rng, dummy, color)) continue;
        dummy.updateMatrix();
        mesh.setMatrixAt(count, dummy.matrix);
        mesh.setColorAt(count++, color);
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      if (count) mesh.boundingSphere.set(new THREE.Vector3(middle.x, (low + high) / 2, middle.z), SQUARE * 0.75 + (high - low) / 2 + 1);
    });
    square.stale = false;
  }

  // squares that came into reach, without plants yet
  function openSquares(pos) {
    const range = Math.ceil(reach / SQUARE);
    const cx = Math.floor(pos.x / SQUARE), cz = Math.floor(pos.z / SQUARE);
    for (let i = -range; i <= range; i++) for (let j = -range; j <= range; j++) {
      const square = { cx: cx + i, cz: cz + j };
      const key = squareKey(square.cx, square.cz);
      if (squares.has(key) || distanceTo(square, pos) > reach) continue;
      const meshes = spare.pop() ?? createMeshes();
      for (const mesh of meshes) mesh.visible = false;
      squares.set(key, { ...square, meshes, stale: true });
    }
  }

  function closeSquares(pos) {
    for (const [key, square] of squares) {
      if (distanceTo(square, pos) < reach + SQUARE) continue;
      for (const mesh of square.meshes) mesh.visible = false;
      spare.push(square.meshes);
      squares.delete(key);
    }
  }

  function lookForNewThings() {
    const now = keepClear();
    if (now.length !== clearSpots.length) for (const square of squares.values()) square.stale = true;
    clearSpots = now;
  }

  return {
    update(dt, pos) {
      nextCheck -= dt;
      if (nextCheck <= 0) { lookForNewThings(); nextCheck = CHECK_SECONDS; }
      closeSquares(pos);
      openSquares(pos);
      const waiting = [...squares.values()].filter((square) => square.stale).sort((a, b) => distanceTo(a, pos) - distanceTo(b, pos));
      waiting.slice(0, FILLS_PER_FRAME).forEach(fill);
    },
    // fewer plants, for slow computers
    thinOut(newShare) {
      share = newShare;
      for (const square of squares.values()) square.stale = true;
    },
    // the ground changed: let everything there grow again on the new ground
    refresh(x, z) {
      for (const square of squares.values()) if (distanceTo(square, { x, z }) < SQUARE * 1.5) square.stale = true;
    },
  };
}
