// What a campfire looks like: a ring of stones, crossed logs and flames.
import * as THREE from 'three';
import { matte } from '../materials.js';

const FLAME_COLORS = ['#ff4a1e', '#ff8a1e', '#ffd23e'];
const SPIT_SLOTS = [-0.28, 0, 0.28]; // where food hangs over the fire

export function createFirePit() {
  const group = new THREE.Group();
  const stoneMaterial = matte('#8a857c');
  for (let i = 0; i < 9; i++) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), stoneMaterial);
    const angle = (i / 9) * Math.PI * 2;
    stone.position.set(Math.cos(angle) * 0.6, 0.06, Math.sin(angle) * 0.6);
    stone.scale.set(1, 0.7, 1);
    stone.castShadow = true;
    group.add(stone);
  }
  const logs = new THREE.Group();
  const logMaterial = matte('#4a3020');
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 6), logMaterial);
    log.rotation.set(0, (i / 4) * Math.PI * 2, 1.15);
    log.position.set(Math.cos((i / 4) * Math.PI * 2) * 0.12, 0.15, Math.sin((i / 4) * Math.PI * 2) * 0.12);
    log.castShadow = true;
    logs.add(log);
  }
  group.add(logs);

  const flames = FLAME_COLORS.map((color, i) => {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.3 - i * 0.07, 0.9 - i * 0.12, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72, toneMapped: false, depthWrite: false }),
    );
    flame.position.y = 0.45 - i * 0.04;
    group.add(flame);
    return flame;
  });
  return {
    group, flames,
    spit: (slot) => new THREE.Vector3(SPIT_SLOTS[slot], 0.62, 0),
    setLit(lit) { for (const flame of flames) flame.visible = lit; },
  };
}

// a bit of food roasting on a stick: starts pink, ends golden brown
export function createRoast(kind) {
  const roast = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5).rotateX(Math.PI / 2), matte('#7a5230'));
  const meat = new THREE.Mesh(
    kind === 'fish' ? new THREE.SphereGeometry(0.1, 10, 8).scale(1.8, 0.7, 0.5) : new THREE.SphereGeometry(0.1, 10, 8).scale(1, 1.3, 1),
    matte('#e8a0a0'),
  );
  roast.add(stick, meat);
  return { object: roast, cook: (done) => meat.material.color.set('#e8a0a0').lerp(new THREE.Color('#9a5a22'), done) };
}
