// The city on the mainland: streets, buildings, traffic and people. Walk into a
// shop door, or hop on the bus or the train. In city/: layout.js = what stands
// where, buildings.js, streets.js and vehicles.js = how it looks, traffic.js and
// people.js = what moves, treats.js = what you can do at a door.
import * as THREE from 'three';
import { drawBuilding } from './city/buildings.js';
import { BUILDINGS, SPRAY_WALL, TRACK_Z } from './city/layout.js';
import { createPainter } from './city/painter.js';
import { createPeople } from './city/people.js';
import { drawStreets } from './city/streets.js';
import { createTraffic, isBeside } from './city/traffic.js';
import { createTreats } from './city/treats.js';
import { SEAT_HEIGHT } from './city/vehicles.js';
import { CITY, inCity } from './world.js';

const SEEN_FROM = 900; // metres; further away the haze hides the city anyway
const ON_FOOT = 3; // metres above the street in which people and cars notice you
const STEP_OUT = 4;
const LIT_AT_NIGHT = 0.8;

// solid boxes: you walk around them, and you can land on their roofs
function createWalls(boxes) {
  const inside = (box, x, z, margin) => x > box.x1 - margin && x < box.x2 + margin && z > box.z1 - margin && z < box.z2 + margin;
  return {
    floorAt: (x, z, y) => boxes.reduce((floor, box) => (inside(box, x, z, 0) && y > box.top - 1.5 ? Math.max(floor, box.top) : floor), -Infinity),
    pushOut(pos, margin) {
      for (const box of boxes) {
        if (pos.y > box.top - 1.5 || !inside(box, pos.x, pos.z, margin)) continue;
        const ways = [
          { axis: 'x', to: box.x1 - margin }, { axis: 'x', to: box.x2 + margin },
          { axis: 'z', to: box.z1 - margin }, { axis: 'z', to: box.z2 + margin },
        ];
        const way = ways.reduce((best, other) => (Math.abs(pos[other.axis] - other.to) < Math.abs(pos[best.axis] - best.to) ? other : best));
        pos[way.axis] = way.to;
      }
    },
  };
}

const worldBox = (x, z, w, d, height) => ({
  x1: CITY.x + x - w / 2, x2: CITY.x + x + w / 2, z1: CITY.z + z - d / 2, z2: CITY.z + z + d / 2, top: CITY.height + height,
});

// cars are solid too: seen from the car itself it is a simple box
function createCarWalls(vehicles) {
  return {
    floorAt: () => -Infinity,
    pushOut(pos, margin) {
      for (const v of vehicles) {
        const x = pos.x - CITY.x - v.x, z = pos.z - CITY.z - v.z;
        if (pos.y > CITY.height + v.height) continue;
        const along = x * v.dx + z * v.dz, beside = x * -v.dz + z * v.dx;
        const halfLength = v.length / 2 + margin, halfWidth = v.width / 2 + margin;
        if (Math.abs(along) >= halfLength || Math.abs(beside) >= halfWidth) continue;
        const push = (Math.sign(beside) || 1) * halfWidth - beside;
        pos.x += -v.dz * push;
        pos.z += v.dx * push;
      }
    },
  };
}

export function createCity({ scene, player, cycle, hud, sound, needs, tummy }) {
  const group = new THREE.Group();
  group.position.set(CITY.x, CITY.height, CITY.z);
  scene.add(group);

  // `lit` holds the windows and lamps that glow at night
  const glow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#ffcf6a', emissiveIntensity: 0 });
  const brush = { paint: createPainter(), lit: createPainter() };
  drawStreets(brush);
  const boxes = BUILDINGS.map((building) => {
    const height = drawBuilding(brush, group, building);
    return worldBox(building.x, building.z, building.w, building.d, height);
  });
  boxes.push(worldBox(SPRAY_WALL.x, SPRAY_WALL.z, SPRAY_WALL.width, 0.4, SPRAY_WALL.height));
  group.add(brush.paint.mesh(), brush.lit.mesh(glow));

  const traffic = createTraffic(group, sound);
  const people = createPeople(group);
  const treats = createTreats({ group, hud, sound, needs, tummy });
  player.landforms.push(createWalls(boxes), createCarWalls(traffic.vehicles));

  let riding = null; // the bus or train you sit in
  let welcomed = false;

  const here = () => ({ x: player.pos.x - CITY.x, z: player.pos.z - CITY.z });
  const onFoot = () => !riding && !player.flying && Math.abs(player.pos.y - CITY.height) < ON_FOOT;

  function rideNearby() {
    const { x, z } = here();
    return onFoot() ? traffic.vehicles.find((v) => v.ride && isBeside(v, x, z)) : undefined;
  }

  function getIn(v) {
    riding = v;
    player.yaw = Math.atan2(-v.dx, -v.dz); // look where it drives
    player.pitch = 0;
    sound.play('chime');
    needs.delight(15);
    hud.tell(`${v.ride.icon} Instappen! Kijk maar lekker rond. Druk op E om uit te stappen.`, 4);
  }

  // step out onto the pavement, or onto the platform side of the track
  function getOut() {
    const { x, z, dx, dz } = riding;
    const train = z === TRACK_Z;
    const spot = train ? { x, z: z - STEP_OUT } : { x: x - dz * STEP_OUT, z: z + dx * STEP_OUT };
    riding = null;
    player.spawnAt(CITY.x + spot.x, CITY.z + spot.z, player.yaw);
  }

  const treatNearby = () => (onFoot() ? treats.at(here()) : null);

  // keep you in your seat, turning along with the bend
  function carry(headingBefore) {
    player.yaw += riding.heading - headingBefore;
    player.holdAt(CITY.x + riding.x, CITY.height + SEAT_HEIGHT, CITY.z + riding.z);
  }

  return {
    get riding() { return riding !== null; },
    letGo() { riding = null; },
    // E: get in or out, or use a door
    source: {
      prompt() {
        if (riding) return 'uitstappen 🚏';
        const v = rideNearby();
        if (v) return `in ${v.ride.name} stappen ${v.ride.icon}`;
        return treatNearby()?.prompt ?? null;
      },
      act() {
        if (riding) { getOut(); return; }
        const v = rideNearby();
        if (v) getIn(v);
        else treatNearby()?.use();
      },
    },
    update(dt) {
      group.visible = Math.hypot(player.pos.x - CITY.x, player.pos.z - CITY.z) < SEEN_FROM;
      if (!group.visible) return;
      glow.emissiveIntensity = cycle.isNight ? LIT_AT_NIGHT : 0;
      const you = onFoot() ? here() : null;
      const headingBefore = riding?.heading;
      traffic.update(dt, you);
      people.update(dt, you);
      treats.update(dt);
      if (riding) carry(headingBefore);
      if (!welcomed && inCity(player.pos.x, player.pos.z)) {
        welcomed = true;
        sound.play('fanfare');
        hud.celebrate('🏙️ Welkom in de stad!');
      }
    },
  };
}
