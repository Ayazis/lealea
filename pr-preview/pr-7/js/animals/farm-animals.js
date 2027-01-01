// The animals of the two farms on the mainland: cows and sheep in the meadows,
// pigs and chickens in the yard. The farmer knows a few of them by name.
import { FARM_PLANS } from '../farms/layout.js';
import { rand } from '../noise.js';
import { chicken, cow, pig, sheep } from './models.js';

const FROM_FENCE = 7; // they stroll about 5 metres around their home
const HERD = { cow: 6, sheep: 7 };
const PIGS = 2, CHICKENS = 5;
const KINDS = { cow: { model: cow, voice: 'cow', speed: 1.7, tall: 1.95, range: 170 }, sheep: { model: sheep, voice: 'sheep', speed: 2.2 } };
const FRIENDS = [ // for each farm, one of each kind
  { cow: { name: 'Koe Klara', hello: 'Boeoeoe! Wil je een glaasje melk, {naam}?' }, sheep: { name: 'Schaap Wolletje', hello: 'Bèèè! Voel eens hoe zacht ik ben!' } },
  { cow: { name: 'Koe Bella', hello: 'Boe! Ik ben al twee keer verdwaald in de maïs!' }, sheep: { name: 'Schaap Krulletje', hello: 'Bèèè! Ik was net bij de kapper!' } },
];

const spotIn = (farm, { x, z, w, d }, edge) => ({ x: farm.x + x + rand(edge - w / 2, w / 2 - edge), z: farm.z + z + rand(edge - d / 2, d / 2 - edge) });

export function addFarmAnimals(add) {
  FARM_PLANS.forEach((farm, number) => {
    for (const meadow of farm.meadows) {
      const { model, ...options } = KINDS[meadow.animals];
      for (let i = 0; i < HERD[meadow.animals]; i++) {
        const friend = i === 0 ? FRIENDS[number][meadow.animals] : {};
        add('walker', model(), spotIn(farm, meadow, FROM_FENCE), { ...options, ...friend, species: meadow.animals, kind: meadow.animals });
      }
    }
    for (let i = 0; i < PIGS; i++) add('walker', pig(), spotIn(farm, farm.yard, 9), { species: 'pig', voice: 'pig', speed: 3 });
    for (let i = 0; i < CHICKENS; i++) add('chicken', chicken(), spotIn(farm, farm.yard, 5), { voice: 'chicken', speed: 5.2, size: 1.1 });
  });
}
