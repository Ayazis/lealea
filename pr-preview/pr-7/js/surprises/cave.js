// A secret cave behind a waterfall, full of glittering crystals.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { glue } from '../glue.js';
import { matte } from '../materials.js';
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';
import { heightAt, ISLAND, pointAt } from '../world.js';

const RADIUS = 3.4;
const DOORWAY = Math.PI / 3; // how wide the opening is
const HEIGHTS = [4, 11]; // where the cave may stand
const MAX_BUMPS = 0.3; // metres of difference in the ground under the cave
const TREE_FREE = 9;
const CRYSTAL_COLORS = ['#5fe8ff', '#ff6fd8', '#b78cff', '#7dff9c', '#ffe46f'];
const FOUND_REACH = 2.4;

function levelEnough(x, z) {
  const heights = [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS]].map(([dx, dz]) => heightAt(x + dx, z + dz));
  return Math.max(...heights) - Math.min(...heights) < MAX_BUMPS;
}

function findSite(trees, rng) {
  for (let tries = 0; tries < 3000; tries++) {
    const { x, z } = pointAt(rng() * Math.PI * 2, Math.sqrt(rng()) * ISLAND.radius * 0.8);
    const y = heightAt(x, z);
    if (y < HEIGHTS[0] || y > HEIGHTS[1] || !levelEnough(x, z)) continue;
    if (trees.some((tree) => Math.hypot(tree.x - x, tree.z - z) < TREE_FREE)) continue;
    return { x, z, y };
  }
  return null;
}

function createRocks() {
  const rock = matte('#6f6a63', { flatShading: true });
  const group = new THREE.Group();
  const shell = new THREE.SphereGeometry(RADIUS, 20, 10, Math.PI + DOORWAY / 2, Math.PI * 2 - DOORWAY, 0, Math.PI / 2).scale(1.1, 0.95, 1);
  const dome = new THREE.Mesh(shell, rock);
  dome.position.y = -0.3;
  dome.castShadow = true;
  // inside it is always dim, so the crystals shine
  const inside = new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ color: '#25222b', side: THREE.BackSide }));
  inside.position.y = -0.3;
  inside.scale.setScalar(0.985);
  group.add(dome, inside);
  for (let i = 0; i < 14; i++) {
    const angle = Math.PI + DOORWAY / 2 + (i / 14) * (Math.PI * 2 - DOORWAY);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.5, 0.9), 0), rock);
    boulder.position.set(Math.cos(angle) * RADIUS * 1.12, rand(0, 0.5), Math.sin(angle) * RADIUS);
    boulder.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
    boulder.castShadow = true;
    group.add(boulder);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(RADIUS * 0.95, 20).rotateX(-Math.PI / 2), matte('#4a4640'));
  floor.position.y = 0.04;
  group.add(floor);
  return group;
}

function createCrystals() {
  const group = new THREE.Group();
  const shape = new THREE.OctahedronGeometry(0.2, 0).scale(0.6, 2.4, 0.6);
  for (let i = 0; i < 16; i++) {
    const color = CRYSTAL_COLORS[i % CRYSTAL_COLORS.length];
    const crystal = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.3, roughness: 0.2, metalness: 0.2 }));
    const angle = Math.PI + (rand(-1, 1) * (Math.PI - DOORWAY / 2 - 0.3)); // the back half of the cave
    const reach = rand(1.2, 2.6);
    crystal.position.set(Math.cos(angle) * reach, rand(0.25, 0.9), Math.sin(angle) * reach);
    crystal.rotation.set(rand(-0.4, 0.4), rand(0, 3), rand(-0.4, 0.4));
    crystal.scale.setScalar(rand(0.8, 1.7));
    group.add(crystal);
  }
  return group;
}

function waterfallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(210,240,255,0.55)';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 24; i++) ctx.fillRect(rand(0, 62), rand(0, 128), rand(1, 3), rand(14, 46));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

export function createCave({ scene, player, solids, trees, hud, sound, needs, rng }) {
  const site = findSite(trees, rng);
  if (!site) return { update() {}, save: () => null, load() {} };

  const cave = new THREE.Group();
  cave.position.set(site.x, site.y, site.z);
  // the opening faces the sea, so you can see the waterfall from the beach
  cave.rotation.y = -Math.atan2(site.z, site.x);
  cave.add(glue(createRocks()), createCrystals());

  const texture = waterfallTexture();
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(RADIUS * 1.15, 3.4),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
  );
  curtain.rotation.y = Math.PI / 2;
  curtain.position.set(RADIUS * 1.1, 1.7, 0);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#58c4e8', transparent: true, opacity: 0.8, roughness: 0.1 }));
  pool.position.set(RADIUS * 1.1 + 1.6, 0.06, 0);
  cave.add(curtain, pool);
  scene.add(cave);

  // rocks you cannot walk through, except at the doorway
  const openingAngle = -cave.rotation.y; // world direction the doorway points at
  for (let i = 0; i < 16; i++) {
    const angle = openingAngle + DOORWAY / 2 + 0.25 + (i / 15) * (Math.PI * 2 - DOORWAY - 0.5);
    solids.push({ x: site.x + Math.cos(angle) * RADIUS * 1.05, z: site.z + Math.sin(angle) * RADIUS * 1.05, radius: 0.6 });
  }

  const mist = createParticles(scene, (puff, dt) => {
    puff.object.position.y += puff.up * dt;
    puff.object.material.opacity = Math.min(0.5, puff.life);
  });
  let found = false;
  let time = 0;

  function foundIt() {
    found = true;
    needs.delight(40);
    sound.play('magic');
    hud.celebrate('✨ Wauw! Je hebt de geheime kristalgrot gevonden! 💎');
  }

  return {
    get site() { return site; },
    get found() { return found; },
    save: () => ({ found }),
    load(data) { found = Boolean(data?.found); },
    update(dt) {
      texture.offset.y -= dt * 1.6;
      time += dt;
      mist.update(dt);
      if (Math.hypot(player.pos.x - site.x, player.pos.z - site.z) > 25) return;
      if (Math.random() < dt * 4) {
        const puff = textSprite('☁️', 0.7, false);
        const side = new THREE.Vector3(RADIUS * 1.15 + rand(-0.3, 0.9), 0.4, rand(-1.4, 1.4)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, cave.rotation.y);
        puff.position.set(site.x + side.x, site.y + 0.4, site.z + side.z);
        mist.add(puff, rand(0.8, 1.4), { up: rand(0.2, 0.5) });
      }
      if (!found && Math.hypot(player.pos.x - site.x, player.pos.z - site.z) < FOUND_REACH) foundIt();
    },
  };
}
