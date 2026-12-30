// What lies in a treasure chest: you see it, and E takes it out, one thing at a time.
// `items`: { icon, name, said, part?, give?() }; `part` is what disappears from the chest
import { textSprite } from '../animals/text-sprite.js';

const SIZE = 0.4;
const ABOVE = 1.05; // metres above the bottom of the chest
const SPACING = 0.36;
const FUN_PER_ITEM = 5;

// `canReach()`: is the chest open and are you next to it?
export function createLoot({ chest, items, canReach, inventory, hud, sound, needs }) {
  const sprites = items.map(({ icon }, i) => {
    const sprite = textSprite(icon, SIZE, false);
    sprite.position.set((i - (items.length - 1) / 2) * SPACING, ABOVE, 0);
    chest.add(sprite);
    return sprite;
  });
  let taken = 0;
  const next = () => (canReach() ? items[taken] : undefined);

  // the next thing leaves the chest
  function remove() {
    const { part } = items[taken];
    sprites[taken++].visible = false;
    if (part) part.visible = false;
  }

  return {
    save: () => taken,
    load(count) { while (taken < count) remove(); },
    source: {
      prompt() {
        const item = next();
        return item ? `${item.name} pakken ${item.icon}` : null;
      },
      act() {
        const item = next();
        if (!item) return;
        remove();
        item.give?.();
        inventory.addTreasure(item.icon);
        needs.delight(FUN_PER_ITEM);
        sound.play('pick');
        hud.tell(item.said, 3.5);
      },
    },
  };
}
