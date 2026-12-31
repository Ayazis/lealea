// Puts shapes together in one geometry. They must all have the same attributes as the first one.
import * as THREE from 'three';

export function mergeShapes(shapes) {
  const merged = new THREE.BufferGeometry();
  for (const [name, { itemSize }] of Object.entries(shapes[0].attributes)) {
    const parts = shapes.map((shape) => shape.attributes[name].array);
    const all = new Float32Array(parts.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of parts) { all.set(part, at); at += part.length; }
    merged.setAttribute(name, new THREE.BufferAttribute(all, itemSize));
  }
  const indices = [];
  let first = 0;
  for (const shape of shapes) {
    for (const index of shape.index.array) indices.push(first + index);
    first += shape.attributes.position.count;
  }
  merged.setIndex(indices);
  return merged;
}
