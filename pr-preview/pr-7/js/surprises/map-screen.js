// The treasure map: a little picture of the island with you on it and an X.
import { heightAt } from '../world.js';
import { smoothstep } from '../noise.js';

const SIZE = 240;
const WINDOW = 210; // metres from the middle of the island to the edge of the map
const REFRESH = 0.2; // seconds between two redraws

function colorAt(height) {
  if (height < 0) {
    const deep = smoothstep(0, -8, height);
    return [79 - 50 * deep, 182 - 80 * deep, 216 - 50 * deep];
  }
  if (height < 1.6) return [240, 220, 168];
  const high = smoothstep(1.6, 20, height);
  return [111 - 55 * high, 160 - 50 * high, 74 - 35 * high];
}

function paintIsland() {
  const base = document.createElement('canvas');
  base.width = base.height = SIZE;
  const ctx = base.getContext('2d');
  const image = ctx.createImageData(SIZE, SIZE);
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      const [r, g, b] = colorAt(heightAt(toWorld(column), toWorld(row)));
      image.data.set([r, g, b, 255], (row * SIZE + column) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return base;
}

const toWorld = (pixel) => (pixel / SIZE - 0.5) * 2 * WINDOW;
const toPixel = (metres) => (metres / (2 * WINDOW) + 0.5) * SIZE;

// `marks()` gives [{ x, z, symbol }] to put on the map; `lands`: { icon, heading } of the
// other lands, for along the edge of the map
export function createMapScreen(element, player, marks, lands) {
  const canvas = element.querySelector('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  let base = null;
  let timer = 0;

  function draw() {
    base ??= paintIsland();
    ctx.drawImage(base, 0, 0);
    ctx.font = '26px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const { x, z, symbol } of marks()) ctx.fillText(symbol, toPixel(x), toPixel(z));
    ctx.font = '20px system-ui';
    for (const { icon, heading } of lands) {
      const across = Math.cos(heading), down = Math.sin(heading), toEdge = (SIZE / 2 - 15) / Math.max(Math.abs(across), Math.abs(down));
      ctx.fillText(icon, SIZE / 2 + across * toEdge, SIZE / 2 + down * toEdge);
    }
    ctx.save();
    ctx.translate(toPixel(player.pos.x), toPixel(player.pos.z));
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#e03a2c';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  return {
    toggle() {
      element.hidden = !element.hidden;
      if (!element.hidden) draw();
    },
    update(dt) {
      timer -= dt;
      if (element.hidden || timer > 0) return;
      timer = REFRESH;
      draw();
    },
  };
}
