// Hearts that float up around a new friend.
import { rand } from '../noise.js';
import { createParticles } from '../particles.js';
import { textSprite } from './text-sprite.js';

export function createHearts(group) {
  const hearts = createParticles(group, (heart, dt) => { heart.object.position.y += heart.up * dt; });
  return {
    burst(at) {
      for (let i = 0; i < 10; i++) {
        const sprite = textSprite('❤️', rand(0.2, 0.4), false);
        sprite.position.copy(at);
        sprite.position.x += rand(-0.6, 0.6);
        sprite.position.z += rand(-0.6, 0.6);
        hearts.add(sprite, rand(1.2, 2.2), { up: rand(0.6, 1.4) });
      }
    },
    update: hearts.update,
  };
}
