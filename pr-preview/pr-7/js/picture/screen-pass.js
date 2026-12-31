// Runs a fragment shader over the whole picture.
import * as THREE from 'three';

const VERTEX = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
// one triangle that is bigger than the screen
const TRIANGLE = new THREE.BufferGeometry()
  .setAttribute('position', new THREE.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
  .setAttribute('uv', new THREE.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
const CAMERA = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export function createScreenPass(fragmentShader, uniforms, extra) {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra,
  });
  const mesh = new THREE.Mesh(TRIANGLE, material);
  mesh.frustumCulled = false;
  return {
    uniforms,
    render(renderer, target) {
      renderer.setRenderTarget(target);
      renderer.render(mesh, CAMERA);
    },
  };
}

export const createPictureBuffer = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
