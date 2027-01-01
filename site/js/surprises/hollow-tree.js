// A tree with a hole in it, and in the hole a secret: first a treasure map, and
// after that a new job every time. Oehoe the owl keeps your presents.
import { createHollowTreeModel, HOLE } from './hollow-tree-model.js';
import { MISSIONS } from './missions.js';
import { heightAt, ISLAND, pointAt } from '../world.js';

const FROM_START = [28, 75]; // metres from where you start
const HEIGHTS = [2.2, 12];
const ROOM = 3.6; // metres to the nearest tree
const ROOM_FOR_OTHERS = 9;
const REACH = 3.4;
const SOLID = 1.05;
const OWL_SEES = 9; // metres
const FUN = 30;

export function findHollowTreeSpot(start, trees, taken, rng) {
  let best = null;
  for (let tries = 0; tries < 4000; tries++) {
    const spot = pointAt(rng() * Math.PI * 2, Math.sqrt(rng()) * ISLAND.radius);
    const y = heightAt(spot.x, spot.z), distance = Math.hypot(spot.x - start.x, spot.z - start.z);
    if (y < HEIGHTS[0] || y > HEIGHTS[1] || distance < FROM_START[0] || distance > FROM_START[1]) continue;
    if (taken.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < ROOM_FOR_OTHERS)) continue;
    const room = Math.min(...trees.map((tree) => Math.hypot(tree.x - spot.x, tree.z - spot.z)));
    if (!best || room > best.room) best = { ...spot, room };
    if (room > ROOM) break;
  }
  return best ?? pointAt(0, 20);
}

// `chest`: the buried treasure that the map in the tree leads to; `game`: what the jobs look at
export function createHollowTree({ scene, player, solids, spot, chest, inventory, game, hud, sound, needs }) {
  const model = createHollowTreeModel();
  const ground = Math.min(...[0, 1, 2, 3, 4, 5].map((i) => heightAt(spot.x + Math.cos(i) * 0.8, spot.z + Math.sin(i) * 0.8)));
  const facing = Math.atan2(player.pos.z - spot.z, player.pos.x - spot.x); // the hole looks at the beach
  model.group.position.set(spot.x, ground, spot.z);
  model.group.rotation.y = -facing;
  scene.add(model.group);
  solids.push({ x: spot.x, z: spot.z, radius: SOLID });

  let mapTaken = false;
  let number = 0; // the job you have, or get next
  let mission = null; // { before }: the job you are doing now
  let ready = false; // it is done, but you did not fetch your present yet
  let peek = 0, time = 0;

  const distance = () => Math.hypot(spot.x - player.pos.x, spot.z - player.pos.z);
  const near = () => distance() < REACH && player.pos.y < ground + HOLE.y + 1;
  const job = () => MISSIONS[number];

  function giveMap() {
    mapTaken = true;
    chest.reveal();
    hud.speak([
      '🌳 Je voelt in het gat... Er ligt iets!\n🗺️ Een geheime SCHATKAART!',
      '🦉 "Oehoe! Die lag hier al honderd jaar.\nZoek de eikel 🌰 op de kaart! Druk op K om te kijken."',
      '🦉 "En kom later nog eens terug.\nIk heb nog meer geheimen..."',
    ]);
  }

  function giveJob() {
    if (!job()) {
      hud.speak('🦉 "Oehoe! Jij hebt al mijn opdrachten gedaan!\nJij bent de slimste van het eiland. Kusje op je neus!"', 5);
      return;
    }
    mission = { before: job().start(game) };
    hud.speak(['📜 Er ligt een briefje in het gat!', `🦉 Geheime opdracht ${number + 1} van ${MISSIONS.length}:\n\n"${job().note}"`], 5);
  }

  function givePresent() {
    const { gift, giftName } = job();
    inventory.addTreasure(gift);
    needs.delight(FUN);
    hud.celebrate(`${gift} Je krijgt ${giftName}!`);
    ready = false;
    mission = null;
    number++;
  }

  function lookInside() {
    sound.play('magic');
    needs.delight(5);
    if (!mapTaken) giveMap();
    else if (ready) givePresent();
    else if (mission) hud.speak(`🦉 "Oehoe! Weet je het nog?\n${job().note}"`, 5);
    else giveJob();
  }

  function prompt() {
    if (!near() || player.flying) return null;
    if (ready) return 'je cadeau pakken uit de holle boom 🎁';
    return mapTaken ? 'in de holle boom kijken 🦉' : 'in het gat in de boom voelen 👀';
  }

  function checkJob() {
    if (!mission || ready || !job().done(game, mission.before)) return;
    ready = true;
    sound.play('fanfare');
    hud.tell('✅ Geheime opdracht gelukt! Haal je cadeau bij de holle boom. 🦉', 5);
  }

  return {
    spot,
    save: () => ({ mapTaken, number, mission, ready }),
    load(data) {
      ({ mapTaken, number, mission, ready } = data);
      if (mapTaken) chest.reveal();
    },
    get found() { return mapTaken; },
    // what you are doing for the owl, for between the jobs of opa; null = nothing
    get goal() { return ready ? '🦉 Haal je cadeau bij de holle boom' : mission && `📜 ${job().goal}`; },
    source: { prompt, act: lookInside },
    update(dt) {
      time += dt;
      // the owl looks out when you come close, and hides again
      const wanted = distance() < OWL_SEES ? 0.75 + Math.sin(time * 1.3) * 0.25 : 0;
      peek += (wanted - peek) * Math.min(1, dt * 2.5);
      model.peek(peek);
      model.hasNote = !mapTaken || ready || (!mission && Boolean(job()));
      checkJob();
    },
  };
}
