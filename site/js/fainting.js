// Gentle failing: with a completely empty tummy you get sleepy, the screen
// fades into a dream, and you wake up on the beach. Nothing scary.

const WAKE_AT = 3.5; // seconds asleep before you wake up on the beach

// wakeUp() puts the player back on the beach, a little bit fed
export function createFainting(hud, player, sound, wakeUp) {
  let asleep = null; // seconds asleep; null = awake

  return {
    start() {
      if (asleep !== null) return;
      asleep = 0;
      sound.play('yawn');
      hud.dream('😴 Zzz... Je bent zo moe van de honger...<br>Je valt in slaap en droomt van pannenkoeken 🥞');
    },
    // call before player.update: you do not walk in your sleep
    update(dt) {
      if (asleep === null) return;
      asleep += dt;
      if (asleep < WAKE_AT) {
        player.holdAt(player.pos.x, player.pos.y, player.pos.z);
        return;
      }
      asleep = null;
      wakeUp();
      hud.dream(null);
    },
  };
}
