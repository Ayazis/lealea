// What you can do at the doors: an ice cream, a bun, sport, spraying paint...
import * as THREE from 'three';
import { rand } from '../noise.js';
import { BUILDINGS, SPRAY_WALL } from './layout.js';

const REACH = 3.5;
const AGAIN_AFTER = 20; // seconds
const MAX_SPLASHES = 60;
const PAINTS = ['#ff3d7f', '#ffd21e', '#2bc4ff', '#57d65a', '#a85cf0', '#ff8a1e'];

function splashTexture(color) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  const dot = (x, y, radius) => { ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); };
  dot(64, 64, 30);
  for (let i = 0; i < 26; i++) {
    const angle = rand(0, Math.PI * 2), far = rand(22, 56);
    dot(64 + Math.cos(angle) * far, 64 + Math.sin(angle) * far, rand(3, 12) * (1 - far / 80));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// each new splash lies a hair in front of the older ones
function createSprayWall(group) {
  const splashes = [];
  const textures = PAINTS.map(splashTexture);
  let count = 0;
  return function spray() {
    const size = rand(1.2, 2.4);
    const material = new THREE.MeshBasicMaterial({ map: textures[count % textures.length], transparent: true, depthWrite: false });
    const splash = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
    const { x, z, width, height } = SPRAY_WALL;
    splash.position.set(x + rand(-width / 2 + 1.2, width / 2 - 1.2), rand(1.2, height - 0.9), z + 0.22 + (count % MAX_SPLASHES) * 0.0005);
    splash.renderOrder = ++count;
    group.add(splash);
    splashes.push(splash);
    if (splashes.length > MAX_SPLASHES) group.remove(splashes.shift());
  };
}

// what you get at Mc Smikkel: every time something else, and then a surprise
const MENU = [
  { says: '🍔 Een Smikkelburger met kaas! Hap, slik, weg!', eat: ({ tummy }) => tummy.snack(50) },
  { says: '🍟 Frietjes met mayo! Lekker knapperig!', eat: ({ tummy }) => tummy.snack(35) },
  { says: '🥤 Een aardbeienmilkshake! Slurrrrp!', eat: ({ needs }) => needs.add('thirst', 50) },
  { says: '🍗 Kipstukjes met zoete saus! Mmm!', eat: ({ tummy }) => tummy.snack(35) },
  { says: '🎁 Een Smikkelbox! Er zit een speeltje in: een springende kikker! 🐸', eat: ({ tummy, needs }) => { tummy.snack(40); needs.delight(40); } },
];

export function createTreats({ group, hud, sound, needs, tummy }) {
  const spray = createSprayWall(group);
  let diploma = false;
  let burgers = 0; // times you ordered something at Mc Smikkel

  const TREATS = {
    bakery: { prompt: 'een warm broodje halen 🥐', sound: 'eat', act: () => tummy.snack(35), says: '🥐 Mmm, nog warm!' },
    burger: {
      prompt: 'iets lekkers bestellen bij Mc Smikkel 🍔',
      sound: 'eat',
      again: 4,
      act: () => MENU[burgers % MENU.length].eat({ tummy, needs }),
      says: () => MENU[burgers++ % MENU.length].says,
    },
    icecream: { prompt: 'een ijsje halen 🍦', sound: 'eat', act: () => { needs.delight(20); tummy.snack(10); }, says: () => `🍦 ${['Aardbei', 'Chocola', 'Smurfen', 'Mango', 'Kauwgom'][Math.floor(rand(0, 5))]}! Lekker!` },
    market: { prompt: 'een pakje sap halen 🧃', sound: 'drink', act: () => needs.add('thirst', 40), says: '🧃 Slurp! Dat is lekker fris.' },
    toys: { prompt: 'met het speelgoed spelen 🧸', sound: 'magic', act: () => needs.delight(30), says: '🧸 De teddybeer knipoogde naar je!' },
    gym: { prompt: 'even sporten 💪', sound: 'build', act: () => needs.delight(20), says: '💪 Een, twee, drie... wat ben jij sterk!' },
    school: { prompt: 'aan de schoolbel trekken 🔔', sound: 'bell', act: () => needs.delight(10), says: '🔔 TRING! Alle kinderen mogen buitenspelen!' },
    college: {
      prompt: 'een examen doen 🎓',
      sound: 'fanfare',
      act: () => needs.delight(25),
      says: () => (diploma ? '🎓 Nog een diploma! Professor!' : ((diploma = true), '🎓 Geslaagd! Je hebt een diploma in Eilandkunde!')),
    },
    spray: { prompt: 'verf op de muur spuiten 🎨', sound: 'whoosh', act: spray, says: null, again: 0 },
  };

  const doors = BUILDINGS.filter((building) => building.treat).map((building) => ({
    ...TREATS[building.treat],
    x: building.treat === 'spray' ? SPRAY_WALL.x : building.x,
    z: building.treat === 'spray' ? SPRAY_WALL.z + 2 : building.z + building.face * (building.d / 2 + 1.5),
    reach: building.treat === 'spray' ? SPRAY_WALL.width / 2 : REACH,
    wait: 0,
  }));

  function use(door) {
    if (door.wait > 0) {
      hud.tell('Even wachten, straks mag het weer! 😊', 2);
      return;
    }
    door.wait = door.again ?? AGAIN_AFTER;
    door.act();
    sound.play(door.sound);
    const words = typeof door.says === 'function' ? door.says() : door.says;
    if (words) hud.tell(words, 3.5);
  }

  return {
    // the door (or wall) you stand at: { prompt, use }, or null
    at(you) {
      const door = doors.find((d) => Math.abs(you.x - d.x) < d.reach && Math.abs(you.z - d.z) < REACH);
      return door ? { prompt: door.prompt, use: () => use(door) } : null;
    },
    update(dt) { for (const door of doors) door.wait -= dt; },
  };
}
