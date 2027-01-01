// First-person walking: look, walk, run, jump, and float or dive in deep water.
// A long fall opens your parachute. In the boat you sit low and can only go
// where there is water.
import * as THREE from 'three';
import { clamp } from './noise.js';
import { heightAt, WATER_LEVEL } from './world.js';

const EYE = 1.65;
const WALK = 4.5, RUN = 8, SWIM = 2.4, DIVE = 6, WADE = 3;
const GRAVITY = 22, JUMP = 7.5;
const SWIM_DEPTH = 1.3; // water deeper than this: you float instead of walk
const WADE_DEPTH = 0.25; // water deeper than this slows you down
const BODY_RADIUS = 0.25;
const WORLD_RADIUS = 2600;
const MAX_PITCH = 1.5;
const FLY_SPEED = 30, FLY_CLIMB = 13, FLY_CEILING = 160, FLY_BLEND = 3;
const FLY_ABOVE_GROUND = 0.15;
const SAFE_FROM_TREES = 9; // metres above the ground where you fly over the treetops
const CHUTE_HEIGHT = 8; // falling with more than this below you opens the parachute
const CHUTE_OPENS_AT = 8, CHUTE_FALL = 5, CHUTE_STEER = 9; // metres per second
const WATER_TOUCH = 0.5; // feet lower than this above the sea: you are in the water
const SAIL = 7; // metres per second
const SAIL_DEPTH = 0.4; // the boat needs this much water
const SEAT = 0.25; // metres your feet are under the water line in the boat, so your eyes are low

export class Player {
  // trees: solid trunks { x, z, radius }
  constructor(camera, controls, trees) {
    this.camera = camera;
    this.controls = controls;
    this.trees = trees;
    this.landforms = []; // big things on top of the ground: { pushOut(pos, margin), floorAt(x, z, y) }
    this.pos = new THREE.Vector3(0, 0, 0); // feet position
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
    this.swimming = false;
    this.flying = false;
    this.parachuting = false;
    this.sailing = false;
    this.leaping = false; // see launch
    this.held = false; // see holdAt
    this.bob = 0;
    camera.rotation.order = 'YXZ';
  }

  // the height you can stand on at this spot
  groundAt(x, z, y) {
    return this.landforms.reduce((ground, landform) => Math.max(ground, landform.floorAt(x, z, y)), heightAt(x, z));
  }

  // horizontal speed in metres per second
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }

  // turn right and down by these angles
  look(right, down) {
    this.yaw -= right;
    this.pitch = clamp(this.pitch - down, -MAX_PITCH, MAX_PITCH);
  }

  // wings out or away; returns true when you fly now
  toggleFlying() {
    this.flying = !this.flying;
    this.parachuting = false;
    this.sailing = false;
    this.vel.set(0, 0, 0);
    if (this.flying) this.onGround = false;
    return this.flying;
  }

  spawnAt(x, z, yaw = 0) {
    this.pos.set(x, heightAt(x, z), z);
    this.vel.set(0, 0, 0);
    this.parachuting = false;
    this.sailing = false;
    this.yaw = yaw;
  }

  // sit down in the boat that floats here
  board(x, z) {
    this.pos.set(x, WATER_LEVEL - SEAT, z);
    this.vel.set(0, 0, 0);
    this.flying = this.parachuting = this.swimming = this.onGround = false;
    this.sailing = true;
  }

  save() {
    const { x, y, z } = this.pos;
    return { x, y, z, yaw: this.yaw, sailing: this.sailing };
  }

  load({ x, y, z, yaw, sailing }) {
    this.spawnAt(x, z, yaw);
    this.pos.y = Math.max(y, this.pos.y); // never under the ground, also if the land has changed
    if (sailing && heightAt(x, z) < WATER_LEVEL - SAIL_DEPTH) this.board(x, z);
  }

  // up you go, for example from a diving board
  launch(forward, up) {
    this.vel.set(-Math.sin(this.yaw) * forward, up, -Math.cos(this.yaw) * forward);
    this.onGround = false;
    this.leaping = true;
  }

  // Someone else (the palm climber) puts you here; no walking or falling this frame.
  holdAt(x, y, z) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    this.held = true;
  }

  update(dt) {
    if (this.held) {
      this.held = false;
      this.onGround = false;
      this.parachuting = false;
      this.#moveCamera(dt);
      return;
    }
    if (this.flying) {
      this.#fly(dt);
      return;
    }
    if (this.sailing) {
      this.#sail(dt);
      return;
    }
    const waterDepth = WATER_LEVEL - heightAt(this.pos.x, this.pos.z);
    // high above the sea you fall; you only swim once you reach the water
    this.swimming = waterDepth > SWIM_DEPTH && this.pos.y < WATER_LEVEL + WATER_TOUCH;

    this.#steer(dt, this.#topSpeed(waterDepth));
    if (this.swimming) this.#floatOrDive(dt);
    else this.#fallOrJump(dt);
    this.pos.addScaledVector(this.vel, dt);

    this.#slideAroundTrees();
    this.#stayOutOfRocks();
    this.#stayOnGround();
    this.#stayInWorld();
    if (this.onGround || this.swimming) this.parachuting = false;
    this.#moveCamera(dt);
  }

  // sailing: like walking, but slow to turn and never onto the sand
  #sail(dt) {
    this.swimming = this.onGround = false;
    this.#steer(dt, SAIL);
    const { x, z } = this.pos;
    this.pos.addScaledVector(this.vel, dt);
    if (heightAt(this.pos.x, this.pos.z) > WATER_LEVEL - SAIL_DEPTH) {
      this.pos.x = x;
      this.pos.z = z;
      this.vel.set(0, 0, 0);
    }
    this.pos.y = WATER_LEVEL - SEAT + Math.sin(performance.now() * 0.0017) * 0.04;
    this.#stayInWorld();
    this.#moveCamera(dt);
  }

  // flying: swim through the air in the direction you look
  #fly(dt) {
    const { forward, side, up, down } = this.controls;
    const cosPitch = Math.cos(this.pitch);
    const look = new THREE.Vector3(-Math.sin(this.yaw) * cosPitch, Math.sin(this.pitch), -Math.cos(this.yaw) * cosPitch);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = look.multiplyScalar(forward).addScaledVector(right, side).clampLength(0, 1).multiplyScalar(FLY_SPEED);
    wish.y += ((up ? 1 : 0) - (down ? 1 : 0)) * FLY_CLIMB;
    this.vel.lerp(wish, Math.min(1, FLY_BLEND * dt));
    const before = this.pos.y;
    this.pos.addScaledVector(this.vel, dt);
    this.swimming = false;
    this.#stayOutOfRocks();

    const ground = Math.max(this.groundAt(this.pos.x, this.pos.z, this.pos.y), WATER_LEVEL);
    if (this.pos.y - ground < SAFE_FROM_TREES) this.#slideAroundTrees();
    if (this.pos.y <= ground + FLY_ABOVE_GROUND) {
      this.pos.y = ground + FLY_ABOVE_GROUND;
      if (down) this.flying = false; // pushing down on the ground: you land
    }
    // (from a mountain top you may glide down, but not fly higher)
    this.pos.y = Math.min(this.pos.y, Math.max(FLY_CEILING, before));
    this.onGround = false;
    this.#stayInWorld();
    this.#moveCamera(dt);
  }

  #topSpeed(waterDepth) {
    if (this.parachuting) return CHUTE_STEER;
    if (this.swimming) return this.#isUnderWater() ? DIVE : SWIM;
    if (waterDepth > WADE_DEPTH && this.pos.y < WATER_LEVEL) return WADE; // (not on a jetty)
    return this.controls.run ? RUN : WALK;
  }

  #steer(dt, topSpeed) {
    const dir = new THREE.Vector3(this.controls.side, 0, -this.controls.forward);
    // clamped, not normalised: a half-pushed stick walks slowly
    if (dir.lengthSq() > 0) dir.clampLength(0, 1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw);
    // smooth acceleration so it doesn't feel robotic
    const accel = this.onGround || this.swimming ? 12 : 3;
    if (this.onGround || this.swimming) this.leaping = false;
    // (thrown up by a diving board you keep your speed, or you would fall back on it)
    const blend = this.leaping && dir.lengthSq() === 0 ? 0 : Math.min(1, accel * dt);
    this.vel.x += (dir.x * topSpeed - this.vel.x) * blend;
    this.vel.z += (dir.z * topSpeed - this.vel.z) * blend;
  }

  #floatOrDive(dt) {
    const surface = WATER_LEVEL - SWIM_DEPTH + 0.15 + Math.sin(performance.now() * 0.002) * 0.08;
    const rise = this.#wantedRise();
    if (rise === null) {
      // bob on the waves
      this.vel.y += (surface - this.pos.y) * 6 * dt - this.vel.y * 3 * dt;
    } else {
      this.vel.y += (rise - this.vel.y) * Math.min(1, 6 * dt);
      if (this.pos.y >= surface && this.vel.y > 0) this.vel.y = 0;
    }
    this.onGround = false;
  }

  // your eyes are below the surface
  #isUnderWater() { return this.pos.y < WATER_LEVEL - EYE; }

  // up/down speed the swimmer wants; null = just float at the surface
  #wantedRise() {
    const { up, down, forward } = this.controls;
    const under = this.#isUnderWater();
    if (up) return DIVE;
    if (down) return -DIVE;
    // swimming while looking down takes you under
    if (forward && (under || this.pitch < -0.35)) return Math.sin(this.pitch) * DIVE * forward;
    return under ? 0.15 : null; // drift up very slowly
  }

  #fallOrJump(dt) {
    this.vel.y -= GRAVITY * dt;
    if (this.onGround && this.controls.up) {
      this.vel.y = JUMP;
      this.onGround = false;
    }
    this.#useParachute();
  }

  #useParachute() {
    const floor = Math.max(this.groundAt(this.pos.x, this.pos.z, this.pos.y), WATER_LEVEL);
    this.parachuting ||= this.vel.y < -CHUTE_OPENS_AT && this.pos.y - floor > CHUTE_HEIGHT;
    if (this.parachuting) this.vel.y = Math.max(this.vel.y, -CHUTE_FALL);
  }

  #slideAroundTrees() {
    for (const tree of this.trees) {
      const dx = this.pos.x - tree.x, dz = this.pos.z - tree.z;
      const min = tree.radius + BODY_RADIUS;
      if (Math.abs(dx) > min || Math.abs(dz) > min || (tree.top && this.pos.y > tree.top.y - 1)) continue; // (you can stand on top of it)
      const distance = Math.hypot(dx, dz);
      if (distance >= min || distance === 0) continue;
      this.pos.x = tree.x + (dx / distance) * min;
      this.pos.z = tree.z + (dz / distance) * min;
    }
  }

  #stayOutOfRocks() {
    for (const landform of this.landforms) landform.pushOut(this.pos, BODY_RADIUS);
  }

  #stayOnGround() {
    const ground = this.groundAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.pos.y <= ground) {
      this.pos.y = ground;
      if (this.vel.y < 0) this.vel.y = 0;
      this.onGround = true;
    } else if (!this.swimming && this.pos.y > ground + 0.05) {
      // walking downhill: stick to the slope instead of flying off small bumps
      if (this.onGround && this.vel.y <= 0 && this.pos.y - ground < 0.5) this.pos.y = ground;
      else this.onGround = false;
    }
  }

  #stayInWorld() {
    const distance = Math.hypot(this.pos.x, this.pos.z);
    if (distance > WORLD_RADIUS) this.pos.multiplyScalar(WORLD_RADIUS / distance);
  }

  // the camera is at eye height, with a little head bob while walking
  #moveCamera(dt) {
    const { speed } = this;
    if (this.onGround && speed > 0.5) this.bob += dt * speed * 1.9;
    const bobY = this.onGround ? Math.sin(this.bob) * 0.045 * Math.min(1, speed / WALK) : 0;
    this.camera.position.set(this.pos.x, this.pos.y + EYE + bobY, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
