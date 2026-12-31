// Watches how smooth the game runs. Too slow for a while? Then the picture gets
// a bit simpler, one step at a time, until it runs well.

const SLOW_FRAME = 1 / 38; // seconds
const HICCUP = 0.25; // longer frames are loading or a hidden tab, not a slow computer
const WATCH_FRAMES = 150;

// `steps`: functions that each make the picture lighter to draw, the least visible first
export function createQualityGuard(steps) {
  const waiting = [...steps];
  let frames = 0, seconds = 0;
  return {
    update(frameSeconds) {
      // (browsers slow down a window in the background: that says nothing)
      if (!waiting.length || frameSeconds > HICCUP || !document.hasFocus()) return;
      frames++;
      seconds += frameSeconds;
      if (frames < WATCH_FRAMES) return;
      if (seconds / frames > SLOW_FRAME) waiting.shift()();
      frames = 0;
      seconds = 0;
    },
  };
}
