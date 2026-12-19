// A rainbow that always arches over the island you are on.
// When you swim to another island it fades away and appears over that one.
import * as THREE from 'three';
import { islandAt } from './world.js';

const COLORS = ['#e8312f', '#f58a1f', '#f7d51d', '#3fb54a', '#2f9fe0', '#4a50c9', '#8a47b8'];
const ARCH_SHARE = 1.7; // arch radius as a share of the island radius: wide enough to stand over the whole island
const BAND_WIDTH = 0.04; // as a share of the arch radius
const OPACITY = 0.55;
const FADE_SECONDS = 1.5;
const TURN_SPEED = 1.2; // how fast the arch turns its face towards you

function createArch() {
  const arch = new THREE.Group();
  COLORS.forEach((color, i) => {
    const inner = 1 + i * BAND_WIDTH;
    const material = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false,
    });
    const band = new THREE.Mesh(new THREE.RingGeometry(inner, inner + BAND_WIDTH, 96, 1, 0, Math.PI), material);
    band.renderOrder = 1;
    arch.add(band);
  });
  return arch;
}

const setOpacity = (arch, value) => arch.children.forEach((band) => { band.material.opacity = value; });

// shortest way round from angle `from` to angle `to`
const turnBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createIslandRainbow(scene) {
  const arch = createArch();
  scene.add(arch);
  let island = null; // the island the rainbow stands over right now
  let fade = 0; // 0 = gone, 1 = fully there

  return {
    update(dt, playerPos) {
      const wanted = islandAt(playerPos.x, playerPos.z);
      if (island !== wanted) { // swim away first, then move over to the new island
        fade = Math.max(0, fade - dt / FADE_SECONDS);
        if (fade === 0) { island = wanted; arch.position.set(island.x, 0, island.z); arch.scale.setScalar(island.radius * ARCH_SHARE); }
      } else {
        fade = Math.min(1, fade + dt / FADE_SECONDS);
      }
      setOpacity(arch, OPACITY * fade);
      // show the face of the arch to the player, or it would be edge-on and invisible
      const facing = Math.atan2(playerPos.x - arch.position.x, playerPos.z - arch.position.z);
      arch.rotation.y += turnBetween(arch.rotation.y, facing) * Math.min(1, dt * TURN_SPEED);
    },
  };
}
