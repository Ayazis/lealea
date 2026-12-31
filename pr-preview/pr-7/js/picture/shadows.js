// Drawing the shadows is about half of the work for each picture. On a slow
// computer they are drawn once every few pictures; you hardly see the difference.
const ONE_IN = 3; // pictures

export function createShadowSaver(renderer) {
  const { shadowMap } = renderer;
  let picture = 0;
  return {
    start() { shadowMap.autoUpdate = false; },
    // just before each picture
    next() { if (!shadowMap.autoUpdate) shadowMap.needsUpdate = picture++ % ONE_IN === 0; },
  };
}
