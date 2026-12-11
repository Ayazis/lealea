// First-person walking: mouse look, WASD, run, jump, and floating in deep water.
import * as THREE from 'three';
import { heightAt, WATER_LEVEL } from './world.js';

const EYE = 1.65;
const WALK = 4.5, RUN = 8, SWIM = 2.4, WADE = 3;
const GRAVITY = 22, JUMP = 7.5;
const SWIM_DEPTH = 1.3; // water deeper than this: you float instead of walk

export class Player {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.pos = new THREE.Vector3(0, 0, 0); // feet position
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
    this.swimming = false;
    this.bob = 0;
    this.keys = new Set();
    camera.rotation.order = 'YXZ';

    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code === 'Space') e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.dom) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch -= e.movementY * 0.0022;
      this.pitch = THREE.MathUtils.clamp(this.pitch, -1.5, 1.5);
    });
  }

  spawnAt(x, z, yaw = 0) {
    this.pos.set(x, heightAt(x, z), z);
    this.vel.set(0, 0, 0);
    this.yaw = yaw;
  }

  update(dt) {
    const k = this.keys;
    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const side = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);

    const ground = heightAt(this.pos.x, this.pos.z);
    const waterDepth = WATER_LEVEL - ground;
    this.swimming = waterDepth > SWIM_DEPTH;
    const wading = !this.swimming && waterDepth > 0.25;

    let speed = this.swimming ? SWIM : wading ? WADE : (k.has('ShiftLeft') || k.has('ShiftRight') ? RUN : WALK);

    const dir = new THREE.Vector3(side, 0, -fwd);
    if (dir.lengthSq() > 0) dir.normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw);
    // smooth acceleration so it doesn't feel robotic
    const accel = this.onGround || this.swimming ? 12 : 3;
    this.vel.x += (dir.x * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (dir.z * speed - this.vel.z) * Math.min(1, accel * dt);

    if (this.swimming) {
      // bob at the surface: feet hang ~1.3 m under the water
      const target = WATER_LEVEL - SWIM_DEPTH + 0.15 + Math.sin(performance.now() * 0.002) * 0.08;
      this.vel.y += (target - this.pos.y) * 6 * dt - this.vel.y * 3 * dt;
      if (k.has('Space')) this.vel.y += 6 * dt; // paddle up a little
      this.onGround = false;
    } else {
      this.vel.y -= GRAVITY * dt;
      if (this.onGround && k.has('Space')) { this.vel.y = JUMP; this.onGround = false; }
    }

    this.pos.addScaledVector(this.vel, dt);

    // stay on top of the ground
    const g = heightAt(this.pos.x, this.pos.z);
    if (this.pos.y <= g) {
      this.pos.y = g;
      if (this.vel.y < 0) this.vel.y = 0;
      this.onGround = true;
    } else if (!this.swimming && this.pos.y > g + 0.05) {
      // walking downhill: stick to the slope instead of flying off small bumps
      if (this.onGround && this.vel.y <= 0 && this.pos.y - g < 0.5) this.pos.y = g;
      else this.onGround = false;
    }

    // keep everyone inside the world
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 1200) this.pos.multiplyScalar(1200 / r);

    // camera with a little head bob while walking
    const moving = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && moving > 0.5) this.bob += dt * moving * 1.9;
    const bobY = this.onGround ? Math.sin(this.bob) * 0.045 * Math.min(1, moving / WALK) : 0;
    this.camera.position.set(this.pos.x, this.pos.y + EYE + bobY, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
