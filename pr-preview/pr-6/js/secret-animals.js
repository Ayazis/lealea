// Secret animals only show up at the right moment. The fireflies come out at night;
// the unicorn belongs to the rainbow (see rainbow.js).

export function createSecretAnimals(animals, cycle) {
  const firefly = animals.list.find((animal) => animal.secret === 'firefly');
  firefly.appears = () => cycle.night > 0.7;
}
