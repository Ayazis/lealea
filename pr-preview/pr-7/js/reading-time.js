// How long a text must stay on screen for a child of about 8 to read it calmly.

const WORDS_PER_SECOND = 1.7;
const NOTICE_SECONDS = 1.5; // first you have to see that there is something to read

export function readingSeconds(text) {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  return NOTICE_SECONDS + words.length / WORDS_PER_SECOND;
}
