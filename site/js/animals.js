// Animals in the air, on land and in the water.
// Everyone can become your friend (press E), except fish and chickens:
// those are food animals, so they run (or swim) away from you.
import * as THREE from 'three';
import { IS_TOUCH } from './touch.js';
import { heightAt } from './world.js';
import { withName } from './name.js';

const rand = (a, b) => a + Math.random() * (b - a);

// ---- little building blocks (every model looks towards +x) -----------------

const materials = new Map();
function mat(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  return materials.get(color);
}
const sphere = new THREE.SphereGeometry(1, 14, 10);
const cone = new THREE.ConeGeometry(1, 1, 8);
const tube = new THREE.CylinderGeometry(1, 1, 1, 7);

function part(parent, geo, color, [x, y, z], [sx, sy, sz], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  parent.add(m);
  return m;
}
const ball = (p, color, pos, size) => part(p, sphere, color, pos, size);

function eyes(p, x, y, z, r) {
  for (const s of [-1, 1]) {
    ball(p, '#ffffff', [x, y, z * s], [r, r, r]);
    ball(p, '#111111', [x + r * 0.7, y, z * s], [r * 0.55, r * 0.55, r * 0.55]);
  }
}

// a pivot, so legs / wings / tails can swing
function joint(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// ---- the animals -----------------------------------------------------------

function bird(body, wing, beak, span) {
  const g = new THREE.Group();
  ball(g, body, [0, 0, 0], [0.32, 0.18, 0.18]);
  ball(g, body, [0.28, 0.13, 0], [0.14, 0.14, 0.14]);
  part(g, cone, beak, [0.45, 0.11, 0], [0.06, 0.16, 0.06], [0, 0, -Math.PI / 2]);
  eyes(g, 0.34, 0.17, 0.09, 0.035);
  part(g, cone, wing, [-0.42, 0.02, 0], [0.1, 0.34, 0.04], [0, 0, Math.PI / 2]);
  const wings = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.05, 0.12 * s);
    ball(j, wing, [-0.03, 0, span * 0.5 * s], [0.17, 0.025, span * 0.55]);
    return j;
  });
  return { g, wings };
}

function butterfly(color) {
  const g = new THREE.Group();
  ball(g, '#2a1a10', [0, 0, 0], [0.1, 0.025, 0.025]);
  const wings = [-1, 1].map((s) => {
    const j = joint(g, 0, 0, 0);
    ball(j, color, [0.04, 0, 0.11 * s], [0.09, 0.008, 0.11]);
    ball(j, color, [-0.07, 0, 0.08 * s], [0.06, 0.008, 0.08]);
    return j;
  });
  return { g, wings };
}

function fourLegs(g, color, x, y, z, len, r) {
  const legs = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const j = joint(g, x * sx, y, z * sz);
    part(j, tube, color, [0, -len / 2, 0], [r, len, r]);
    legs.push(j);
  }
  return legs;
}

function monkey() {
  const g = new THREE.Group();
  const fur = '#8a5a32', skin = '#e8c39a';
  ball(g, fur, [0, 0.55, 0], [0.32, 0.26, 0.22]);
  ball(g, fur, [0.3, 0.9, 0], [0.22, 0.22, 0.22]);
  ball(g, skin, [0.45, 0.86, 0], [0.1, 0.15, 0.15]);
  eyes(g, 0.52, 0.93, 0.065, 0.035);
  for (const s of [-1, 1]) ball(g, skin, [0.26, 0.95, 0.23 * s], [0.05, 0.09, 0.08]);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, 4.2), mat(fur));
  tail.position.set(-0.48, 0.72, 0);
  g.add(tail);
  return { g, legs: fourLegs(g, fur, 0.18, 0.45, 0.15, 0.45, 0.065) };
}

function pig() {
  const g = new THREE.Group();
  const pink = '#f0a0a8';
  ball(g, pink, [0, 0.45, 0], [0.45, 0.3, 0.29]);
  ball(g, pink, [0.45, 0.6, 0], [0.22, 0.21, 0.21]);
  part(g, tube, '#d9707f', [0.68, 0.57, 0], [0.09, 0.1, 0.09], [0, 0, Math.PI / 2]);
  eyes(g, 0.6, 0.69, 0.1, 0.035);
  for (const s of [-1, 1]) part(g, cone, pink, [0.42, 0.83, 0.13 * s], [0.07, 0.14, 0.05]);
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 14, 5.2), mat(pink));
  curl.position.set(-0.5, 0.55, 0);
  g.add(curl);
  return { g, legs: fourLegs(g, pink, 0.24, 0.3, 0.17, 0.3, 0.07) };
}

function crab() {
  const g = new THREE.Group();
  const red = '#d9482b';
  ball(g, red, [0, 0.2, 0], [0.18, 0.12, 0.28]);
  eyes(g, 0.14, 0.36, 0.09, 0.05);
  for (const s of [-1, 1]) ball(g, red, [0.24, 0.22, 0.32 * s], [0.13, 0.09, 0.09]);
  const legs = [];
  for (const s of [-1, 1]) for (const x of [-0.12, 0, 0.1]) {
    const j = joint(g, x, 0.18, 0.22 * s);
    part(j, tube, red, [0, -0.06, 0.11 * s], [0.025, 0.26, 0.025], [-1.0 * s, 0, 0]);
    legs.push(j);
  }
  // surprise: this crab wears a sun hat
  part(g, tube, '#f2d060', [0, 0.33, 0], [0.19, 0.02, 0.19]);
  part(g, tube, '#f2d060', [0, 0.39, 0], [0.1, 0.11, 0.1]);
  part(g, tube, '#3070d0', [0, 0.36, 0], [0.105, 0.035, 0.105]);
  return { g, legs };
}

function turtle() {
  const g = new THREE.Group();
  const green = '#7fae55';
  ball(g, '#4d6b2c', [0, 0.22, 0], [0.45, 0.22, 0.36]);
  ball(g, green, [0.52, 0.24, 0], [0.16, 0.13, 0.13]);
  eyes(g, 0.62, 0.29, 0.07, 0.033);
  const legs = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const j = joint(g, 0.27 * sx, 0.14, 0.28 * sz);
    ball(j, green, [0.04, -0.04, 0.12 * sz], [0.11, 0.05, 0.17]);
    legs.push(j);
  }
  return { g, legs };
}

function dolphin() {
  const g = new THREE.Group();
  const blue = '#6d8fae';
  ball(g, blue, [0, 0, 0], [0.9, 0.3, 0.27]);
  ball(g, '#dfe8ee', [0.1, -0.09, 0], [0.72, 0.22, 0.23]);
  part(g, cone, blue, [0.98, -0.03, 0], [0.1, 0.38, 0.1], [0, 0, -Math.PI / 2]);
  eyes(g, 0.62, 0.08, 0.2, 0.045);
  part(g, cone, blue, [-0.1, 0.38, 0], [0.16, 0.36, 0.04], [0, 0, 0.5]);
  part(g, cone, blue, [-0.95, 0, 0], [0.11, 0.45, 0.09], [0, 0, Math.PI / 2]);
  ball(g, blue, [-1.2, 0, 0], [0.13, 0.04, 0.38]);
  return { g };
}

function chicken() {
  const g = new THREE.Group();
  const white = '#f6f1e6';
  ball(g, white, [0, 0.34, 0], [0.24, 0.19, 0.16]);
  ball(g, white, [0.2, 0.55, 0], [0.11, 0.12, 0.1]);
  ball(g, '#d8262b', [0.2, 0.68, 0], [0.08, 0.06, 0.025]);
  part(g, cone, '#f2a01e', [0.34, 0.54, 0], [0.04, 0.11, 0.04], [0, 0, -Math.PI / 2]);
  eyes(g, 0.26, 0.58, 0.07, 0.025);
  part(g, cone, white, [-0.25, 0.46, 0], [0.1, 0.22, 0.07], [0, 0, 0.9]);
  const legs = [-1, 1].map((s) => {
    const j = joint(g, 0, 0.2, 0.07 * s);
    part(j, tube, '#f2a01e', [0, -0.1, 0], [0.018, 0.2, 0.018]);
    return j;
  });
  return { g, legs };
}

function fish(color) {
  const g = new THREE.Group();
  ball(g, color, [0, 0, 0], [0.26, 0.13, 0.07]);
  eyes(g, 0.16, 0.03, 0.055, 0.025);
  const tail = joint(g, -0.23, 0, 0);
  part(tail, cone, color, [-0.1, 0, 0], [0.11, 0.2, 0.025], [0, 0, -Math.PI / 2]);
  return { g, tail };
}

// ---- floating text and hearts ----------------------------------------------

function textSprite(text, height, bubble = true) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = 'bold 64px system-ui, "Segoe UI", sans-serif';
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + 56;
  c.height = 100;
  if (bubble) {
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    ctx.beginPath();
    ctx.roundRect(0, 0, c.width, c.height, 40);
    ctx.fill();
  }
  ctx.font = font;
  ctx.fillStyle = '#1d5a72';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 4);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false }));
  s.scale.set((height * c.width) / c.height, height, 1);
  s.renderOrder = 2;
  return s;
}

// ---- the whole zoo ---------------------------------------------------------

// spawn: where the player starts; animals are placed around that stretch of beach
export function createAnimals(spawn, yaw) {
  const group = new THREE.Group();
  const all = [];
  const hearts = [];
  const spawnAngle = Math.atan2(spawn.z, spawn.x);

  // point at `inland` metres from the shore (negative = out at sea), `along` metres along the beach
  function beach(along, inland) {
    let r = 0;
    const a = spawnAngle + along / Math.hypot(spawn.x, spawn.z);
    while (heightAt(Math.cos(a) * r, Math.sin(a) * r) > 0 && r < 400) r += 0.5;
    r -= inland;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  }

  // point `ahead` metres in front of the player at the start, `right` metres to the side
  function start(ahead, right) {
    let x = spawn.x - Math.sin(yaw) * ahead + Math.cos(yaw) * right;
    let z = spawn.z - Math.cos(yaw) * ahead - Math.sin(yaw) * right;
    while (heightAt(x, z) < 0.4) { x += (spawn.x - x) * 0.1; z += (spawn.z - z) * 0.1; }
    return { x, z };
  }

  function add(type, model, home, opts = {}) {
    const a = {
      type, ...model, home, x: home.x, z: home.z, heading: rand(0, 7), t: rand(0, 100),
      target: null, wait: 0, friend: false, say: null, sayTime: 0, ...opts,
    };
    a.g.scale.setScalar(opts.size || 1);
    group.add(a.g);
    all.push(a);
    return a;
  }

  // land
  add('walker', monkey(), start(8, 1), { name: 'Aapje Koko', hello: 'Oe oe! Hoi {naam}!', speed: 3.6, size: 1.2 });
  add('walker', pig(), start(11, -5), { name: 'Varkentje Knor', hello: 'Knor knor! Vriendjes!', speed: 3 });
  add('walker', crab(), start(7, 3.5), { name: 'Krab Karel', hello: 'Mooi hoedje, hè?', speed: 2.2, size: 1.2, sideways: true, wet: true });
  add('walker', turtle(), start(10, 5), { name: 'Schildpad Sjors', hello: 'Haaalloooo... {naam}...', speed: 1.3, size: 1.2, wet: true });

  // air
  add('flyer', bird('#e03a2c', '#2b6fd6', '#f2c230', 0.45), start(12, 0), { name: 'Papegaai Pip', hello: 'Koekje? Koekje? Hoi!', radius: 5, height: 2.6, pace: 0.5, flap: 9, size: 1.2 });
  add('flyer', bird('#f4f6f8', '#aab4be', '#f2a01e', 0.75), beach(-6, -4), { name: 'Meeuw Mia', hello: 'Kriii! Leuk je te zien!', radius: 13, height: 6, pace: 0.3, flap: 4 });
  add('flyer', butterfly('#ff8a1e'), start(6, -2), { name: 'Vlinder Fien', hello: '*kriebel kriebel*', radius: 2.5, height: 1.5, pace: 0.7, flap: 16, size: 1.3 });
  for (const [i, color] of ['#ffd21e', '#b45cf0', '#30b8f0', '#ff5fa0'].entries()) {
    add('flyer', butterfly(color), beach(-20 + i * 13, 11), { radius: 2 + i * 0.5, height: 1.2 + i * 0.2, pace: 0.8, flap: 15, scenery: true });
  }

  // water
  add('swimmer', dolphin(), beach(4, -17), { name: 'Dolfijn Dot', hello: 'Klik klik! Zwem je mee?', radius: 7, pace: 0.45, reach: 24 });

  // chickens: not friends
  for (let i = 0; i < 5; i++) add('chicken', chicken(), start(22 + rand(-3, 3), rand(-6, 4)), { speed: 5.2, size: 1.1 });

  // fish: not friends either
  const colors = ['#ff8c1a', '#ffd21e', '#3ad0c8', '#ff5a5a'];
  for (let school = 0; school < 5; school++) {
    const home = beach(-30 + school * 15, -rand(4, 7));
    for (let i = 0; i < 6; i++) {
      add('fish', fish(colors[school % colors.length]), { x: home.x + rand(-2, 2), z: home.z + rand(-2, 2) }, { speed: 2, depth: rand(0, 2.5) });
    }
  }

  const friendly = all.filter((a) => a.name);
  let friends = 0;
  let near = null;

  // ---- screen texts ----
  const hud = document.getElementById('friends');
  const hint = document.getElementById('hint');
  const party = document.getElementById('party');
  const showCount = () => { hud.textContent = `💛 Vriendjes: ${friends} / ${friendly.length}`; };
  showCount();

  function say(a, text, seconds = 3) {
    if (a.say) group.remove(a.say);
    a.say = textSprite(withName(text), 0.3);
    a.sayTime = seconds;
    group.add(a.say);
  }

  function befriend(a) {
    a.friend = true;
    a.slot = friends * 1.7;
    friends++;
    showCount();
    say(a, a.hello, 4);
    for (let i = 0; i < 10; i++) {
      const h = textSprite('❤️', rand(0.2, 0.4), false);
      h.position.copy(a.g.position);
      h.position.x += rand(-0.6, 0.6);
      h.position.z += rand(-0.6, 0.6);
      hearts.push({ h, life: rand(1.2, 2.2), up: rand(0.6, 1.4) });
      group.add(h);
    }
    a.tag = textSprite(`${a.name} 💛`, 0.2);
    group.add(a.tag);
    if (friends === friendly.length) party.classList.add('show');
    if (friends === friendly.length) setTimeout(() => party.classList.remove('show'), 7000);
  }

  function interact() {
    if (!near) return;
    if (near.friend) say(near, near.hello);
    else befriend(near);
  }

  addEventListener('keydown', (e) => {
    if (e.code === 'KeyE' && !e.repeat && document.pointerLockElement) interact();
  });

  // ---- moving around ----

  // walk towards a point; returns false if the way is blocked (e.g. deep sea)
  function step(a, tx, tz, speed, dt, minGround) {
    const dx = tx - a.x, dz = tz - a.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.2) return false;
    const s = Math.min(d, speed * dt);
    const x = a.x + (dx / d) * s, z = a.z + (dz / d) * s;
    if (heightAt(x, z) < minGround) return false;
    a.x = x; a.z = z;
    a.heading = Math.atan2(-dz, dx);
    return true;
  }

  function swingLegs(a, moving, dt) {
    if (!a.legs) return;
    a.t += moving ? dt * 10 : 0;
    a.legs.forEach((leg, i) => {
      const swing = moving ? Math.sin(a.t + (i % 3) * 2.1 + (i > 1 ? 1.4 : 0)) * 0.5 : 0;
      if (a.sideways) leg.rotation.x = swing;
      else leg.rotation.z = swing;
    });
  }

  const update = {
    walker(a, dt, p) {
      let moving = false;
      const dist = Math.hypot(p.x - a.x, p.z - a.z);
      const minGround = a.wet ? -0.8 : 0.25;
      if (a.friend) {
        // friends come along with you
        if (dist > 30) { // lost you: hop over to just behind you
          const x = p.x + rand(-4, 4), z = p.z + rand(-4, 4);
          if (heightAt(x, z) > minGround) { a.x = x; a.z = z; }
        }
        // everyone has their own spot around you, so they don't pile up
        const sx = p.x + Math.cos(a.slot) * 2.8, sz = p.z + Math.sin(a.slot) * 2.8;
        moving = Math.hypot(sx - a.x, sz - a.z) > 0.6 && step(a, sx, sz, dist > 8 ? a.speed * 2.2 : a.speed, dt, minGround);
        if (!moving) a.heading = Math.atan2(-(p.z - a.z), p.x - a.x);
      } else if (dist < 5) {
        // curious: stand still and look at you
        a.heading = Math.atan2(-(p.z - a.z), p.x - a.x);
      } else if (a.wait > 0) {
        a.wait -= dt;
      } else {
        if (!a.target) a.target = { x: a.home.x + rand(-5, 5), z: a.home.z + rand(-5, 5) };
        moving = step(a, a.target.x, a.target.z, a.speed * 0.45, dt, minGround);
        if (!moving) { a.target = null; a.wait = rand(1, 4); }
      }
      swingLegs(a, moving, dt);
      const hop = a.friend && !moving ? Math.abs(Math.sin(performance.now() * 0.004 + a.home.x)) * 0.06 : 0;
      a.g.position.set(a.x, Math.max(heightAt(a.x, a.z), -0.2) + hop, a.z);
      a.g.rotation.y = a.heading + (a.sideways && moving ? Math.PI / 2 : 0);
    },

    flyer(a, dt, p) {
      a.t += dt;
      const centre = a.friend ? p : a.home;
      const radius = a.friend ? Math.min(a.radius, 2.4) : a.radius;
      const angle = a.t * a.pace;
      const height = a.friend ? 1.7 : a.height;
      const goal = new THREE.Vector3(
        centre.x + Math.cos(angle) * radius,
        Math.max(heightAt(centre.x, centre.z), 0) + height + Math.sin(a.t * 2) * 0.25,
        centre.z + Math.sin(angle) * radius,
      );
      if (!a.placed) { a.g.position.copy(goal); a.placed = true; }
      const before = a.g.position.clone();
      a.g.position.lerp(goal, Math.min(1, dt * 2.5));
      const move = a.g.position.clone().sub(before);
      if (move.lengthSq() > 1e-7) a.g.rotation.y = Math.atan2(-move.z, move.x);
      const flap = Math.sin(a.t * a.flap) * 0.8;
      a.wings[0].rotation.x = flap;
      a.wings[1].rotation.x = -flap;
      a.x = a.g.position.x; a.z = a.g.position.z;
    },

    swimmer(a, dt, p) {
      a.t += dt;
      // a friend follows you, but stays in water that is deep enough
      if (a.friend) {
        const r = Math.hypot(p.x, p.z) || 1;
        let edge = r;
        while (heightAt((p.x / r) * edge, (p.z / r) * edge) > -2 && edge < 400) edge += 1;
        const tx = (p.x / r) * (edge + a.radius), tz = (p.z / r) * (edge + a.radius);
        a.home.x += (tx - a.home.x) * Math.min(1, dt * 0.3);
        a.home.z += (tz - a.home.z) * Math.min(1, dt * 0.3);
      }
      const angle = a.t * a.pace;
      a.x = a.home.x + Math.cos(angle) * a.radius;
      a.z = a.home.z + Math.sin(angle) * a.radius;
      // every now and then: a big jump out of the water
      const cycle = (a.t % 6) / 1.6;
      const jumping = cycle < 1;
      a.g.position.set(a.x, jumping ? Math.sin(cycle * Math.PI) * 2.2 - 0.4 : -0.45, a.z);
      a.g.rotation.order = 'YZX';
      a.g.rotation.set(0, -angle - Math.PI / 2, jumping ? Math.cos(cycle * Math.PI) * 0.9 : 0);
    },

    chicken(a, dt, p) {
      const dist = Math.hypot(p.x - a.x, p.z - a.z);
      let moving;
      if (dist < 5) {
        if (!a.scared && Math.random() < 0.5) say(a, 'TOK TOK TOOOK!', 1.5);
        a.scared = true;
        // run away; if that way is blocked (sea!), try another direction
        moving = [0, 1.2, -1.2, 2.4, -2.4].some((turn) => {
          const ang = Math.atan2(a.z - p.z, a.x - p.x) + turn;
          return step(a, a.x + Math.cos(ang) * 3, a.z + Math.sin(ang) * 3, a.speed, dt, 0.4);
        });
        a.target = null;
      } else {
        a.scared = false;
        if (a.wait > 0) { a.wait -= dt; moving = false; }
        else {
          if (!a.target) a.target = { x: a.x + rand(-3, 3), z: a.z + rand(-3, 3) };
          moving = step(a, a.target.x, a.target.z, 1.2, dt, 0.4);
          if (!moving) { a.target = null; a.wait = rand(0.5, 3); }
        }
      }
      swingLegs(a, moving, dt);
      a.g.position.set(a.x, heightAt(a.x, a.z), a.z);
      a.g.rotation.y = a.heading;
    },

    fish(a, dt, p) {
      a.t += dt;
      const dist = Math.hypot(p.x - a.x, p.z - a.z);
      let moved = false;
      if (dist < 4) {
        const ang = Math.atan2(a.z - p.z, a.x - p.x);
        moved = [0, 1.4, -1.4].some((turn) =>
          step(a, a.x + Math.cos(ang + turn) * 3, a.z + Math.sin(ang + turn) * 3, a.speed, dt, -30) && heightAt(a.x, a.z) < -0.4);
      }
      if (!moved) {
        const tx = a.home.x + Math.cos(a.t * 0.5) * 2.5, tz = a.home.z + Math.sin(a.t * 0.5) * 2.5;
        step(a, tx, tz, 1.1, dt, -30);
      }
      // stay in the water
      if (heightAt(a.x, a.z) > -0.4) { a.x += (a.home.x - a.x) * dt; a.z += (a.home.z - a.z) * dt; }
      a.tail.rotation.y = Math.sin(a.t * (dist < 4 ? 22 : 8)) * 0.5;
      a.g.position.set(a.x, Math.max(-0.3 - a.depth, heightAt(a.x, a.z) + 0.15), a.z);
      a.g.rotation.y = a.heading;
    },
  };

  return {
    group,
    list: all,
    interact,
    get near() { return near; },
    // caught for dinner: gone for a while, then a new one shows up
    take(a) {
      a.gone = 25;
      a.g.visible = false;
      if (a.say) { group.remove(a.say); a.say = null; }
    },
    update(dt, p) {
      near = null;
      let best = Infinity;
      for (const a of all) {
        if (a.gone > 0) {
          a.gone -= dt;
          if (a.gone > 0) continue;
          a.x = a.home.x; a.z = a.home.z; a.target = null; a.g.visible = true;
        }
        update[a.type](a, dt, p);
        const d = Math.hypot(p.x - a.x, p.z - a.z);
        // you can befriend whoever is close (the dolphin also from the beach)
        const reach = a.reach || 4;
        if (a.name && !a.friend && d < reach && d / reach < best) { best = d / reach; near = a; }
        const above = a.g.position.y + (a.type === 'flyer' ? 0.45 : 1.35);
        if (a.tag) a.tag.position.set(a.x, above, a.z);
        if (a.say) {
          a.say.position.set(a.x, above + (a.tag ? 0.36 : 0), a.z);
          a.sayTime -= dt;
          if (a.sayTime <= 0) { group.remove(a.say); a.say = null; }
        }
      }
      for (let i = hearts.length - 1; i >= 0; i--) {
        const h = hearts[i];
        h.life -= dt;
        h.h.position.y += h.up * dt;
        if (h.life <= 0) { group.remove(h.h); hearts.splice(i, 1); }
      }
      hint.textContent = near ? `${IS_TOUCH ? 'Tik op 💛' : 'Druk op E'}: word vriendjes met ${near.name}` : '';
      hint.hidden = !near;
    },
  };
}
