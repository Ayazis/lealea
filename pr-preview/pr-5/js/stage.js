// The renderer, the scene and the camera, kept the same size as the window.
import * as THREE from 'three';
import { IS_TOUCH } from './device.js';

const VIEW_ANGLE = 70;
const TALL_VIEW_ANGLE = 85; // a tall phone screen needs a wider view, or you only see a narrow strip

function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.75;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function createStage(parent) {
  const renderer = createRenderer();
  parent.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(VIEW_ANGLE, 1, 0.1, 5000);
  scene.add(camera); // so things held by the camera (your hands) are drawn

  function fitWindow() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? TALL_VIEW_ANGLE : VIEW_ANGLE;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
  fitWindow();
  addEventListener('resize', fitWindow);

  return { renderer, scene, camera };
}
