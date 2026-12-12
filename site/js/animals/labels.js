// Speech bubbles and name tags that float above the animals.
import { withName } from '../name.js';
import { textSprite } from './text-sprite.js';

const HEIGHT_ABOVE = { flyer: 0.45 }; // metres above the animal, per type
const DEFAULT_HEIGHT_ABOVE = 1.35;
const BUBBLE_ABOVE_TAG = 0.36;
const HINT_ABOVE = 0.3; // above the animal's head
const HINT_HEIGHT = 0.25;
const FAR_AWAY = 6; // metres; from here the hint grows with the distance, so it stays readable

export function createLabels(group) {
  const labels = new Map(); // animal -> { tag, bubble, bubbleTime }
  const hint = { animal: null, sprite: null };
  function labelsOf(animal) {
    if (!labels.has(animal)) labels.set(animal, { tag: null, bubble: null, bubbleTime: 0 });
    return labels.get(animal);
  }

  function hush(animal) {
    const own = labelsOf(animal);
    if (own.bubble) group.remove(own.bubble);
    own.bubble = null;
  }

  function removeHint() {
    if (!hint.sprite) return;
    group.remove(hint.sprite);
    hint.sprite.material.map.dispose();
    hint.sprite.material.dispose();
    hint.animal = hint.sprite = null;
  }

  return {
    hush,
    // "press E" next to the animal you can befriend; null removes it
    showHint(animal, text, distance) {
      if (animal !== hint.animal) {
        removeHint();
        if (!animal) return;
        hint.animal = animal;
        hint.sprite = textSprite(text, HINT_HEIGHT);
        hint.base = hint.sprite.scale.clone();
        group.add(hint.sprite);
      }
      if (!hint.sprite) return; // nobody to befriend nearby
      hint.sprite.scale.copy(hint.base).multiplyScalar(Math.max(1, distance / FAR_AWAY));
    },
    say(animal, text, seconds) {
      hush(animal);
      const own = labelsOf(animal);
      own.bubble = textSprite(withName(text), 0.3);
      own.bubbleTime = seconds;
      group.add(own.bubble);
    },
    addNameTag(animal) {
      const own = labelsOf(animal);
      own.tag = textSprite(`${animal.name} 💛`, 0.2);
      group.add(own.tag);
    },
    // keep the labels above the animal
    follow(animal, dt) {
      const own = labelsOf(animal);
      const y = animal.body.position.y + (HEIGHT_ABOVE[animal.type] ?? DEFAULT_HEIGHT_ABOVE);
      own.tag?.position.set(animal.x, y, animal.z);
      if (hint.animal === animal) hint.sprite.position.set(animal.x, y + HINT_ABOVE, animal.z);
      if (!own.bubble) return;
      own.bubble.position.set(animal.x, y + (own.tag ? BUBBLE_ABOVE_TAG : 0), animal.z);
      own.bubbleTime -= dt;
      if (own.bubbleTime <= 0) hush(animal);
    },
  };
}
