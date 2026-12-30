// The slingshot: a forked branch with two elastic bands and a leather pouch.
// Its handle stands upright; (0, 0, 0) is where your hand holds it.
import * as THREE from 'three';
import { matte } from '../materials.js';
import { simplex2 } from '../noise.js';
import { chain, melted, roundStick } from '../shaping/distance.js';
import { surfaceOf } from '../shaping/surface.js';

const FORK_TIP = { x: 0.044, y: 0.135 };
const BAND_REST = 0.05; // metres the pouch hangs behind the fork
const DARK_WOOD = new THREE.Color('#5e3517');
const LIGHT_WOOD = new THREE.Color('#a87443');
const CUT_WOOD = new THREE.Color('#e3bd84');

function paintWood(x, y, z, color) {
  const grain = simplex2(x * 260 + z * 120, y * 22 + z * 40) * 0.5 + 0.5;
  color.lerpColors(DARK_WOOD, LIGHT_WOOD, 0.25 + grain * 0.7);
  if (y > FORK_TIP.y + 0.0045) color.lerp(CUT_WOOD, 0.85); // where the branch was sawn off
}

function createBranch() {
  const prong = (side) => chain([[0, 0.045, 0], [side * 0.031, 0.082, 0], [side * FORK_TIP.x, FORK_TIP.y, 0]], [0.0115, 0.0098, 0.0088], 0.01);
  const knot = roundStick([0.007, 0.052, 0.005], [0.011, 0.056, 0.007], 0.006);
  const branch = melted(0.012, [roundStick([0.002, -0.075, 0], [0, 0.045, 0], 0.0118, 0.0122), prong(-1), prong(1), knot]);
  const bumpy = (x, y, z) => branch(x, y, z) + simplex2(x * 90 + z * 90, y * 30) * 0.0007;
  const geometry = surfaceOf(bumpy, { min: [-0.065, -0.1, -0.025], max: [0.065, 0.155, 0.025], step: 0.0026, colorAt: paintWood });
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
}

// red string, so the bands stay on
function createWinding(side) {
  const winding = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const turn = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0018, 6, 18), matte('#d8262b'));
    turn.position.set(side * (FORK_TIP.x - 0.002 - i * 0.0009), FORK_TIP.y - 0.006 - i * 0.0034, 0);
    turn.rotation.set(Math.PI / 2, side * 0.24, 0);
    winding.add(turn);
  }
  return winding;
}

// the bands and the pouch are 1 long in z, so their scale is how far they are pulled
function createElastic() {
  const elastic = new THREE.Group();
  const POUCH_HALF = 0.013;
  for (const side of [-1, 1]) {
    const line = new THREE.LineCurve3(new THREE.Vector3(side * FORK_TIP.x, 0, 0), new THREE.Vector3(side * POUCH_HALF, -0.012, 1));
    elastic.add(new THREE.Mesh(new THREE.TubeGeometry(line, 1, 0.0028, 7), matte('#e2453a')));
  }
  elastic.position.y = FORK_TIP.y - 0.009;
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), matte('#7b4a2a'));
  pouch.scale.set(0.017, 0.011, 0.004);
  return { elastic, pouch };
}

export function createSlingshot() {
  const sling = new THREE.Group();
  const { elastic, pouch } = createElastic();
  sling.add(createBranch(), createWinding(-1), createWinding(1), elastic, pouch);
  return {
    sling,
    // `kick`: 1 = just shot, fades to 0; the elastic swings to and fro
    swing(kick) {
      const pulled = BAND_REST * (1 - 2.2 * kick * Math.cos((1 - kick) * 14));
      elastic.scale.z = pulled;
      pouch.position.set(0, elastic.position.y - 0.012, pulled);
    },
  };
}
