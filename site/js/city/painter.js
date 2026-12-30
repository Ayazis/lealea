// Glues many coloured shapes into one mesh, so a whole city costs only a few draw calls.
import * as THREE from 'three';

export const solidMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });

export function createPainter() {
  const positions = [], normals = [], colors = [];
  const tint = new THREE.Color();

  function add(geometry, color) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    flat.computeVertexNormals();
    tint.set(color);
    for (const value of flat.attributes.position.array) positions.push(value);
    for (const value of flat.attributes.normal.array) normals.push(value);
    for (let i = 0; i < flat.attributes.position.count; i++) colors.push(tint.r, tint.g, tint.b);
  }

  return {
    add,
    // a box of w x h x d metres; (x, y, z) is the middle of its floor
    box(w, h, d, color, x, y, z) { add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), color); },
    ball(radius, color, x, y, z) { add(new THREE.SphereGeometry(radius, 8, 6).translate(x, y, z), color); },
    // a wheel that rolls along x
    wheel(radius, width, color, x, z) { add(new THREE.CylinderGeometry(radius, radius, width, 10).rotateX(Math.PI / 2).translate(x, radius, z), color); },
    mesh(material = solidMaterial) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    },
  };
}
