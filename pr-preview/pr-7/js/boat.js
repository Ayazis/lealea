// The boat: it lies broken on the beach. Repair it with sticks, then get in and
// sail. In boat/: model.js = how it looks.
import { createBoatModel } from './boat/model.js';
import { heightAt, WATER_LEVEL } from './world.js';

const STICKS_PER_STEP = 3;
const ALONG_BEACH = -14; // metres from where you start
const INLAND = 1.5;
const MOOR_DEPTH = 0.8; // the repaired boat floats where the water is this deep
const REPAIR_REACH = 3.5;
const BOARD_REACH = 4;
const LANDING_REACH = [2, 3, 4, 5, 6]; // metres you can step ashore
const DRY = 0.15;
const AFLOAT = 0.3; // metres of water it needs
const TILT = 0.28; // a broken boat leans over
const TURN_SPEED = 3;
const STEPS = ['De zijkant is weer dicht! 🪵', 'De mast staat weer overeind! 🚩', 'Het zeil hangt!'];

function findMooring(places) {
  let inland = 0;
  let spot = places.beach(ALONG_BEACH, inland);
  while (heightAt(spot.x, spot.z) > WATER_LEVEL - MOOR_DEPTH && inland > -60) {
    inland -= 0.5;
    spot = places.beach(ALONG_BEACH, inland);
  }
  return spot;
}

export function createBoat({ scene, player, places, inventory, hud, sound, needs }) {
  const { group, parts } = createBoatModel();
  scene.add(group);
  const wreck = places.beach(ALONG_BEACH, INLAND);
  const mooring = findMooring(places);
  // the bow points away from the island
  const seaward = Math.atan2(-(mooring.x - wreck.x), -(mooring.z - wreck.z));
  const boat = { x: wreck.x, z: wreck.z, heading: seaward };
  let repairs = 0;
  let time = 0;

  const repaired = () => repairs === parts.length;
  const distance = () => Math.hypot(boat.x - player.pos.x, boat.z - player.pos.z);

  function draw() {
    const y = repaired() ? WATER_LEVEL + Math.sin(time * 1.7) * 0.04 : heightAt(boat.x, boat.z);
    group.position.set(boat.x, y, boat.z);
    group.rotation.set(0, boat.heading, repaired() ? 0 : TILT);
    parts.forEach((part, i) => { part.visible = i < repairs; });
  }

  function launch() {
    Object.assign(boat, { x: mooring.x, z: mooring.z, heading: seaward });
  }

  function repair() {
    if (!inventory.useSticks(STICKS_PER_STEP)) {
      hud.tell(`Je hebt ${STICKS_PER_STEP} takken nodig. Kijk onder de bomen! 🪵`, 4);
      return;
    }
    repairs++;
    sound.play('build');
    needs.delight(12);
    if (!repaired()) {
      hud.tell(`🔧 ${STEPS[repairs - 1]}`, 3);
      return;
    }
    launch();
    sound.play('splash');
    sound.play('fanfare');
    hud.celebrate('⛵ Je bootje is gerepareerd en ligt in het water! Stap maar in!');
  }

  function board() {
    player.board(boat.x, boat.z);
    player.yaw = boat.heading;
    sound.play('splash');
    hud.tell(inventory.hasRod ? '⛵ Varen maar! Druk op E om te vissen.' : '⛵ Varen maar! Met een vishengel (B) kun je ook vissen.', 4);
  }

  // a dry spot close by, looking ahead of you first
  function landingSpot() {
    for (const reach of LANDING_REACH) {
      for (let i = 0; i < 12; i++) {
        const angle = player.yaw + (i / 12) * Math.PI * 2;
        const x = player.pos.x - Math.sin(angle) * reach, z = player.pos.z - Math.cos(angle) * reach;
        if (heightAt(x, z) > DRY) return { x, z };
      }
    }
    return null;
  }

  function follow(dt) {
    boat.x = player.pos.x;
    boat.z = player.pos.z;
    const turn = Math.atan2(Math.sin(player.yaw - boat.heading), Math.cos(player.yaw - boat.heading));
    if (player.speed > 0.5) boat.heading += turn * Math.min(1, TURN_SPEED * dt);
  }

  draw();
  return {
    save: () => ({ repairs, ...boat }),
    load(data) {
      ({ repairs } = data);
      Object.assign(boat, { x: data.x, z: data.z, heading: data.heading });
      // the coast can have changed since you saved: a boat on dry land goes back to your island
      if (repaired() && heightAt(boat.x, boat.z) > WATER_LEVEL - AFLOAT) launch();
      draw();
    },
    // E: repair it, or get in
    source: {
      prompt() {
        if (player.sailing || player.flying) return null;
        if (!repaired()) return distance() < REPAIR_REACH ? `het bootje repareren (${STICKS_PER_STEP} 🪵), stap ${repairs + 1} van ${parts.length}` : null;
        return distance() < BOARD_REACH ? 'in het bootje stappen ⛵' : null;
      },
      act() { if (repaired()) board(); else repair(); },
    },
    // G: step ashore
    playSource: {
      prompt: () => (player.sailing && landingSpot() ? 'uit het bootje stappen' : null),
      act() {
        const spot = landingSpot();
        if (spot) player.spawnAt(spot.x, spot.z, player.yaw);
      },
    },
    update(dt) {
      time += dt;
      if (player.sailing) follow(dt);
      draw();
    },
  };
}
