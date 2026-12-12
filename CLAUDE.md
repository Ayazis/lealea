# lealea

A first-person survival game on an abandoned tropical island, built by a parent together with their 8-year-old daughter.

## Who is talking

- **The daughter** gives ideas in **Dutch**. Answer her in Dutch, simply and cheerfully.
- **The parent** speaks **English** and sometimes directs (scope, priorities, technical calls). Answer in English.
- When something is unclear, ask in **Dutch, explain-like-I'm-5, with pictures** (draw the options as a visual widget), so she can pick.

## The game

- Three.js, semi-realistic look, runs as a static web app (no build step). Everything lives in `site/`.
- Core: islands, trees, chopping wood, meters for sleep / fun / hunger / thirst, hopping between islands.
- In-game text is **Dutch** (she is the player). Code and comments are English.
- Drop **fun surprises** in here and there, unasked (hidden treasure, funny animals, silly messages…).
- Kid-safe: no gore, no scary deaths. Failing is gentle (e.g. you faint and wake up on the beach).

## Tech notes

- Three.js is vendored in `site/vendor/` and loaded through an import map in `site/index.html`, so it works offline and on GitHub Pages.
- Hosting: `.github/workflows/deploy.yml` publishes `site/` from `main` to the `gh-pages` branch; `.github/workflows/pr-preview.yml` publishes each PR to `pr-preview/pr-<number>/`.
- Code style: follow [CLEAN_CODE.md](CLEAN_CODE.md) (clean code and SOLID).
