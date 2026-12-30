// Fishing from your boat, with a rod you made yourself: cast, wait for the
// float to dip, and pull!
import * as THREE from 'three';
import { rand } from './noise.js';
import { WATER_LEVEL } from './world.js';

const ROD_COST = 2;
const CAST_AHEAD = 4.5; // metres
const WAIT_SECONDS = [3, 7];
const BITE_SECONDS = 4; // generous: easy for small hands
const DRIFTED = 1.5; // metres you may move before the line comes in by itself
const HANDLE = new THREE.Vector3(0.45, -0.55, -0.7); // seen from the camera
const TIP = new THREE.Vector3(0.25, -0.02, -1.4);
const FUN = 10;
// every catch that is not a normal fish is a surprise
const SURPRISES = [
  { say: '🥾 Een oude laars! Die lag daar al heel lang...' },
  { say: '🧦 Een natte sok! Zou dat die van opa zijn?' },
  { say: '✨ Een GOUDEN vis! Die telt voor drie!', fish: 3 },
];
const SURPRISE_CHANCE = 0.25;

function createRod(camera) {
  const along = TIP.clone().sub(HANDLE);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.018, along.length(), 8), new THREE.MeshBasicMaterial({ color: '#6b4522' }));
  rod.position.copy(HANDLE).add(TIP).multiplyScalar(0.5);
  rod.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, along.normalize());
  rod.visible = false;
  camera.add(rod);
  return rod;
}

function createLine(scene) {
  const float = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: '#e8402c' }));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#ffffff' }));
  line.frustumCulled = false;
  float.visible = line.visible = false;
  scene.add(float, line);
  return { float, line };
}

export function createFishing({ scene, camera, player, inventory, tummy, hud, sound, needs }) {
  const rod = createRod(camera);
  const { float, line } = createLine(scene);
  let cast = null; // { x, z, fromX, fromZ, wait, bite }: `bite` counts down while a fish pulls
  let time = 0;

  const biting = () => cast !== null && cast.bite > 0;

  function throwLine() {
    const x = player.pos.x - Math.sin(player.yaw) * CAST_AHEAD, z = player.pos.z - Math.cos(player.yaw) * CAST_AHEAD;
    cast = { x, z, fromX: player.pos.x, fromZ: player.pos.z, wait: rand(...WAIT_SECONDS), bite: 0 };
    sound.play('splash');
    hud.tell('🎣 Sssst... wachten tot de dobber duikt.', 3);
  }

  function land() {
    const surprise = Math.random() < SURPRISE_CHANCE ? SURPRISES[Math.floor(rand(0, SURPRISES.length))] : { say: '🐟 Spetter! Je hebt een vis gevangen!', fish: 1 };
    for (let i = 0; i < (surprise.fish ?? 0); i++) tummy.addFish();
    needs.delight(FUN);
    sound.play('caught');
    hud.tell(surprise.say, 3.5);
  }

  function pull() {
    if (biting()) land();
    cast = null;
  }

  function wait(dt) {
    if (biting()) {
      cast.bite -= dt;
      if (cast.bite > 0) return;
      cast.wait = rand(...WAIT_SECONDS);
      hud.tell('Oei, het visje zwom weg. Nog even wachten...', 2.5);
      return;
    }
    cast.wait -= dt;
    if (cast.wait > 0) return;
    cast.bite = BITE_SECONDS;
    sound.play('splash');
    hud.tell('❗ BEET! Druk op E! 🐟', BITE_SECONDS);
  }

  function drawLine() {
    const dip = biting() ? -0.09 + Math.sin(time * 18) * 0.06 : Math.sin(time * 2) * 0.02;
    float.position.set(cast.x, WATER_LEVEL + 0.1 + dip, cast.z);
    camera.updateMatrixWorld();
    line.geometry.setFromPoints([camera.localToWorld(TIP.clone()), float.position]);
  }

  return {
    // the building button
    makeRod() {
      inventory.useSticks(ROD_COST);
      inventory.giveRod();
      needs.delight(12);
      sound.play('build');
      hud.tell('🎣 Je hebt een vishengel gemaakt! Vissen doe je vanuit je bootje.', 4);
    },
    canMakeRod: () => !inventory.hasRod && inventory.sticks >= ROD_COST,
    cost: `${ROD_COST} 🪵`,
    // E in the boat
    source: {
      prompt() {
        if (!player.sailing || !inventory.hasRod) return null;
        if (!cast) return 'vissen 🎣';
        return biting() ? 'TREKKEN! 🐟' : 'je lijn inhalen';
      },
      act() { if (cast) pull(); else throwLine(); },
    },
    update(dt) {
      time += dt;
      rod.visible = player.sailing && inventory.hasRod;
      if (cast && (!rod.visible || Math.hypot(player.pos.x - cast.fromX, player.pos.z - cast.fromZ) > DRIFTED)) cast = null;
      if (cast) wait(dt);
      float.visible = line.visible = cast !== null;
      if (cast) drawLine();
    },
  };
}
