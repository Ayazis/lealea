// Short-lived things that fly around: feathers, hearts, pebbles.

// move(particle, dt) runs every frame; return true to remove the particle early
export function createParticles(parent, move) {
  const flying = [];
  return {
    // `life` in seconds; `state` is whatever `move` wants to remember
    add(object, life, state) {
      parent.add(object);
      flying.push({ object, life, ...state });
    },
    update(dt) {
      for (let i = flying.length - 1; i >= 0; i--) {
        const particle = flying[i];
        particle.life -= dt;
        const finished = move(particle, dt);
        if (!finished && particle.life > 0) continue;
        parent.remove(particle.object);
        flying.splice(i, 1);
      }
    },
  };
}
