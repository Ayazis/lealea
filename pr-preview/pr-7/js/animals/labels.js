// Speech bubbles and name tags that float above the animals.
import { withName } from '../name.js';
import { textSprite } from './text-sprite.js';

const HEIGHT_ABOVE = { flyer: 0.45 }; // metres above the animal, per type
const DEFAULT_HEIGHT_ABOVE = 1.35;
const BUBBLE_ABOVE_TAG = 0.25;
const TAG_HEIGHT = 0.13, BUBBLE_HEIGHT = 0.2; // metres

export function createLabels(group) {
  const labels = new Map(); // animal -> { tag, bubble, bubbleTime }
  function labelsOf(animal) {
    if (!labels.has(animal)) labels.set(animal, { tag: null, bubble: null, bubbleTime: 0 });
    return labels.get(animal);
  }

  function hush(animal) {
    const own = labelsOf(animal);
    if (own.bubble) group.remove(own.bubble);
    own.bubble = null;
  }

  return {
    hush,
    say(animal, text, seconds) {
      hush(animal);
      const own = labelsOf(animal);
      own.bubble = textSprite(withName(text), BUBBLE_HEIGHT);
      own.bubbleTime = seconds;
      group.add(own.bubble);
    },
    addNameTag(animal) {
      const own = labelsOf(animal);
      own.tag = textSprite(`${animal.name} 💛`, TAG_HEIGHT);
      group.add(own.tag);
    },
    // keep the labels above the animal
    follow(animal, dt) {
      const own = labelsOf(animal);
      const y = animal.body.position.y + (animal.tall ?? HEIGHT_ABOVE[animal.type] ?? DEFAULT_HEIGHT_ABOVE);
      own.tag?.position.set(animal.x, y, animal.z);
      if (!own.bubble) return;
      own.bubble.position.set(animal.x, y + (own.tag ? BUBBLE_ABOVE_TAG : 0), animal.z);
      own.bubbleTime -= dt;
      if (own.bubbleTime <= 0) hush(animal);
    },
  };
}
