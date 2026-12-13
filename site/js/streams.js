// Little streams that run from the hills down to the sea. You can drink from them.
import * as THREE from 'three';
import { mulberry32, clamp } from './noise.js';
import { heightAt, ISLAND } from './world.js';

const STREAMS = 5;
const SOURCE_HEIGHT = [8, 18]; // where a stream starts, metres above the sea
const STEP = 2; // metres between two points of a stream
const MAX_POINTS = 160;
const WIDTH = 1.3;
const LIFT = 0.07; // the water lies this far above the ground
const REACH = 1.6; // how close you must be to drink
const MIN_LENGTH = 12; // points; shorter streams are just puddles
const THIRST_FILLS = 45;

// follow the slope downhill, a little lazily, so the stream bends
function flowDownhill(x, z, rng) {
  const points = [];
  let heading = null;
  for (let i = 0; i < MAX_POINTS; i++) {
    const y = heightAt(x, z);
    points.push({ x, y, z });
    if (y < 0.3) break;
    const downX = heightAt(x - 0.5, z) - heightAt(x + 0.5, z);
    const downZ = heightAt(x, z - 0.5) - heightAt(x, z + 0.5);
    const wanted = Math.atan2(downZ, downX) + (rng() - 0.5) * 0.5;
    heading = heading === null ? wanted : heading + Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading)) * 0.45;
    x += Math.cos(heading) * STEP;
    z += Math.sin(heading) * STEP;
  }
  return points;
}

function findSource(rng) {
  for (let tries = 0; tries < 400; tries++) {
    const angle = rng() * Math.PI * 2, distance = Math.sqrt(rng()) * ISLAND.radius * 0.8;
    const x = ISLAND.x + Math.cos(angle) * distance, z = ISLAND.z + Math.sin(angle) * distance;
    const y = heightAt(x, z);
    if (y >= SOURCE_HEIGHT[0] && y <= SOURCE_HEIGHT[1]) return { x, z };
  }
  return null;
}

function ribbon(points) {
  const positions = [], uvs = [], indices = [];
  points.forEach((point, i) => {
    const next = points[Math.min(i + 1, points.length - 1)], before = points[Math.max(i - 1, 0)];
    const along = Math.atan2(next.z - before.z, next.x - before.x);
    const side = { x: -Math.sin(along) * WIDTH / 2, z: Math.cos(along) * WIDTH / 2 };
    const wider = i < 2 ? 0.4 : 1; // starts as a thin trickle
    for (const sign of [-1, 1]) {
      const x = point.x + side.x * sign * wider, z = point.z + side.z * sign * wider;
      positions.push(x, Math.max(heightAt(x, z), point.y - 0.15) + LIFT, z);
      uvs.push(sign < 0 ? 0 : 1, i * 0.5);
    }
    if (i > 0) indices.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// stripes that slide along the stream
function flowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4fb8dc';
  ctx.fillRect(0, 0, 32, 64);
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 2;
  for (const [x, y] of [[8, 10], [22, 30], [12, 48], [26, 58]]) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 3, y + 6, x, y + 12); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function createStreams(scene, player, hud, sound, needs) {
  const rng = mulberry32(555);
  const texture = flowTexture();
  const material = new THREE.MeshStandardMaterial({
    map: texture, transparent: true, opacity: 0.88, roughness: 0.15, metalness: 0.1,
    polygonOffset: true, polygonOffsetFactor: -2,
  });
  const streams = [];
  for (let i = 0; i < STREAMS; i++) {
    const source = findSource(rng);
    const points = source && flowDownhill(source.x, source.z, rng);
    if (!points || points.length < MIN_LENGTH) continue;
    const mesh = new THREE.Mesh(ribbon(points), material);
    mesh.receiveShadow = true;
    scene.add(mesh);
    streams.push(points);
  }

  // how far you are from the nearest bit of water
  function distanceToWater() {
    let best = Infinity;
    for (const points of streams) {
      for (const point of points) {
        const d = Math.hypot(point.x - player.pos.x, point.z - player.pos.z);
        if (d < best && Math.abs(point.y - player.pos.y) < 1.5) best = d;
      }
    }
    return best;
  }

  let nearWater = false;
  return {
    update(dt) {
      texture.offset.y -= dt * 0.6;
      nearWater = !player.swimming && distanceToWater() < REACH;
    },
    // the action button
    source: {
      prompt: () => (nearWater ? 'drinken uit het beekje 💧' : null),
      act() {
        if (needs.level('thirst') > 96) { hud.tell('Je dorst is helemaal weg!'); return; }
        needs.add('thirst', THIRST_FILLS);
        needs.delight(2);
        sound.play('drink');
        hud.tell('💧 Slurp! Wat een lekker koel water!');
      },
    },
  };
}
