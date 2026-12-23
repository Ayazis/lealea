// Fun things all over the bottom of the sea, also far from any island. The sea
// is cut into squares; each square always holds the same surprise.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { mulberry32 } from '../noise.js';
import { heightAt } from '../world.js';
import { KINDS } from './wonder-kinds.js';

const CELL = 34; // metres
const AROUND = 2; // squares around you that are filled
const DEEP_ENOUGH = -5;
const FIND_DISTANCE = 6;
const FUN = 12;

const cellSeed = (cx, cz) => (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663)) >>> 0;

export function createWonders({ scene, player, hud, sound, needs }) {
  const cells = new Map(); // "cx,cz" -> wonder, or null when it is too shallow there
  const found = new Set(); // each kind tells its story once
  let time = 0;

  function createWonder(cx, cz) {
    const random = mulberry32(cellSeed(cx, cz));
    const x = (cx + 0.2 + random() * 0.6) * CELL, z = (cz + 0.2 + random() * 0.6) * CELL;
    const floor = heightAt(x, z);
    if (floor > DEEP_ENOUGH) return null;
    const kind = KINDS[Math.floor(random() * KINDS.length)];
    const { object, animate } = kind.create((emoji, size) => textSprite(emoji, size, false));
    object.position.set(x, floor, z);
    scene.add(object);
    return { kind, object, animate, phase: random() * 10 };
  }

  function discover({ kind, object }) {
    if (found.has(kind.name)) return;
    const middle = object.position.clone().add(new THREE.Vector3(0, kind.middle, 0));
    if (middle.distanceTo(player.pos) > FIND_DISTANCE) return;
    found.add(kind.name);
    needs.delight(FUN);
    sound.play('magic');
    hud.tell(kind.say, 5);
  }

  function remove({ object }) {
    scene.remove(object);
    object.traverse((child) => {
      child.material?.map?.dispose();
      child.material?.dispose();
      if (child.isMesh) child.geometry.dispose();
    });
  }

  // squares you swam far away from are forgotten; they come back the same
  function forgetFar(cx, cz) {
    for (const [key, wonder] of cells) {
      const [x, z] = key.split(',').map(Number);
      if (Math.abs(x - cx) <= AROUND && Math.abs(z - cz) <= AROUND) continue;
      if (wonder) remove(wonder);
      cells.delete(key);
    }
  }

  return {
    update(dt) {
      time += dt;
      for (const wonder of cells.values()) if (wonder) wonder.object.visible = player.swimming;
      if (!player.swimming) return;
      const cx = Math.floor(player.pos.x / CELL), cz = Math.floor(player.pos.z / CELL);
      forgetFar(cx, cz);
      for (let i = -AROUND; i <= AROUND; i++) {
        for (let j = -AROUND; j <= AROUND; j++) {
          const key = `${cx + i},${cz + j}`;
          if (!cells.has(key)) cells.set(key, createWonder(cx + i, cz + j));
          const wonder = cells.get(key);
          if (!wonder) continue;
          wonder.object.visible = true;
          wonder.animate?.(time + wonder.phase);
          discover(wonder);
        }
      }
    },
  };
}
