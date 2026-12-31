// The noises you make yourself: walking, jumping, splashing.
// It only watches the player, so player.js knows nothing about sound.
import { heightAt, WATER_LEVEL } from '../world.js';

const STRIDE = Math.PI * 2; // player.bob grows this much per footstep
const HARD_LANDING = 0.35; // seconds in the air before you hear a thud

export function createFootsteps(player, play) {
  let steps = 0;
  let airTime = 0;
  let wasWet = false;

  return {
    update(dt) {
      const wet = player.pos.y < WATER_LEVEL && heightAt(player.pos.x, player.pos.z) < WATER_LEVEL;
      if (wet && !wasWet) play(airTime > 0 || player.swimming ? 'splash' : 'wade');
      wasWet = wet;

      const airborne = !player.onGround && !player.swimming;
      if (airborne && airTime === 0 && player.vel.y > 1) play('jump');
      if (!airborne && airTime > HARD_LANDING && !wet) play('land');
      airTime = airborne ? airTime + dt : 0;

      const count = Math.floor(player.bob / STRIDE);
      if (count !== steps && player.onGround) play(wet ? 'wade' : 'step');
      steps = count;
    },
  };
}
