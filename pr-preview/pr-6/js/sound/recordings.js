// Which recording belongs to a line. The recordings are made by tools/make-voices.mjs.
import { withName } from '../name.js';
import { clipKey } from './clip-key.js';
import { CLIPS } from './clips.js';

const FOLDER = new URL('../../audio/voices/', import.meta.url);

// the address of the recording of `who` saying `text`, or null if there is none
export function recordingFor(who, text) {
  const wanted = clipKey(text);
  const found = Object.entries(CLIPS[who]).find(([line]) => clipKey(withName(line)) === wanted);
  return found ? new URL(found[1], FOLDER).href : null;
}
