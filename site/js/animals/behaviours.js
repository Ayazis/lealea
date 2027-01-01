// How each type of animal moves. Every behaviour is called each frame with
// the animal, the time step, the player's position and say(animal, text, seconds).
import * as THREE from 'three';
import { clamp, rand } from '../noise.js';
import { distanceToHeight, heightAt, isBuiltUp, islandAt, MOUNTAIN, pointAt, polarOf } from '../world.js';

const ANY_DEPTH = -30; // "the ground may be this low": the whole sea
const FISH_MAX_GROUND = -0.4; // higher ground than this, and the fish lies on the beach

// ---- shared moves ----------------------------------------------------------

export const distanceTo = (a, p) => Math.hypot(p.x - a.x, p.z - a.z);
const headingTo = (dx, dz) => Math.atan2(-dz, dx);
export const lookAt = (a, p) => { a.heading = headingTo(p.x - a.x, p.z - a.z); };

const fromMountain = (x, z) => Math.hypot(x - MOUNTAIN.x, z - MOUNTAIN.z);
// walking into the giant mountain (walking out of it is fine)
const intoRock = (a, x, z) => fromMountain(x, z) < Math.min(MOUNTAIN.radius, fromMountain(a.x, a.z));

// wild animals stay out of town; a friend may follow you in
const intoTown = (a, x, z) => !a.follows && isBuiltUp(x, z) && !isBuiltUp(a.x, a.z);

// walk towards a point; returns false if the way is blocked (e.g. deep sea)
export function step(a, target, speed, dt, minGround) {
  const dx = target.x - a.x, dz = target.z - a.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.2) return false;
  const stride = Math.min(distance, speed * dt);
  const x = a.x + (dx / distance) * stride, z = a.z + (dz / distance) * stride;
  if (heightAt(x, z) < minGround || intoRock(a, x, z) || intoTown(a, x, z)) return false;
  a.x = x; a.z = z;
  a.heading = headingTo(dx, dz);
  return true;
}

// stroll to random spots around `centre`, with a rest in between
function wander(a, dt, { centre, range, speed, minGround, rest }) {
  if (a.wait > 0) { a.wait -= dt; return false; }
  a.target ??= { x: centre.x + rand(-range, range), z: centre.z + rand(-range, range) };
  const moving = step(a, a.target, speed, dt, minGround);
  if (!moving) { a.target = null; a.wait = rand(...rest); }
  return moving;
}

// run away from the player; if that way is blocked (sea!), try the other turns
function flee(a, p, dt, { turns, minGround, maxGround = Infinity }) {
  const away = Math.atan2(a.z - p.z, a.x - p.x);
  return turns.some((turn) => {
    const target = { x: a.x + Math.cos(away + turn) * 3, z: a.z + Math.sin(away + turn) * 3 };
    return step(a, target, a.speed, dt, minGround) && heightAt(a.x, a.z) < maxGround;
  });
}

function swingLegs(a, moving, dt) {
  if (moving) a.time += dt * 10;
  a.legs.forEach((leg, i) => {
    const swing = moving ? Math.sin(a.time + (i % 3) * 2.1 + (i > 1 ? 1.4 : 0)) * 0.5 : 0;
    leg.rotation[a.sideways ? 'x' : 'z'] = swing;
  });
}

// ---- walker ----------------------------------------------------------------

const FRIEND_DISTANCE = 6; // metres a friend keeps from you

function followPlayer(a, dt, p, minGround) {
  const distance = distanceTo(a, p);
  if (distance > 30) { // lost you: hop over to just behind you
    const x = p.x + rand(-4, 4), z = p.z + rand(-4, 4);
    if (heightAt(x, z) > minGround) { a.x = x; a.z = z; }
  }
  // everyone has their own spot around you, at a polite distance, so they don't pile up
  const spot = { x: p.x + Math.cos(a.slot) * FRIEND_DISTANCE, z: p.z + Math.sin(a.slot) * FRIEND_DISTANCE };
  const speed = distance > 8 ? a.speed * 2.2 : a.speed;
  // a friend that is close enough stays put, so you can walk up to it for a cuddle
  const moving = distance > FRIEND_DISTANCE + 2 && step(a, spot, speed, dt, minGround);
  if (!moving) lookAt(a, p);
  return moving;
}

function moveWalker(a, dt, p) {
  const minGround = a.wet ? -0.8 : 0.25;
  if (a.follows) return followPlayer(a, dt, p, minGround);
  // curious: stand still and look at you
  if (distanceTo(a, p) < 5) { lookAt(a, p); return false; }
  return wander(a, dt, { centre: a.home, range: 5, speed: a.speed * 0.45, minGround, rest: [1, 4] });
}

function walker(a, dt, p) {
  const moving = moveWalker(a, dt, p);
  swingLegs(a, moving, dt);
  const happyHop = a.friend && !moving ? Math.abs(Math.sin(performance.now() * 0.004 + a.home.x)) * 0.06 : 0;
  a.body.position.set(a.x, Math.max(heightAt(a.x, a.z), -0.2) + happyHop, a.z);
  a.body.rotation.y = a.heading + (a.sideways && moving ? Math.PI / 2 : 0);
}

// ---- tree monkey -----------------------------------------------------------

const PERCH = 0.9; // how far up the trunk it sits (1 = the very top)
const CLIMB_METRES_PER_SECOND = 3;
const COME_DOWN_WITHIN = 7; // metres from the palm
const HUG_TRUNK = 0.3; // metres from the middle of the trunk
const CHATTER_CHANCE = 0.15; // per second, while you are near

// Lives up in a palm; climbs down to say hi when you come near, back up when you leave.
// Once it is your friend it walks around with you like the others.
function treeMonkey(a, dt, p, say) {
  if (a.follows) return walker(a, dt, p);
  a.climb ??= 1; // 0 = at the foot of the palm, 1 = in its top
  const near = distanceTo(a.home, p) < COME_DOWN_WITHIN;
  const before = a.climb;
  const rate = (CLIMB_METRES_PER_SECOND * dt) / a.palm.crown.y;
  a.climb = clamp(a.climb + (near ? -rate : rate), 0, 1);
  const trunk = a.palm.trunkAt(a.climb * PERCH);
  a.x = trunk.x + Math.cos(a.side) * HUG_TRUNK;
  a.z = trunk.z + Math.sin(a.side) * HUG_TRUNK;
  const climbing = a.climb !== before;
  swingLegs(a, climbing, dt);
  if (climbing) a.heading = headingTo(trunk.x - a.x, trunk.z - a.z);
  else lookAt(a, p);
  if (near && !climbing && Math.random() < CHATTER_CHANCE * dt) say(a, 'Oe oe aa aa!', 2);
  a.body.position.set(a.x, Math.max(trunk.y - 0.5, heightAt(a.x, a.z)), a.z);
  a.body.rotation.y = a.heading;
  return climbing;
}

// ---- flyer -----------------------------------------------------------------

// a spot on the circle it flies: around home, or close around a friend
function flyerGoal(a, p) {
  const centre = a.follows ? p : a.home;
  const radius = a.follows ? Math.min(a.radius, FRIEND_DISTANCE - 1.5) : a.radius;
  const height = a.follows ? 1.7 : a.height;
  const angle = a.time * a.pace;
  return new THREE.Vector3(
    centre.x + Math.cos(angle) * radius,
    Math.max(heightAt(centre.x, centre.z), 0) + height + Math.sin(a.time * 2) * 0.25,
    centre.z + Math.sin(angle) * radius,
  );
}

function flyer(a, dt, p) {
  a.time += dt;
  const { position, rotation } = a.body;
  const goal = flyerGoal(a, p);
  if (!a.placed) { position.copy(goal); a.placed = true; }
  const before = position.clone();
  position.lerp(goal, Math.min(1, dt * 2.5));
  const move = position.clone().sub(before);
  if (move.lengthSq() > 1e-7) rotation.y = headingTo(move.x, move.z);
  a.x = position.x; a.z = position.z;

  const flap = Math.sin(a.time * a.flap) * 0.8;
  a.wings[0].rotation.x = flap;
  a.wings[1].rotation.x = -flap;
}

// ---- swimmer ---------------------------------------------------------------

// a friend follows you, but stays in water that is deep enough
function followAlongCoast(a, dt, p) {
  const island = islandAt(p.x, p.z);
  const { angle, distance } = polarOf(p.x, p.z, island);
  const edge = distanceToHeight(angle, -2, { from: distance, step: 1, max: island.radius * 2, island });
  const target = pointAt(angle, edge + a.radius, island);
  const blend = Math.min(1, dt * 0.3);
  a.home.x += (target.x - a.home.x) * blend;
  a.home.z += (target.z - a.home.z) * blend;
}

function swimmer(a, dt, p) {
  a.time += dt;
  if (a.follows) followAlongCoast(a, dt, p);
  const angle = a.time * a.pace;
  a.x = a.home.x + Math.cos(angle) * a.radius;
  a.z = a.home.z + Math.sin(angle) * a.radius;
  // every now and then: a big jump out of the water
  const jump = (a.time % 6) / 1.6; // 0..1 = in the air
  const jumping = jump < 1;
  a.body.position.set(a.x, jumping ? Math.sin(jump * Math.PI) * 2.2 - 0.4 : -0.45, a.z);
  a.body.rotation.set(0, -angle - Math.PI / 2, jumping ? Math.cos(jump * Math.PI) * 0.9 : 0, 'YZX');
}

// ---- chicken ---------------------------------------------------------------

function moveChicken(a, dt, p, say) {
  const minGround = 0.4;
  const wasScared = a.scared;
  a.scared = distanceTo(a, p) < 3;
  if (!a.scared) return wander(a, dt, { centre: a, range: 3, speed: 1.2, minGround, rest: [0.5, 3] });
  if (!wasScared && Math.random() < 0.5) say(a, 'TOK TOK TOOOK!', 1.5);
  a.target = null;
  return flee(a, p, dt, { turns: [0, 1.2, -1.2, 2.4, -2.4], minGround });
}

function chicken(a, dt, p, say) {
  swingLegs(a, moveChicken(a, dt, p, say), dt);
  a.body.position.set(a.x, heightAt(a.x, a.z), a.z);
  a.body.rotation.y = a.heading;
}

// ---- fish ------------------------------------------------------------------

function fish(a, dt, p) {
  a.time += dt;
  const scared = distanceTo(a, p) < 2;
  const fled = scared && flee(a, p, dt, { turns: [0, 1.4, -1.4], minGround: ANY_DEPTH, maxGround: FISH_MAX_GROUND });
  if (!fled) {
    const circle = { x: a.home.x + Math.cos(a.time * 0.5) * 2.5, z: a.home.z + Math.sin(a.time * 0.5) * 2.5 };
    step(a, circle, 1.1, dt, ANY_DEPTH);
  }
  // stay in the water
  if (heightAt(a.x, a.z) > FISH_MAX_GROUND) { a.x += (a.home.x - a.x) * dt; a.z += (a.home.z - a.z) * dt; }
  a.tail.rotation.y = Math.sin(a.time * (scared ? 22 : 8)) * 0.5;
  a.body.position.set(a.x, Math.max(-0.3 - a.depth, heightAt(a.x, a.z) + 0.15), a.z);
  a.body.rotation.y = a.heading;
}

export const behaviours = { walker, treeMonkey, flyer, swimmer, chicken, fish };
