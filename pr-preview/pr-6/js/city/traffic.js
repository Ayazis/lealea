// Who drives where. Everything waits politely for you: nothing ever runs you over.
import { STREETS_X, STREETS_Z, TRACK_Z } from './layout.js';
import { busModel, carModel, stopSign, trainModel } from './vehicles.js';

const LANE = 2.5; // metres right of the middle of the street (we drive on the right)
const CAR_SPEED = 8, BUS_SPEED = 6, TRAIN_SPEED = 11;
const STOP_SECONDS = 7, STATION_SECONDS = 12;
const TRAIN_END = 130;
const LOOK_AHEAD = 4; // metres of free road a driver wants
const PATIENCE = 4, PUSH_ON = 3; // two drivers waiting for each other: one goes after a while
const HONK_SECONDS = 5;
const BOARD_REACH = 4.5; // metres from the side of the bus or train

// once around a block of streets, always in the right-hand lane
function loopRoute(x1, x2, z1, z2, clockwise) {
  const inset = clockwise ? LANE : -LANE;
  const corners = [
    { x: x1 + inset, z: z1 + inset }, { x: x2 - inset, z: z1 + inset },
    { x: x2 - inset, z: z2 - inset }, { x: x1 + inset, z: z2 - inset },
  ];
  if (!clockwise) corners.reverse();
  const legs = corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length];
    return { from, to, length: Math.hypot(to.x - from.x, to.z - from.z) };
  });
  const length = legs.reduce((sum, leg) => sum + leg.length, 0);
  return {
    length,
    middles: legs.map((leg, i) => legs.slice(0, i).reduce((sum, l) => sum + l.length, leg.length / 2)),
    at(distance) {
      let left = distance % length;
      const leg = legs.find((l) => { if (left <= l.length) return true; left -= l.length; return false; });
      const dx = (leg.to.x - leg.from.x) / leg.length, dz = (leg.to.z - leg.from.z) / leg.length;
      return { x: leg.from.x + dx * left, z: leg.from.z + dz * left, dx, dz };
    },
  };
}

// is (x, z) on the road just in front of this vehicle?
function inTheWay(vehicle, x, z) {
  const ahead = (x - vehicle.x) * vehicle.dx + (z - vehicle.z) * vehicle.dz;
  const beside = (x - vehicle.x) * -vehicle.dz + (z - vehicle.z) * vehicle.dx;
  return ahead > 0 && ahead < vehicle.length / 2 + LOOK_AHEAD && Math.abs(beside) < vehicle.width / 2 + 0.8;
}

// close enough to the side of a vehicle to get in
export function isBeside(vehicle, x, z) {
  const along = (x - vehicle.x) * vehicle.dx + (z - vehicle.z) * vehicle.dz;
  const beside = (x - vehicle.x) * -vehicle.dz + (z - vehicle.z) * vehicle.dx;
  return Math.abs(along) < vehicle.length / 2 + 1 && Math.abs(beside) < vehicle.width / 2 + BOARD_REACH;
}

function vehicle(mesh, { length, width, height, ride = null }) {
  return { mesh, length, width, height, ride, x: 0, z: 0, dx: 1, dz: 0, heading: 0, pause: 0, stuck: 0, pushing: 0, honk: 0 };
}

function place(v, { x, z, dx, dz }) {
  Object.assign(v, { x, z, dx, dz, heading: Math.atan2(-dz, dx) });
  v.mesh.position.set(x, 0, z);
  v.mesh.rotation.y = v.heading;
}

function roadVehicle(mesh, route, size, { start, speed, stops = [] }) {
  const v = vehicle(mesh, size);
  let travelled = start;
  place(v, route.at(travelled));
  v.advance = (dt) => {
    const before = travelled % route.length;
    travelled += speed * dt;
    const after = before + speed * dt;
    const stop = stops.find((s) => before < s && after >= s);
    if (stop !== undefined) v.pause = STOP_SECONDS;
    place(v, route.at(travelled));
  };
  return v;
}

// back and forth over the track, stopping at the station and at both ends
function train() {
  const v = vehicle(trainModel(), { length: 32, width: 3, height: 3.3, ride: { icon: '🚆', name: 'de trein' } });
  let x = -40, direction = 1;
  const face = () => place(v, { x, z: TRACK_Z, dx: direction, dz: 0 });
  face();
  v.advance = (dt) => {
    const before = x;
    x += direction * TRAIN_SPEED * dt;
    if (before * x < 0) v.pause = STATION_SECONDS;
    if (Math.abs(x) >= TRAIN_END) {
      x = direction * TRAIN_END;
      direction = -direction;
      v.pause = STOP_SECONDS;
    }
    face();
  };
  return v;
}

const CAR_COLORS = ['#2b6fd6', '#f2c230', '#3faf5a', '#f4f4f4', '#9a4fc4', '#ff8a1e', '#30c4c0'];

export function createTraffic(group, sound) {
  const [west, middle, east] = STREETS_Z, [north, centre, south] = STREETS_X;
  const blocks = [
    [west, middle, north, centre, false], [middle, east, centre, south, false], [west, east, north, south, false],
    [west, middle, centre, south, true], [middle, east, north, centre, true],
  ];
  const cars = CAR_COLORS.map((color, i) => {
    const [x1, x2, z1, z2, clockwise] = blocks[i % blocks.length];
    return roadVehicle(carModel(color), loopRoute(x1, x2, z1, z2, clockwise), { length: 4.2, width: 2, height: 2 }, { start: i * 67, speed: CAR_SPEED });
  });
  const busRoute = loopRoute(west, east, north, south, true);
  const bus = roadVehicle(busModel(), busRoute, { length: 8, width: 2.6, height: 3.3, ride: { icon: '🚌', name: 'de bus' } }, { start: busRoute.middles[0] - 20, speed: BUS_SPEED, stops: busRoute.middles });
  for (const distance of busRoute.middles) {
    const { x, z, dx, dz } = busRoute.at(distance);
    const sign = stopSign();
    sign.position.set(x - dz * 4, 0, z + dx * 4); // on the pavement, to the right
    group.add(sign);
  }

  const vehicles = [...cars, bus, train()];
  for (const v of vehicles) group.add(v.mesh);

  // `you`: your place in the city, or null when you are not on foot near the ground
  function mustWait(v, dt, you) {
    v.honk -= dt;
    if (you && inTheWay(v, you.x, you.z)) {
      if (v.honk <= 0) {
        sound.play(v.length > 20 ? 'trainHorn' : 'toot');
        v.honk = HONK_SECONDS;
      }
      return true;
    }
    if (you && v.ride && isBeside(v, you.x, you.z)) return true; // waiting for you to get in
    v.pushing -= dt;
    const blocked = v.pushing <= 0 && vehicles.some((other) => other !== v && inTheWay(v, other.x, other.z));
    v.stuck = blocked ? v.stuck + dt : 0;
    if (v.stuck > PATIENCE) v.pushing = PUSH_ON;
    return blocked;
  }

  return {
    vehicles,
    update(dt, you) {
      for (const v of vehicles) {
        if (v.pause > 0) v.pause -= dt;
        else if (!mustWait(v, dt, you)) v.advance(dt);
      }
    },
  };
}
