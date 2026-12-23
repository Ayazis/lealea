// Little streams that run from the hills down to the sea. You can drink from them.
import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { heightAt, ISLAND } from './world.js';

const STREAMS = 5;
const TRIES = 16; // sources to try; some water gets stuck in a hollow and is skipped
const SOURCE_HEIGHT = [8, 18]; // where a stream starts, metres above the sea
const STEP = 2; // metres between two points of a stream
const MAX_POINTS = 160;
const WIDTH = 1.3;
const LIFT = 0.07; // the water lies this far above the ground
const REACH = 1.6; // how close you must be to drink
const MIN_LENGTH = 12; // points; shorter streams are just puddles
const THIRST_FILLS = 45;
const SLIDE_SPEED = 5; // metres per second
const SIT_DEPTH = 0.9; // you sit low, so your eyes are near the water
const TURN_TO_FLOW = 2;
const SLIDE_FUN = 1.5;

const TURNS = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9]; // radians the stream may bend at each step
const LOOK_AHEAD = 1.5; // steps
const STUCK_AFTER = 10; // steps without getting lower: the water is stuck in a hollow
const SEA_REACHED = 1.2;

// follow the slope downhill, always choosing the way that goes lowest, so the stream bends but never circles
function flowDownhill(x, z, rng) {
  const points = [];
  let heading = null;
  let lowest = Infinity, stuck = 0;
  for (let i = 0; i < MAX_POINTS; i++) {
    const y = heightAt(x, z);
    points.push({ x, y, z });
    if (y < 0.3) break;
    if (y < lowest - 0.05) { lowest = y; stuck = 0; } else if (++stuck > STUCK_AFTER) break;
    heading ??= Math.atan2(heightAt(x, z - 0.5) - heightAt(x, z + 0.5), heightAt(x - 0.5, z) - heightAt(x + 0.5, z));
    const wobble = () => (rng() - 0.5) * 0.12;
    const lowestTurn = TURNS.map((turn) => ({
      turn,
      low: heightAt(x + Math.cos(heading + turn) * STEP * LOOK_AHEAD, z + Math.sin(heading + turn) * STEP * LOOK_AHEAD) + Math.abs(turn) * 0.08 + wobble(),
    })).sort((a, b) => a.low - b.low)[0].turn;
    heading += lowestTurn;
    x += Math.cos(heading) * STEP;
    z += Math.sin(heading) * STEP;
  }
  return points[points.length - 1].y < SEA_REACHED ? points : null;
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
  for (let attempt = 0; attempt < TRIES && streams.length < STREAMS; attempt++) {
    const source = findSource(rng);
    const points = source && flowDownhill(source.x, source.z, rng);
    if (!points || points.length < MIN_LENGTH) continue;
    const mesh = new THREE.Mesh(ribbon(points), material);
    mesh.receiveShadow = true;
    scene.add(mesh);
    streams.push(points);
  }

  // the stream point closest to you: { path, index, distance }
  function nearestPoint() {
    let best = { distance: Infinity };
    for (const path of streams) {
      path.forEach((point, index) => {
        const distance = Math.hypot(point.x - player.pos.x, point.z - player.pos.z);
        if (distance < best.distance && Math.abs(point.y - player.pos.y) < 1.5) best = { path, index, distance };
      });
    }
    return best;
  }

  let nearWater = false;
  let drinks = 0;
  let slide = null; // { path, position } while you sit in the stream; position counts points along it

  function startSliding({ path, index }) {
    slide = { path, position: index };
    sound.play('splash');
    hud.tell('🛝 Wheee! Je glijdt met het water mee! Druk op G om op te staan.', 4);
  }

  function stopSliding(message) {
    const point = slide.path[Math.min(Math.floor(slide.position), slide.path.length - 1)];
    player.pos.set(point.x, point.y, point.z);
    slide = null;
    sound.play('splash');
    hud.tell(message, 3);
  }

  function glide(dt) {
    slide.position += (SLIDE_SPEED / STEP) * dt;
    const last = slide.path.length - 1;
    if (slide.position >= last) { stopSliding('💦 Plons! Wat een leuke glijbaan!'); return; }
    const a = slide.path[Math.floor(slide.position)], b = slide.path[Math.floor(slide.position) + 1];
    const t = slide.position % 1;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
    player.holdAt(x, y - SIT_DEPTH, z);
    // look downstream, but you may still look around a little
    const downstream = Math.atan2(-(b.x - a.x), -(b.z - a.z));
    const turn = Math.atan2(Math.sin(downstream - player.yaw), Math.cos(downstream - player.yaw));
    player.yaw += turn * Math.min(1, TURN_TO_FLOW * dt);
    needs.delight(SLIDE_FUN * dt);
  }

  return {
    paths: streams,
    get drinks() { return drinks; },
    update(dt) {
      texture.offset.y -= dt * 0.6;
      if (slide) { glide(dt); return; }
      nearWater = !player.swimming && nearestPoint().distance < REACH;
    },
    // the action button: drink
    source: {
      prompt: () => (!slide && nearWater ? 'drinken uit het beekje 💧' : null),
      act() {
        if (needs.level('thirst') > 96) { hud.tell('Je dorst is helemaal weg!'); return; }
        drinks++;
        needs.add('thirst', THIRST_FILLS);
        needs.delight(2);
        sound.play('drink');
        hud.tell('💧 Slurp! Wat een lekker koel water!');
      },
    },
    // the play button: sit down in the water and slide along
    playSource: {
      prompt: () => (slide ? 'opstaan' : nearWater ? 'in het beekje gaan zitten en glijden 🛝' : null),
      act() {
        if (slide) { stopSliding('Je staat weer op je voetjes!'); return; }
        startSliding(nearestPoint());
      },
    },
  };
}
