// Finds what is close to a spot without looking at everything in the world:
// things are kept in squares of `size` metres.

// `items`: { x, z }; they may not move
export function createSpotGrid(items, size) {
  const squares = new Map();
  const keyOf = (x, z) => `${Math.floor(x / size)},${Math.floor(z / size)}`;
  for (const item of items) {
    const key = keyOf(item.x, item.z);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(item);
  }
  return {
    // everything within `size` metres of this spot, and some things a bit further away
    around(x, z) {
      const found = [];
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) found.push(...squares.get(keyOf(x + i * size, z + j * size)) ?? []);
      return found;
    },
  };
}
