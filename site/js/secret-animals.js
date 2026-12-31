// Some animals only show up at the right moment. The bats and the fireflies come
// out at night; the unicorn belongs to the rainbow (see rainbow.js).

export function createSecretAnimals(animals, cycle) {
  const firefly = animals.list.find((animal) => animal.secret === 'firefly');
  firefly.appears = () => cycle.night > 0.7;
  for (const animal of animals.list) if (animal.nocturnal) animal.appears = () => cycle.night > 0.35;
}
