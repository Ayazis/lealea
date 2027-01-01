// Two farms on the mainland, east and west of the city, with a road between them:
// cows to milk, sheep, a corn maze and a tractor. In farms/: layout.js = what
// lies where, model.js and corn.js = how it looks. (The animals: animals/farm-animals.js.)
import * as THREE from 'three';
import { drawBuilding } from './city/buildings.js';
import { createPainter } from './city/painter.js';
import { createPeople, wanderer } from './city/people.js';
import { createCorn, mazeHeart } from './farms/corn.js';
import { FARM_PLANS } from './farms/layout.js';
import { drawBarn, drawFarmSign, drawFence, drawHay, drawRoad, drawScarecrow, drawSilo, drawTractor, drawTrough, drawYard } from './farms/model.js';
import { createSolids } from './solids.js';
import { ROAD } from './world.js';

const SEEN_FROM = 700; // metres
const LIT_AT_NIGHT = 0.8;
const MILK_REACH = 2.8, MILK_FILLS = 45, MILK_AGAIN_AFTER = 20; // seconds
const COB_AGAIN_AFTER = 3;
const FIELD_EDGE = 1.5; // metres next to the field from which you can pick
const TRACTOR_REACH = 3.2;
const HEART_REACH = 3;
const HAY = [{ x: 24, z: -10 }, { x: 26.4, z: -10.4 }, { x: 25.2, z: -12.4 }].map((bale) => ({ ...bale, radius: 1.15, top: 1.35 }));
const TRACTOR = { x: -16, z: -11 };
const FARMERS = [
  { lines: ['Moi {naam}! De koeien zijn vandaag vrolijk!', 'Je mag mijn koeien best melken, hoor. 🥛', 'In de boomgaard hangen rijpe appels! 🍎', 'Toeter maar eens op de tractor! 🚜'] },
  { lines: ['Moi {naam}! Durf jij mijn maïsdoolhof in? 🌽', 'Midden in het doolhof staat iemand op je te wachten...', 'Pas op: mijn schapen kunnen heel goed kletsen!', 'Van maïs groei je als kool!'] },
];
const GREETINGS = ['🐮 Welkom op de boerderij! Boe!', '🌽 Nog een boerderij! Met een doolhof van maïs!'];

const solidBuilding = ({ x, z, w, d }, top) => ({ x, z, w, d, top });
const within = (rect, spot, margin) => Math.abs(spot.x - rect.x) < rect.w / 2 + margin && Math.abs(spot.z - rect.z) < rect.d / 2 + margin;

function drawFarm(group, brush, plan) {
  const heart = mazeHeart(plan.corn);
  drawYard(brush, plan.yard);
  drawBarn(brush, plan.barn);
  drawSilo(brush, plan.silo);
  for (const meadow of plan.meadows) { drawFence(brush, meadow); drawTrough(brush, meadow); }
  drawHay(brush, HAY);
  drawTractor(brush, TRACTOR);
  drawScarecrow(brush, heart);
  drawFarmSign(brush, group, { x: 0, z: 7.5, text: plan.name });
  const roof = drawBuilding(brush, group, { kind: 'house', ...plan.house, floors: 2, face: 1, color: '#b5553c' });
  const { mesh, solids } = createCorn(plan.corn);
  group.add(mesh, brush.paint.mesh());
  return [
    ...solids, ...HAY, solidBuilding(plan.barn, 6.5), solidBuilding(plan.house, roof), { ...plan.silo, top: plan.silo.height + 2 },
    { ...TRACTOR, w: 4.2, d: 2.4, top: 3.1 }, { ...heart, radius: 0.4, top: 2.4 },
  ];
}

function createRoad(scene) {
  const brush = { paint: createPainter() };
  drawRoad(brush, { length: ROAD.halfWidth * 2, width: ROAD.halfDepth * 2 - 4 });
  const road = brush.paint.mesh();
  road.castShadow = false;
  road.position.set(ROAD.x, ROAD.height, ROAD.z);
  scene.add(road);
}

// `pickFruit(kind)` puts fruit in your bag
export function createFarms({ scene, player, cycle, animals, inventory, pickFruit, hud, sound, needs }) {
  createRoad(scene);
  const glow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: '#ffcf6a', emissiveIntensity: 0 });
  const farms = FARM_PLANS.map((plan, number) => {
    const group = new THREE.Group();
    group.position.set(plan.x, plan.height, plan.z);
    scene.add(group);
    const brush = { paint: createPainter(), lit: createPainter() };
    const solids = drawFarm(group, brush, plan).map((solid) => ({ ...solid, x: solid.x + plan.x, z: solid.z + plan.z, top: solid.top + plan.height }));
    group.add(brush.lit.mesh(glow));
    player.landforms.push(createSolids(solids));
    const { yard } = plan;
    const farmer = wanderer({ x1: yard.x - 8, x2: yard.x + 14, z1: yard.z + 7, z2: yard.z + 11 }, { speed: 1.1, size: 1.06, ...FARMERS[number] });
    return { ...plan, group, people: createPeople(group, [farmer]), heart: mazeHeart(plan.corn), visited: false, solved: false };
  });

  const here = (farm) => ({ x: player.pos.x - farm.x, z: player.pos.z - farm.z });
  const onGround = (farm) => !player.flying && Math.abs(player.pos.y - farm.height) < 2;
  const milked = new Map(); // cow -> seconds until there is milk again
  let nextCob = 0;

  const cowNearby = () => animals.list.find((animal) => animal.kind === 'cow' && (animal.common || animal.friend) && !milked.has(animal) && Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z) < MILK_REACH);

  function milk(cow) {
    milked.set(cow, MILK_AGAIN_AFTER);
    needs.add('thirst', MILK_FILLS);
    needs.delight(8);
    sound.say('cow');
    sound.play('drink');
    hud.tell('🥛 Psst, psst, psst... Een glas verse melk! Nu heb je een melksnor!', 4);
  }

  function toot() {
    sound.play('toot');
    needs.delight(6);
    hud.tell('🚜 TOET TOET! De kippen kijken heel verbaasd.', 3);
  }

  function pickCob() {
    nextCob = COB_AGAIN_AFTER;
    pickFruit('corn');
  }

  // everything you can do on a farm; the first one that is possible counts
  function actionHere() {
    const farm = farms.find((each) => each.group.visible && onGround(each) && within({ x: 0, z: 0, w: each.halfWidth * 2, d: each.halfDepth * 2 }, here(each), 2));
    if (!farm) return null;
    const spot = here(farm);
    const cow = cowNearby();
    if (cow) return { text: 'de koe melken 🥛', run: () => milk(cow) };
    if (Math.hypot(spot.x - TRACTOR.x, spot.z - TRACTOR.z) < TRACTOR_REACH) return { text: 'toeteren op de tractor 🚜', run: toot };
    if (nextCob <= 0 && within(farm.corn, spot, FIELD_EDGE)) return { text: 'een maïskolf plukken 🌽', run: pickCob };
    return null;
  }

  function solveMaze(farm) {
    farm.solved = true;
    inventory.addTreasure('🏅');
    needs.delight(60);
    sound.play('fanfare');
    hud.celebrate('🌽 Je hebt het geheime midden van het doolhof gevonden! 🏅');
    hud.speak('🌾 Vogelverschrikker Vera: "Eindelijk bezoek! Ik sta hier al sinds de lente. Hier is een medaille!"', 7);
  }

  function visit(farm, number) {
    farm.visited = true;
    sound.play('fanfare');
    hud.celebrate(GREETINGS[number]);
  }

  return {
    save: () => farms.map(({ visited, solved }) => ({ visited, solved })),
    load(saved) { saved.forEach((data, i) => Object.assign(farms[i], data)); },
    get mazesSolved() { return farms.filter((farm) => farm.solved).length; },
    source: { prompt: () => actionHere()?.text ?? null, act: () => actionHere()?.run() },
    update(dt) {
      glow.emissiveIntensity = cycle.isNight ? LIT_AT_NIGHT : 0;
      nextCob -= dt;
      for (const [cow, seconds] of milked) if (seconds > dt) milked.set(cow, seconds - dt); else milked.delete(cow);
      farms.forEach((farm, number) => {
        const spot = here(farm);
        farm.group.visible = Math.hypot(spot.x, spot.z) < SEEN_FROM;
        if (!farm.group.visible) return;
        farm.people.update(dt, onGround(farm) ? spot : null, spot);
        if (!onGround(farm)) return;
        if (!farm.visited && within({ x: 0, z: 0, w: farm.halfWidth * 2, d: farm.halfDepth * 2 }, spot, 0)) visit(farm, number);
        if (!farm.solved && Math.hypot(spot.x - farm.heart.x, spot.z - farm.heart.z) < HEART_REACH) solveMaze(farm);
      });
    },
  };
}
