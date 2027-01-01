// A saved game as a file, to keep or to take to another computer.

const GAME = 'EilandenWorld';
const BIGGEST = 5e6; // bytes; a real one is much smaller
const LONGEST_NAME = 40;

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isGame = (data) => isObject(data) && Number.isFinite(data.seed) && isObject(data.parts);

export function downloadGame({ name, at, data }) {
  const file = new Blob([JSON.stringify({ game: GAME, name, at, data })], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  const safeName = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  link.download = `eilandenworld-${safeName || 'spel'}-${new Date(at).toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

// { name, at, data }, or null if this is not one of our files
export async function readGame(file) {
  if (file.size > BIGGEST) return null;
  try {
    const content = JSON.parse(await file.text());
    if (!isObject(content) || content.game !== GAME || !isGame(content.data)) return null;
    const { name, at, data } = content;
    return {
      name: String(name ?? 'Spel uit een bestand').slice(0, LONGEST_NAME),
      at: Number.isFinite(at) ? at : Date.now(),
      data: { seed: data.seed, parts: data.parts },
    };
  } catch { return null; }
}
