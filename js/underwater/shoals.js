// Big schools of little fish that swim around the reefs near you. Come close, and they make way.
import * as THREE from 'three';
import { smallFish } from '../animals/models.js';
import { IS_TOUCH } from '../device.js';
import { mulberry32 } from '../noise.js';
import { clayMaterial } from '../shaping/clay.js';

const FISH = IS_TOUCH ? 36 : 85; // in each school
const LOOK_AROUND_SECONDS = 1.5;
const IN_SIGHT = 45; // metres: they pick a reef within this distance
const TOO_FAR = 32; // from here on they look for a reef closer to you
const SHY = 2.4; // metres they stay away from you
const HIGHEST = -0.7;
// `arc`: 1 = all the way round the reef, less = swimming close behind each other
const SCHOOLS = [
  { color: '#2f86f0', fins: '#ffd83a', pattern: 2, size: 0.9, radius: 4.2, speed: 0.34, arc: 0.3, tall: 1.1 },
  { color: '#ffd82e', size: 0.62, radius: 3.0, speed: 0.5, arc: 1, tall: 1.6 },
  { color: '#ff7ab0', fins: '#ffb04a', size: 0.55, radius: 2.6, speed: -0.55, arc: 1, tall: 1.3 },
  { color: '#dfeaf2', size: 0.7, radius: 6.5, speed: 0.42, arc: 0.45, tall: 1.5 },
  { color: '#ff8c1a', pattern: 0, size: 0.6, radius: 2.2, speed: 0.4, arc: 1, tall: 0.8 },
  { color: '#38d8c0', fins: '#2f86f0', size: 0.6, radius: 5.2, speed: -0.38, arc: 0.4, tall: 1.2 },
].slice(0, IS_TOUCH ? 3 : 6);

// the back half of each fish wags
const WAG = 'transformed.z += sin(uTime * 11.0 + position.x * 9.0 + instanceMatrix[3].x * 3.0 + instanceMatrix[3].y * 5.0) * 0.055 * smoothstep(0.12, -0.35, position.x);';

function createSchool({ color, pattern, fins, size, radius, speed, arc, tall }, seed) {
  const rng = mulberry32(seed);
  const mesh = new THREE.InstancedMesh(smallFish(color, pattern, fins), clayMaterial(WAG), FISH);
  mesh.frustumCulled = false;
  const members = Array.from({ length: FISH }, () => ({
    ahead: (rng() - 0.5) * Math.PI * 2 * arc, out: 0.75 + rng() * 0.5, up: (rng() - 0.5) * tall, moment: rng() * 7, size: size * (0.75 + rng() * 0.5),
  }));
  const fish = new THREE.Object3D(), fromYou = new THREE.Vector3();
  return {
    mesh,
    swim(time, reef, eye) {
      const middle = reef.top - 0.4;
      members.forEach(({ ahead, out, up, moment, size: scale }, i) => {
        const angle = time * speed + ahead + Math.sin(time * 0.5 + moment) * 0.08;
        const away = radius * out * (1 + 0.18 * Math.sin(angle * 3 + time * 0.2));
        fish.position.set(reef.x + Math.cos(angle) * away, Math.min(HIGHEST, middle + up + Math.sin(angle * 2 + moment * 0.2) * 0.5), reef.z + Math.sin(angle) * away);
        fromYou.subVectors(fish.position, eye);
        const near = fromYou.length();
        if (near < SHY) fish.position.addScaledVector(fromYou.normalize(), SHY - near);
        fish.rotation.set(0, -angle - (Math.PI / 2) * Math.sign(speed), Math.sin(time * 0.9 + moment) * 0.12);
        fish.scale.setScalar(scale);
        fish.updateMatrix();
        mesh.setMatrixAt(i, fish.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// `reefs`: { x, y, z, top }
export function createShoals(reefs) {
  const group = new THREE.Group();
  const schools = SCHOOLS.map(createSchool);
  const homes = schools.map(() => null);
  group.add(...schools.map(({ mesh }) => mesh));
  let time = 0, nextLook = 0;

  const distanceTo = (reef, eye) => Math.hypot(reef.x - eye.x, reef.z - eye.z);
  function findHomes(eye) {
    const near = reefs.filter((reef) => distanceTo(reef, eye) < IN_SIGHT).sort((a, b) => distanceTo(a, eye) - distanceTo(b, eye));
    homes.forEach((home, i) => {
      if (home && distanceTo(home, eye) < TOO_FAR) return;
      homes[i] = near.length ? near[i % Math.min(near.length, 3)] : null;
    });
  }

  return {
    group,
    update(dt, eye) {
      time += dt;
      nextLook -= dt;
      if (nextLook <= 0) { findHomes(eye); nextLook = LOOK_AROUND_SECONDS; }
      schools.forEach(({ mesh, swim }, i) => {
        mesh.visible = homes[i] !== null;
        if (homes[i]) swim(time, homes[i], eye);
      });
    },
  };
}
