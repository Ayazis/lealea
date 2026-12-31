// A signpost on the beach: an arm for every other land, pointing where it lies.
import * as THREE from 'three';
import { signBoard } from './city/buildings.js';
import { createPainter } from './city/painter.js';
import { heightAt, ISLANDS } from './world.js';

const ARM = 2.1; // metres
const HIGHEST = 2.75, STEP = 0.36;
const ICONS = { 'Koraaleiland': '🐠', 'Bosland': '🌳', 'Het Vasteland': '🏙️', 'Bergeiland': '🏔️' };
const COLORS = ['#2a8f9e', '#4f8a35', '#c4563a', '#6a63a8'];

// where the other lands lie, seen from `from`: { name, icon, heading }; heading 0 = east, a quarter turn = south
export function otherLands(from) {
  return ISLANDS.slice(1).map(({ name, x, z }) => ({ name, icon: ICONS[name], heading: Math.atan2(z - from.z, x - from.x) }));
}

export function createSignpost(scene, spot) {
  const group = new THREE.Group();
  group.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
  const paint = createPainter();
  paint.box(0.15, HIGHEST + 0.6, 0.15, '#8a6a48', 0, -0.3, 0);
  paint.add(new THREE.ConeGeometry(0.16, 0.2, 4).rotateY(Math.PI / 4).translate(0, HIGHEST + 0.4, 0), '#6b4e30');
  otherLands(spot).forEach(({ name, icon, heading }, i) => {
    const arm = new THREE.Group();
    arm.position.y = HIGHEST - i * STEP;
    arm.rotation.y = -heading; // its +x side points at the land
    for (const side of [1, -1]) {
      const board = signBoard(side > 0 ? `${icon} ${name} ➜` : `⬅ ${name} ${icon}`, ARM, COLORS[i % COLORS.length]);
      board.position.set(ARM / 2 + 0.05, 0, side * 0.09);
      if (side < 0) board.rotation.y = Math.PI;
      arm.add(board);
    }
    const plank = createPainter();
    plank.box(ARM, ARM / 8, 0.14, '#7b5836', ARM / 2 + 0.05, -ARM / 16, 0);
    arm.add(plank.mesh());
    group.add(arm);
  });
  group.add(paint.mesh());
  scene.add(group);
}
