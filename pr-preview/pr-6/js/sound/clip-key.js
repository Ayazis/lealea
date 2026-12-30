// What makes two lines "the same words", whatever their emoji or punctuation.
export const clipKey = (text) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).join(' ').toLowerCase();
