// Talking, one voice at a time: a recording if there is one, else the browser reads it.
import { readAloud, stopReading } from './browser-voice.js';
import { recordingFor } from './recordings.js';

export function createSpeech(context, output) {
  let speaker = null; // who talked last
  let turn = 0; // goes up on every new line or hush, so a slow download stays silent
  let playing = null;

  // stop talking; with `who`, only if that is the one talking
  function hush(who = speaker) {
    if (who !== speaker) return;
    turn++;
    playing?.stop();
    playing = null;
    stopReading();
  }

  async function play(url, myTurn) {
    const file = await (await fetch(url)).arrayBuffer();
    const buffer = await context.decodeAudioData(file);
    if (myTurn !== turn) return;
    playing = new AudioBufferSourceNode(context, { buffer });
    playing.connect(output);
    playing.start();
  }

  function speak(who, text) {
    hush();
    speaker = who;
    const url = recordingFor(who, text);
    if (!url) { readAloud(who, text); return; }
    const myTurn = turn;
    play(url, myTurn).catch(() => { if (myTurn === turn) readAloud(who, text); });
  }

  return { speak, hush };
}
