// Makes each thing only once: ask again with the same words, and you get the same one.
export function remember(make) {
  const made = new Map();
  return (...key) => {
    const name = key.join();
    if (!made.has(name)) made.set(name, make(...key));
    return made.get(name);
  };
}
