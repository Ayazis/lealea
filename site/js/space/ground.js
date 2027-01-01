// The ground of a moon or a planet: a square of land that follows `height(x, z)`.
import * as THREE from 'three';

const SIZE = 260; // metres
const POINTS = 200;

// `paint(x, y, z, color)`: the colour of every spot (only for a material with vertexColors)
export function createGround(height, material, paint = null) {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, POINTS, POINTS).rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(paint ? pos.count * 3 : 0), color = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    if (!paint) continue;
    paint(pos.getX(i), pos.getY(i), pos.getZ(i), color);
    color.toArray(colors, i * 3);
  }
  if (paint) geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, material);
  ground.receiveShadow = true;
  return ground;
}
