// Below the waves: blue haze, seaweed, coral, bubbles... and a pirate treasure.
import { IS_TOUCH } from './touch.js';
import * as THREE from 'three';
import { heightAt, WATER_LEVEL } from './world.js';

const BLUE = new THREE.Color('#1a7f9c');
const rand = (a, b) => a + Math.random() * (b - a);

export function createUnderwater(scene, spawn) {
  const group = new THREE.Group();
  const spawnAngle = Math.atan2(spawn.z, spawn.x);
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });

  // first spot, going out to sea, where the water is `depth` metres deep
  function seaSpot(angle, depth) {
    let r = 0;
    while (heightAt(Math.cos(angle) * r, Math.sin(angle) * r) > -depth && r < 500) r += 0.5;
    const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
    return new THREE.Vector3(x, heightAt(x, z), z);
  }

  // many copies of one shape, scattered over the seabed
  function scatter(geo, colors, count, size, lie = false) {
    const mesh = new THREE.InstancedMesh(geo, mat('#ffffff'), count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      dummy.position.copy(seaSpot(spawnAngle + rand(-0.7, 0.7), rand(1.8, 9)));
      dummy.position.x += rand(-2, 2);
      dummy.position.z += rand(-2, 2);
      dummy.position.y = heightAt(dummy.position.x, dummy.position.z);
      dummy.rotation.set(lie ? 0 : rand(-0.2, 0.2), rand(0, 7), lie ? 0 : rand(-0.2, 0.2));
      // never let anything stick out of the water
      dummy.scale.setScalar(Math.min(rand(...size), Math.max(0.2, -dummy.position.y - 0.5)));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    }
    mesh.frustumCulled = false;
    group.add(mesh);
  }

  const weed = new THREE.ConeGeometry(0.09, 1, 5).translate(0, 0.5, 0);
  scatter(weed, ['#2f8a3a', '#57a83c', '#1f6e4a'], 700, [0.5, 2.2]);
  const coral = new THREE.IcosahedronGeometry(0.5, 1).translate(0, 0.25, 0);
  scatter(coral, ['#ff6f7d', '#ff9a3c', '#b56ae0', '#ffd23e'], 160, [0.3, 1]);
  const star = new THREE.CylinderGeometry(0.28, 0.28, 0.07, 5).translate(0, 0.05, 0);
  scatter(star, ['#ff7a2a', '#e8402c'], 80, [0.6, 1.2], true);

  // surprise: a pirate's treasure chest
  const chest = new THREE.Group();
  const part = (geo, material, x, y, z) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    chest.add(m);
    return m;
  };
  const wood = mat('#7a4a24');
  const gold = mat('#ffcc22', { emissive: '#7a5200', metalness: 0.5, roughness: 0.3 });
  part(new THREE.BoxGeometry(1.2, 0.6, 0.8), wood, 0, 0.3, 0);
  part(new THREE.BoxGeometry(1.2, 0.15, 0.8), wood, 0, 0.9, -0.55).rotation.x = -1.1; // open lid
  for (const x of [-0.45, 0.45]) part(new THREE.BoxGeometry(0.1, 0.64, 0.84), gold, x, 0.3, 0);
  const coin = new THREE.SphereGeometry(0.11, 8, 6);
  for (let i = 0; i < 40; i++) part(coin, gold, rand(-0.45, 0.45), rand(0.55, 0.75), rand(-0.28, 0.28));
  chest.position.copy(seaSpot(spawnAngle + 0.05, 5));
  chest.scale.setScalar(1.3);
  chest.rotation.y = Math.atan2(-chest.position.x, -chest.position.z); // lid opens towards the beach
  group.add(chest);
  scene.add(group);

  // air bubbles around you
  const N = 80;
  const points = new Float32Array(N * 3).map(() => rand(-6, 6));
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(points, 3));
  const bubbles = new THREE.Points(bubbleGeo, new THREE.PointsMaterial({
    color: '#dff8ff', size: 0.06, transparent: true, opacity: 0.7, depthWrite: false,
  }));
  bubbles.frustumCulled = false;
  scene.add(bubbles);

  const airFog = scene.fog.color.clone(), airDensity = scene.fog.density;
  const party = document.getElementById('party');
  const dive = document.getElementById('dive');
  let found = false;

  return {
    chest,
    update(dt, camera, player, sky, water) {
      const under = camera.position.y < WATER_LEVEL;
      scene.fog.color.copy(under ? BLUE : airFog);
      scene.fog.density = under ? 0.055 : airDensity;
      scene.background = under ? BLUE : null;
      sky.sky.visible = !under;
      water.uniforms.uFogColor.value.copy(scene.fog.color);
      water.uniforms.uFogDensity.value = scene.fog.density;

      bubbles.visible = under;
      if (under) {
        bubbles.position.copy(camera.position);
        for (let i = 1; i < N * 3; i += 3) {
          points[i] += dt * 0.8;
          // bubbles pop at the surface and start again lower down
          if (points[i] > Math.min(4, -camera.position.y)) points[i] = -4;
        }
        bubbleGeo.attributes.position.needsUpdate = true;
      }

      dive.hidden = !player.swimming;
      const [up, down] = IS_TOUCH ? ['⤴️', '⤵️'] : ['Spatie', 'Shift'];
      dive.textContent = under ? `🫧 ${up} = omhoog · ${down} = omlaag` : `🤿 Houd ${down} ingedrukt om te duiken`;

      if (!found && under && camera.position.distanceTo(chest.position) < 3.5) {
        found = true;
        party.textContent = '🏴‍☠️ Wauw! Je hebt de piratenschat gevonden! 💰';
        party.classList.add('show');
        setTimeout(() => party.classList.remove('show'), 7000);
      }
    },
  };
}
