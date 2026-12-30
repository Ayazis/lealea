import * as THREE from 'three';

// the not-shiny material nearly everything on the island is made of
export const matte = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
