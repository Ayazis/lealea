// Collects many small shapes into one geometry for the leaf material:
// with colours, a place in the leaf picture, sway and bark.
import * as THREE from 'three';
import { SHEET } from './leaf-textures.js';

const WHOLE_CARD = new THREE.Vector2();

export class ShapeCollector {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.uvs = [];
    this.leafy = [];
    this.indices = [];
  }

  // `color` and `sway`: a value, or a function of the point (x, y, z, out for the colour);
  // `sheet`: which part of the leaf picture; `outward`: normals point away from this spot
  add(geometry, { color, sheet = SHEET.solid, sway = 0, bark = 0, outward = null }) {
    const { position, normal, uv } = geometry.attributes;
    const base = this.positions.length / 3;
    const scratch = new THREE.Color(), direction = new THREE.Vector3();
    for (let k = 0; k < position.count; k++) {
      const x = position.getX(k), y = position.getY(k), z = position.getZ(k);
      this.positions.push(x, y, z);
      if (outward) direction.set(x, y, z).sub(outward).normalize();
      else direction.fromBufferAttribute(normal, k);
      this.normals.push(direction.x, direction.y, direction.z);
      const { r, g, b } = typeof color === 'function' ? color(x, y, z, scratch) : color;
      this.colors.push(r, g, b);
      const spot = uv ? WHOLE_CARD.fromBufferAttribute(uv, k) : WHOLE_CARD.set(0, 0);
      this.uvs.push(sheet.x + spot.x * sheet.width, sheet.y + spot.y * sheet.height);
      this.leafy.push(typeof sway === 'function' ? sway(x, y, z) : sway, bark);
    }
    const order = geometry.index?.array ?? Array.from({ length: position.count }, (_, k) => k);
    for (const k of order) this.indices.push(base + k);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    const attribute = (name, values, size) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
    attribute('position', this.positions, 3);
    attribute('normal', this.normals, 3);
    attribute('color', this.colors, 3);
    attribute('uv', this.uvs, 2);
    attribute('leafy', this.leafy, 2);
    geometry.setIndex(this.indices);
    return geometry;
  }
}
