// How fast the game runs: handy for trying things out. Fast means more small
// steps per picture, not bigger ones: a big step could throw you through the ground.

const SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
const NORMAL = SPEEDS.indexOf(1);
export const MAX_STEP = 0.05; // seconds

// `onChange(speed)` is called when the speed goes up or down
export function createGameSpeed(onChange) {
  let choice = NORMAL;

  function choose(index) {
    choice = Math.min(Math.max(index, 0), SPEEDS.length - 1);
    onChange(SPEEDS[choice]);
  }

  return {
    get faster() { return choice > NORMAL; }, // than normal
    speedUp: () => choose(choice + 1),
    slowDown: () => choose(choice - 1),
    // the steps to take for one picture (a hiccup counts as one step)
    stepsFor(frameSeconds) {
      const seconds = Math.min(frameSeconds, MAX_STEP) * SPEEDS[choice];
      const count = Math.max(1, Math.ceil(seconds / MAX_STEP));
      return { count, dt: seconds / count };
    },
  };
}
