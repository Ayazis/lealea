// How the giant mountain looks: a steep rock tower with snow on top, resting
// ledges along one side, a rope hanging down and a flag at the summit.
import * as THREE from 'three';
import { textSprite } from '../animals/text-sprite.js';
import { matte } from '../materials.js';
import { fbm, smoothstep } from '../noise.js';

const AROUND = 72;
const UP = 90;
const BUMPS = 0.16; // how rough the rock is, as a share of its width
const SMOOTH_NEAR_ROPE = 0.5; // radians
const FOG_SHARE = 0.3; // less haze than everything else: you see it from far away
const HAZY_FOOT = 90; // metres: the foot fades into the haze like the land around it
const SNOW_FROM = 0.72;
const STONES = 260;

const ROCK = new THREE.Color('#77706a'), DARK_ROCK = new THREE.Color('#57514d');
const FOOT = new THREE.Color('#5f7040'), SNOW = new THREE.Color('#f4f8ff');

function seeThroughHaze(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvUp = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <fog_fragment>', `
        float hazeShare = mix(1.0, ${FOG_SHARE}, smoothstep(0.0, ${HAZY_FOOT.toFixed(1)}, vUp));
        float farHaze = 1.0 - exp(-pow(fogDensity * hazeShare * vFogDepth, 2.0));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, farHaze);`);
  };
  return material;
}

// How far the rock sticks out in direction `angle` at height share t: what you see and what you bump into.
export function rockRadius(radiusAt, ropeAngle, angle, t) {
  const fromRope = Math.abs(Math.atan2(Math.sin(angle - ropeAngle), Math.cos(angle - ropeAngle)));
  const noise = fbm(Math.cos(angle) * 4 + t * 3, Math.sin(angle) * 4 + t * 11, 4);
  const rough = noise * BUMPS * smoothstep(0, SMOOTH_NEAR_ROPE, fromRope) * (1 - smoothstep(0.92, 1, t));
  return { radius: radiusAt(t) * (1 + rough), noise };
}

// `radiusAt(t)`: how wide the mountain is at height share t (0 = foot, 1 = top)
function createRock({ height, radiusAt, ropeAngle }) {
  const geometry = new THREE.CylinderGeometry(1, 1, height, AROUND, UP, true).translate(0, height / 2, 0);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / height;
    const angle = Math.atan2(pos.getZ(i), pos.getX(i));
    const { radius, noise } = rockRadius(radiusAt, ropeAngle, angle, t);
    pos.setX(i, Math.cos(angle) * radius);
    pos.setZ(i, Math.sin(angle) * radius);
    color.copy(ROCK).lerp(DARK_ROCK, smoothstep(-0.2, 0.3, noise));
    color.lerp(FOOT, 1 - smoothstep(0.05, 0.14, t));
    color.lerp(SNOW, smoothstep(SNOW_FROM, SNOW_FROM + 0.08, t + noise * 0.1));
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = seeThroughHaze(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  return new THREE.Mesh(geometry, material);
}

// knobbly stones along the rope, so you see yourself going up
function createStones(ropePoint, ropeAngle) {
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), matte('#ffffff', { flatShading: true }), STONES);
  const colors = ['#8f867c', '#5e5854', '#a39a8c'].map((color) => new THREE.Color(color));
  const knob = new THREE.Object3D();
  for (let i = 0; i < STONES; i++) {
    const aside = Math.sin(i * 12.9) * 3.5;
    knob.position.copy(ropePoint((i + 0.5) / STONES, -0.1));
    knob.position.x -= Math.sin(ropeAngle) * aside;
    knob.position.z += Math.cos(ropeAngle) * aside;
    knob.scale.setScalar(0.6 + Math.abs(Math.sin(i * 7.3)));
    knob.updateMatrix();
    stones.setMatrixAt(i, knob.matrix);
    stones.setColorAt(i, colors[i % colors.length]);
  }
  return stones;
}

export function createMountainModel(shape) {
  const { height, radiusAt, ropeAngle, ledges, ropePoint } = shape;
  const group = new THREE.Group();
  group.add(createRock(shape));

  const summit = new THREE.Mesh(new THREE.CircleGeometry(radiusAt(1), AROUND).rotateX(-Math.PI / 2), seeThroughHaze(matte('#f4f8ff')));
  summit.position.y = height;
  group.add(summit);

  const rope = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => ropePoint(i / 40, 0.25)));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(rope, 200, 0.12, 6), matte('#d9a441', { emissive: '#4a3208' })));

  group.add(createStones(ropePoint, ropeAngle));

  for (const t of ledges) {
    const ledge = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.6, 0.6, 9), matte('#8a827a', { flatShading: true }));
    ledge.position.copy(ropePoint(t, 0.6));
    ledge.position.y -= 0.6;
    const banana = textSprite('🍌', 0.8, false);
    banana.position.copy(ledge.position).add(new THREE.Vector3(1.2, 0.8, 0));
    group.add(ledge, banana);
  }

  // the hook that holds the rope, and a flag
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.13, 8, 16, Math.PI * 1.5), matte('#c9ced6', { metalness: 0.8, roughness: 0.3 }));
  hook.position.copy(ropePoint(1, -0.2));
  hook.position.y += 0.4;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5), matte('#8a5a2b'));
  pole.position.set(0, height + 2.5, 0);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.3, 0.08), matte('#e8402c'));
  flag.position.set(1.25, height + 4.3, 0);
  group.add(hook, pole, flag);
  return group;
}
