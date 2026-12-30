// Records the fixed lines of opa and the parrots with Piper, a speech program
// that runs on your own computer. Run it again after changing a line:
//
//   node tools/make-voices.mjs <python that has piper-tts> <folder with the voices>
//
// Needs ffmpeg, piper-tts 1.9 and the voices named in CAST (rhasspy/piper-voices, CC0).
// Writes site/audio/voices/*.mp3 and site/js/sound/clips.js.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUESTS, THE_END } from '../site/js/story/quests.js';

const [python, voiceFolder] = process.argv.slice(2);
if (!voiceFolder) throw new Error('usage: node tools/make-voices.mjs <python> <voice folder>');

// `pitch` and `tempo`: 1 = as the voice was made
const CAST = {
  opa: { voice: 'nl_NL-pim-medium', pitch: 0.92, tempo: 0.92 },
  parrot: { voice: 'nl_BE-nathalie-medium', pitch: 1, tempo: 1 },
};
const SAMPLE_RATE = 22050; // of the voices above
// the voice would spell these out letter by letter
const SAY_AS = [[/Psst!/g, 'Hé!'], [/Mmm, l/g, 'L'], [/\s*\(klik\)/g, '']];

const fromRoot = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const source = (file) => readFileSync(fromRoot(`site/js/${file}`), 'utf8');

// the quoted texts of one declaration in a game file that cannot be imported here
function linesIn(file, declaration) {
  const found = source(file).match(declaration);
  if (!found) throw new Error(`${declaration} not found in ${file}`);
  return [...found[1].matchAll(/'((?:\\.|[^'\\])*)'/g)].map(([, line]) => line.replace(/\\(.)/g, '$1'));
}

// a job whose words depend on how far you are has them all recorded
const SITUATIONS = [{ rocket: { complete: false } }, { rocket: { complete: true } }];
function wordsOf({ say }) {
  return typeof say === 'function' ? SITUATIONS.map(say) : [say];
}

const LINES = {
  opa: [
    ...linesIn('grandpa.js', /const FIRST_WORDS = (.*);/),
    ...linesIn('grandpa.js', /const CHAT = \[([\s\S]*?)\n\];/),
    ...QUESTS.flatMap(wordsOf),
    THE_END,
  ],
  parrot: ['Hoi {naam}!', ...linesIn('parrot.js', /const SECRETS = \[([\s\S]*?)\n\];/)],
};

// a recording cannot know your name, and emoji are not for reading aloud
function spoken(line) {
  const text = SAY_AS.reduce((words, [pattern, by]) => words.replace(pattern, by), line.replace(/,?\s*\{naam\}/g, ''));
  return text.replace(/[^\p{L}\p{N}\s.,!?':]/gu, '').trim();
}

function record(text, { voice, pitch, tempo }, mp3, scratch) {
  const wav = join(scratch, 'line.wav');
  // -I: take no code from the current folder; -X utf8: keep é and è whole
  execFileSync(python, ['-I', '-X', 'utf8', '-W', 'ignore', '-m', 'piper', '-m', join(voiceFolder, `${voice}.onnx`), '-f', wav], { input: text });
  // playing faster raises the pitch; atempo then sets the speed we want
  const filter = `asetrate=${Math.round(SAMPLE_RATE * pitch)},aresample=${SAMPLE_RATE},atempo=${(tempo / pitch).toFixed(3)}`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', filter, '-ac', '1', '-b:a', '48k', mp3]);
}

const audio = fromRoot('site/audio/voices');
mkdirSync(audio, { recursive: true });

// the name changes with the words or the voice, so a browser never plays an old one
const fileFor = (who, text) => `${who}-${createHash('sha1').update(JSON.stringify([text, CAST[who]])).digest('hex').slice(0, 10)}.mp3`;

// a line never sounds exactly the same twice, so what is already good is kept
const scratch = mkdtempSync(join(tmpdir(), 'voices-'));
const clips = {};
for (const [who, lines] of Object.entries(LINES)) {
  clips[who] = {};
  for (const line of lines) {
    const text = spoken(line);
    const file = fileFor(who, text);
    clips[who][line] = file;
    if (existsSync(join(audio, file))) continue;
    record(text, CAST[who], join(audio, file), scratch);
    console.log(file, text);
  }
}
rmSync(scratch, { recursive: true });

const used = new Set(Object.values(clips).flatMap(Object.values));
for (const old of readdirSync(audio).filter((name) => name.endsWith('.mp3') && !used.has(name))) rmSync(join(audio, old));

writeFileSync(fromRoot('site/js/sound/clips.js'), `// Made by tools/make-voices.mjs: do not edit by hand.
// For every recorded line: the text as the game has it, and its file in audio/voices/.
export const CLIPS = ${JSON.stringify(clips, null, 2)};
`);
