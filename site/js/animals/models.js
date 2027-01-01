// What the animals look like. Each function returns the `body` to put in the
// scene, plus the parts that move: `legs`, `wings` or `tail`. They look towards +x.
import { cow, sheep } from './models/farm.js';
import { monkey, pig, snail, unicorn } from './models/forest.js';
import { bat, butterfly, firefly, flamingo, gull } from './models/birds.js';
import { crab, dolphin, frog, seal, turtle } from './models/water.js';

export { cow, sheep } from './models/farm.js';
export { chicken, monkey, pig, snail, unicorn } from './models/forest.js';
export { bat, butterfly, firefly, flamingo, gull, parrot } from './models/birds.js';
export { crab, dolphin, fish, frog, octopus, seal, seaTurtle, smallFish, turtle } from './models/water.js';

// Every animal is sculpted once, the first time it is needed. This does it for all of
// them before the game starts, one by one, so the loading screen keeps moving.
export async function sculptAll(breathe) {
  for (const make of [monkey, pig, snail, unicorn, butterfly, firefly, flamingo, gull, bat, crab, dolphin, frog, seal, turtle, cow, sheep]) {
    make('#ffffff');
    await breathe();
  }
}
