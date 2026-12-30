// How the buildings look. Every building is painted into the shared meshes; its
// sign is a flat board on the front.
import * as THREE from 'three';

export const FLOOR = 3.2; // metres per floor
const GLASS = '#7fb2d4', FRAME = '#f4f1ea', ROOF = '#5a4a44', DOOR = '#5b3a26';
const ROOF_HEIGHT = 3;

export function signBoard(text, width, color = '#1d5a72') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 76px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4, canvas.width - 30);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 8), new THREE.MeshBasicMaterial({ map: texture }));
}

// rows of windows along the front and back; some of them light up at night
function windows({ paint, lit }, { kind, x, z, w, d, floors, face }) {
  const count = Math.max(1, Math.floor((w - 1) / 3));
  for (let floor = 0; floor < floors; floor++) {
    for (let i = 0; i < count; i++) {
      for (const side of [-1, 1]) {
        const wx = x + (i - (count - 1) / 2) * 3;
        // the door is here, or the big shop window
        if (floor === 0 && side === face && (kind === 'shop' || Math.abs(wx - x) < 2)) continue;
        const wz = z + side * (d / 2);
        const glass = (floor * 7 + i * 3 + side + Math.round(x)) % 3 === 0 ? paint : lit;
        paint.box(1.7, 1.7, 0.1, FRAME, wx, floor * FLOOR + 0.9, wz);
        glass.box(1.4, 1.4, 0.16, GLASS, wx, floor * FLOOR + 1.05, wz);
      }
    }
  }
}

function door({ paint }, { x, z, d, face }, width = 1.6) {
  paint.box(width, 2.4, 0.3, DOOR, x, 0, z + face * (d / 2));
}

function flatRoof({ paint }, { x, z, w, d, floors }) {
  const top = floors * FLOOR;
  paint.box(w + 0.6, 0.4, d + 0.6, ROOF, x, top, z);
  paint.box(3, 1.6, 3, '#8a8f94', x + w / 4, top + 0.4, z);
  return top + 0.4;
}

function pointedRoof({ paint }, { x, z, w, d, floors }) {
  const top = floors * FLOOR;
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4)
    .scale(w + 0.8, ROOF_HEIGHT, d + 0.8).translate(x, top + ROOF_HEIGHT / 2, z);
  paint.add(roof, ROOF);
  paint.box(0.8, 2, 0.8, '#8a4030', x + w / 4, top + 0.5, z);
  return top + ROOF_HEIGHT * 0.6;
}

function addSign(group, { x, z, w, d, floors, face, sign }, color) {
  const board = signBoard(sign, Math.min(w - 1, 20), color);
  board.position.set(x, floors * FLOOR - 0.2 + board.geometry.parameters.height / 2, z + face * (d / 2 + 0.45));
  board.rotation.y = face > 0 ? 0 : Math.PI;
  group.add(board);
}

// striped awning above the shop window
function awning({ paint }, { x, z, w, d, face }) {
  for (let i = 0; i < w - 1; i++) {
    paint.box(1, 0.2, 1.8, i % 2 ? '#ffffff' : '#e0503c', x - w / 2 + 1 + i, 2.7, z + face * (d / 2 + 0.8));
  }
}

const EXTRAS = {
  shop(brush, building) {
    const { x, z, w, d, face } = building;
    for (const side of [-1, 1]) brush.lit.box(w / 2 - 2.4, 1.9, 0.3, '#bfe4f4', x + side * (w / 4 + 0.4), 0.5, z + face * (d / 2));
    awning(brush, building);
  },
  school({ paint }, { x, z, floors }) {
    // a little clock tower
    paint.box(4, 3, 4, '#f4f1ea', x, floors * FLOOR, z);
    paint.box(2, 2, 0.2, '#2b3a55', x, floors * FLOOR + 0.5, z + 2);
  },
  college({ paint }, { x, z, w, d, face }) {
    const front = z + face * (d / 2 + 2);
    for (let i = -3; i <= 3; i++) paint.box(0.9, 2 * FLOOR, 0.9, '#ffffff', x + i * (w / 14), 0, front);
    paint.box(w / 2 + 2, 0.8, 4, '#ffffff', x, 2 * FLOOR, front - face);
  },
  station({ paint }, { x, z, d, face }) {
    paint.box(3, 3, 0.3, '#ffffff', x, 2 * FLOOR + 2.6, z + face * (d / 2));
  },
};

// paints one building; returns how high its roof is
export function drawBuilding(brush, group, building) {
  const { kind, x, z, w, d, floors, color } = building;
  brush.paint.box(w, floors * FLOOR, d, color, x, 0, z);
  windows(brush, building);
  door(brush, building, kind === 'house' ? 1.3 : 2.2);
  const top = kind === 'house' || kind === 'station' ? pointedRoof(brush, building) : flatRoof(brush, building);
  EXTRAS[kind]?.(brush, building);
  if (building.sign) addSign(group, building, kind === 'spray' ? '#d93d8a' : '#1d5a72');
  return top;
}
