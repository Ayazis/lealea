// What floats in the water around you: air bubbles that rise, and tiny specks that drift by.
import * as THREE from 'three';
import { rand } from '../noise.js';
import { createSoftDot } from '../sky/soft-dot.js';
import { WATER_LEVEL } from '../world.js';

const BUBBLES = 90, SPECKS = 260;
const REACH = 7; // metres around you
const RISE_SPEED = 0.8;
const PIXELS = 64;

// a bubble is clear in the middle, bright at the edge, with a glint
function bubblePicture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PIXELS;
  const ctx = canvas.getContext('2d');
  const middle = PIXELS / 2;
  const ball = ctx.createRadialGradient(middle, middle, 0, middle, middle, middle - 2);
  ball.addColorStop(0, 'rgba(255,255,255,.05)');
  ball.addColorStop(0.7, 'rgba(255,255,255,.12)');
  ball.addColorStop(0.92, 'rgba(255,255,255,.9)');
  ball.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = ball;
  ctx.fillRect(0, 0, PIXELS, PIXELS);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(middle * 0.68, middle * 0.62, 6, 4, -0.7, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

// points in a box around you: whoever leaves on one side comes back on the other
function createCloud(count, material) {
  const positions = new Float32Array(count * 3).map(() => rand(-REACH, REACH));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ transparent: true, depthWrite: false, ...material }));
  points.frustumCulled = false;
  const wrap = (value, middle) => middle + ((((value - middle + REACH) % (REACH * 2)) + REACH * 2) % (REACH * 2)) - REACH;
  return {
    points,
    drift(eye, dx, dy, dz) {
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] = wrap(positions[i] + dx, eye.x);
        positions[i + 1] = wrap(positions[i + 1] + dy * (0.6 + (i % 5) * 0.2), eye.y);
        positions[i + 2] = wrap(positions[i + 2] + dz, eye.z);
        if (positions[i + 1] > WATER_LEVEL) positions[i + 1] -= REACH * 2; // bubbles pop at the surface
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}

export function createBubbles() {
  const bubbles = createCloud(BUBBLES, { map: bubblePicture(), color: '#e8fbff', size: 0.085, opacity: 0.85 });
  const specks = createCloud(SPECKS, { map: createSoftDot(), color: '#c8f0e8', size: 0.028, opacity: 0.55 });
  const group = new THREE.Group();
  group.add(bubbles.points, specks.points);
  let time = 0;
  return {
    group,
    update(dt, eye) {
      time += dt;
      bubbles.drift(eye, Math.sin(time * 1.7) * dt * 0.12, dt * RISE_SPEED, Math.cos(time * 1.3) * dt * 0.12);
      specks.drift(eye, dt * 0.09, Math.sin(time * 0.4) * dt * 0.04, dt * 0.05);
    },
  };
}
