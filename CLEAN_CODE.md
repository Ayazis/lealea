# Clean code & SOLID (for agents)

Guidelines for code in `site/js/`. Keep it small and readable: this is a family game, not an enterprise app. Apply these to code you write or touch; do not refactor other files unasked (others may be editing them).

## Clean code

- **Names say what things do**: `createTrees`, `heightAt`. Code and comments in English, in-game text in Dutch.
- **Small functions, one job.** Split when you need a comment to mark "the next part".
- **Comments explain why**, not what.
- **No magic numbers** for shared values: export a constant (like `WATER_LEVEL`).
- **Don't repeat yourself**: reuse helpers (`noise.js` for random, noise, clamp, lerp; `world.js` for places; `materials.js`; `particles.js`). Extract on the second real use, not before.
- **Delete dead code.** No commented-out blocks.

## SOLID, translated to this game

| Principle | Here it means |
|---|---|
| **S**ingle responsibility | One module per topic (`water.js`, `sky.js`, `name.js`). Split a file that grows a second topic, e.g. `animals/models.js` (looks) vs. `animals/behaviours.js` (moves). Parts of one topic go in a folder with its name. |
| **O**pen/closed | Add a new animal or feature by adding an entry or module (like `animals/zoo.js` and the `behaviours` table), not by adding `if` branches all over. |
| **L**iskov substitution | Things used the same way behave the same way: every `update(dt, ...)` can be called each frame without special cases. |
| **I**nterface segregation | Pass only what is needed (`player.pos`, not the whole game). |
| **D**ependency inversion | Modules receive `scene`, `camera` or DOM elements as arguments. `main.js` does the wiring; avoid new globals. Texts on screen go through `hud.js`; keys and buttons through `keyboard.js` / `touch.js`, which only set `controls` or call an action. |

## Module shape

```js
export function createThing(scene, deps) {
  // build once
  return { update(dt) { /* each frame */ } };
}
```

## Before you finish

- Run the game and check the browser console for errors.
- Still no build step, and no new libraries from a CDN.
