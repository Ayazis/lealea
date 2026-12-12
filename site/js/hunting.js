// Getting food: a slingshot for the chickens, your hands-and-net for the fish,
// and a tummy meter. Nothing gory: a chicken goes "POEF!" in a cloud of
// feathers and turns into a drumstick. Friends can never be hit.
import * as THREE from 'three';
import { IS_TOUCH } from './touch.js';
import { heightAt } from './world.js';

const rand = (a, b) => a + Math.random() * (b - a);
const HUNGRY_EVERY = 6; // seconds per point of tummy

export function createHunting(scene, camera, player, animals, dom) {
  let tummy = 60, chickenLegs = 0, fishes = 0;
  let cooldown = 0, messageTime = 0, kick = 0;
  const pebbles = [], feathers = [];

  const tummyFill = document.getElementById('tummy-fill');
  const bag = document.getElementById('bag');
  const message = document.getElementById('message');

  function tell(text, seconds = 2.5) {
    message.textContent = text;
    message.hidden = false;
    messageTime = seconds;
  }

  function show() {
    tummyFill.style.width = `${tummy}%`;
    tummyFill.style.background = tummy < 25 ? '#e2553d' : '#f2a01e';
    bag.textContent = `🍗 ${chickenLegs}   🐟 ${fishes}${chickenLegs + fishes && !IS_TOUCH ? '   (Q = eten)' : ''}`;
  }
  show();

  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const stick = (parent, color, x, y, length, lean) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, length, 6), mat(color));
    m.position.set(x, y, 0);
    m.rotation.z = lean;
    parent.add(m);
  };
  // the slingshot you hold, bottom right in view
  const sling = new THREE.Group();
  stick(sling, '#7a4a24', 0, -0.07, 0.14, 0);
  stick(sling, '#7a4a24', -0.035, 0.035, 0.11, 0.6);
  stick(sling, '#7a4a24', 0.035, 0.035, 0.11, -0.6);
  stick(sling, '#d8262b', 0, 0.075, 0.13, Math.PI / 2);
  camera.add(sling);

  // your hands: s = 1 is the right one, -1 the left one
  const skin = mat('#e8b08a'), sleeve = mat('#2f9e8f');
  function hand(s) {
    const g = new THREE.Group();
    const capsule = (material, r, length, x, y, z, rx, rz = 0) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, length, 4, 10), material);
      m.position.set(x, y, z);
      m.rotation.set(rx, 0, rz);
      g.add(m);
      return m;
    };
    capsule(skin, 0.032, 0.03, 0, 0, 0, -Math.PI / 2).scale.set(1.25, 1, 0.65); // palm
    for (let i = 0; i < 4; i++) capsule(skin, 0.0095, 0.045, (i - 1.5) * 0.021, 0.004, -0.07, -Math.PI / 2 + 0.15);
    capsule(skin, 0.011, 0.035, -0.048 * s, 0, -0.022, -Math.PI / 2, -0.7 * s); // thumb
    capsule(skin, 0.027, 0.1, 0.012 * s, -0.012, 0.1, -Math.PI / 2 + 0.2); // wrist
    capsule(sleeve, 0.038, 0.16, 0.035 * s, -0.052, 0.24, -Math.PI / 2 + 0.3);
    camera.add(g);
    return g;
  }
  const right = hand(1), left = hand(-1);
  let armed = true, stroke = 0;
  scene.add(camera);

  function toggle() {
    armed = !armed;
    tell(armed ? 'Katapult gepakt!' : 'Katapult weggestopt. Kijk, je handen! 👐', 1.8);
  }

  const pebbleGeo = new THREE.SphereGeometry(0.08, 8, 6);
  const pebbleMat = mat('#6d6a66');
  const featherGeo = new THREE.SphereGeometry(0.07, 6, 4).scale(1, 0.25, 0.5);
  const featherMat = mat('#fffaf0');

  function poof(at) {
    for (let i = 0; i < 25; i++) {
      const m = new THREE.Mesh(featherGeo, featherMat);
      m.position.copy(at);
      scene.add(m);
      feathers.push({ m, life: rand(1, 2), v: new THREE.Vector3(rand(-2, 2), rand(0.5, 3), rand(-2, 2)) });
    }
  }

  // a fish close by, in the direction you are looking
  function fishInReach() {
    const look = camera.getWorldDirection(new THREE.Vector3());
    return animals.list.find((a) => {
      if (a.type !== 'fish' || a.gone > 0) return false;
      const to = a.g.position.clone().sub(camera.position);
      const d = to.length();
      return d < 3.5 && to.dot(look) / d > 0.6;
    });
  }

  function click() {
    if (cooldown > 0) return;
    cooldown = 0.5;
    const fish = fishInReach();
    if (fish) {
      kick = 1;
      animals.take(fish);
      fishes++;
      tell('🐟 Spetter! Je hebt een vis gevangen!');
      show();
      return;
    }
    if (player.swimming) { kick = 1; tell('Zwem dichter naar een vis toe!', 1.5); return; }
    if (!armed) { kick = 1; return; } // just grabbing
    const dir = camera.getWorldDirection(new THREE.Vector3());
    const m = new THREE.Mesh(pebbleGeo, pebbleMat);
    m.position.copy(camera.position).addScaledVector(dir, 0.6);
    scene.add(m);
    pebbles.push({ m, v: dir.multiplyScalar(28), life: 2 });
    kick = 1;
  }

  function eat() {
    if (!chickenLegs && !fishes) { tell('Je hebt nog niks te eten. Zoek een kip of een vis!'); return; }
    if (tummy > 95) { tell('Je buik zit helemaal vol!'); return; }
    if (chickenLegs) { chickenLegs--; tummy = Math.min(100, tummy + 30); }
    else { fishes--; tummy = Math.min(100, tummy + 20); }
    // surprise: sometimes a very loud burp
    tell(Math.random() < 0.25 ? 'BUUURP! 😳 Oeps, pardon!' : 'Mmm, smullen! 😋');
    show();
  }

  addEventListener('mousedown', (e) => {
    if (e.button === 0 && document.pointerLockElement === dom) click();
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyF' && !e.repeat && document.pointerLockElement === dom) toggle();
    if (e.code === 'KeyQ' && !e.repeat && document.pointerLockElement === dom) eat();
  });

  let clock = 0;

  return {
    click,
    eat,
    toggle,
    update(dt) {
      cooldown -= dt;
      clock += dt;
      if (clock > HUNGRY_EVERY) {
        clock = 0;
        tummy = Math.max(0, tummy - 1);
        if (tummy < 25 && tummy % 8 === 0) tell('Grrr... je buik knort!');
        show();
      }
      if (messageTime > 0 && (messageTime -= dt) <= 0) message.hidden = true;

      kick = Math.max(0, kick - dt * 4);
      // stay inside the screen, also in a narrow window
      const x = Math.min(0.3, camera.aspect * 0.2);
      const holding = armed && !player.swimming;
      sling.visible = holding;
      sling.position.set(x, -0.19, -0.5 + kick * 0.08);
      // arms swing when you walk, and make big strokes when you swim
      const moving = Math.hypot(player.vel.x, player.vel.z);
      stroke += dt * (player.swimming ? 3.5 : moving > 0.5 ? moving * 1.9 : 1.2);
      const wave = Math.sin(stroke);
      for (const [g, s] of [[right, 1], [left, -1]]) {
        if (holding) {
          g.visible = s === 1;
          g.position.set(x + 0.005, -0.285, -0.47 + kick * 0.08);
          g.rotation.set(0.35, 0.15, -1.2); // fist around the handle
          continue;
        }
        g.visible = true;
        if (player.swimming) {
          g.position.set(s * (x * 0.6 + Math.max(0, wave) * 0.1), -0.2, -0.52 - Math.cos(stroke) * 0.07);
          g.rotation.set(0.1, -s * Math.max(0, wave) * 0.6, -s * 0.3);
        } else {
          const swing = moving > 0.5 ? wave * s * 0.035 : wave * 0.004;
          const grab = s === 1 ? kick : 0;
          g.position.set(s * (x - grab * 0.1), -0.23 + swing * 0.4 + grab * 0.08, -0.5 - swing - grab * 0.18);
          g.rotation.set(0.25, s * 0.15, -s * 0.25);
        }
      }

      for (let i = pebbles.length - 1; i >= 0; i--) {
        const p = pebbles[i];
        const from = p.m.position.clone();
        p.v.y -= 9 * dt;
        p.m.position.addScaledVector(p.v, dt);
        p.life -= dt;
        // did the path of this step pass a chicken?
        const path = new THREE.Line3(from, p.m.position);
        const hit = animals.list.find((a) => {
          if (a.type !== 'chicken' || a.gone > 0) return false;
          const body = a.g.position.clone().add(new THREE.Vector3(0, 0.4, 0));
          return path.closestPointToPoint(body, true, new THREE.Vector3()).distanceTo(body) < 0.7;
        });
        if (hit) {
          poof(hit.g.position.clone().add(new THREE.Vector3(0, 0.4, 0)));
          animals.take(hit);
          chickenLegs++;
          tell('POEF! 🍗 Een lekker kippenboutje!');
          show();
        }
        if (hit || p.life <= 0 || p.m.position.y < Math.max(0, heightAt(p.m.position.x, p.m.position.z))) {
          scene.remove(p.m);
          pebbles.splice(i, 1);
        }
      }

      for (let i = feathers.length - 1; i >= 0; i--) {
        const f = feathers[i];
        f.v.multiplyScalar(1 - 2 * dt);
        f.v.y -= 2.5 * dt;
        f.m.position.addScaledVector(f.v, dt);
        f.m.rotation.x += dt * 5;
        f.m.rotation.y += dt * 3;
        if ((f.life -= dt) <= 0) { scene.remove(f.m); feathers.splice(i, 1); }
      }
    },
  };
}
