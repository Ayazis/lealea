// Riding on the back of a dolphin friend. Look where you want to go.
import { WATER_LEVEL, heightAt } from '../world.js';

const BOARD_DISTANCE = 6;
const SPEED = 9;
const TURN_SPEED = 1.6; // radians per second
const DEEP_ENOUGH = -1.5; // metres: the dolphin keeps to deep water
const JUMP_EVERY = 6;
const JUMP_SECONDS = 1.6;
const JUMP_HEIGHT = 2.2;
const SURFACE = -0.45;
const BACK_HEIGHT = 0.75; // you sit this far above the dolphin
const FUN_PER_SECOND = 1.2;

const turnTowards = (from, to, amount) => from + Math.max(-amount, Math.min(amount, Math.atan2(Math.sin(to - from), Math.cos(to - from))));

export function createDolphinRide(player, animals, hud, sound, needs) {
  let ride = null; // { dolphin, heading, time }

  const friendDolphin = () => animals.list.find((animal) => animal.type === 'swimmer' && animal.friend
    && Math.hypot(animal.x - player.pos.x, animal.z - player.pos.z) < BOARD_DISTANCE);

  function board(dolphin) {
    dolphin.ridden = true;
    ride = { dolphin, heading: player.yaw, time: 0 };
    sound.play('splash');
    hud.tell(`🐬 Hou je vast! ${dolphin.name} zwemt waar jij naartoe kijkt. Druk op E om af te stappen.`, 5);
  }

  function dismount() {
    const { dolphin } = ride;
    const angle = dolphin.time * dolphin.pace;
    dolphin.home = { x: dolphin.x - Math.cos(angle) * dolphin.radius, z: dolphin.z - Math.sin(angle) * dolphin.radius };
    dolphin.ridden = false;
    ride = null;
    sound.play('splash');
    hud.tell('Dag dolfijn! Dat was een leuke rit! 💙', 3);
  }

  function swim(dt) {
    const { dolphin } = ride;
    ride.time += dt;
    ride.heading = turnTowards(ride.heading, player.yaw, TURN_SPEED * dt);
    const dx = -Math.sin(ride.heading), dz = -Math.cos(ride.heading);
    const x = dolphin.x + dx * SPEED * dt, z = dolphin.z + dz * SPEED * dt;
    if (heightAt(x, z) < DEEP_ENOUGH) { dolphin.x = x; dolphin.z = z; }
    const jump = (ride.time % JUMP_EVERY) / JUMP_SECONDS; // 0..1 while in the air
    const height = jump < 1 ? Math.sin(jump * Math.PI) * JUMP_HEIGHT + SURFACE : SURFACE;
    dolphin.body.position.set(dolphin.x, height, dolphin.z);
    dolphin.body.rotation.set(0, Math.atan2(-dz, dx), jump < 1 ? Math.cos(jump * Math.PI) * 0.5 : 0, 'YZX');
    player.holdAt(dolphin.x, height + BACK_HEIGHT, dolphin.z);
    needs.delight(FUN_PER_SECOND * dt);
  }

  return {
    get riding() { return ride !== null; },
    source: {
      prompt() {
        if (ride) return 'van de dolfijn afstappen 👋';
        return player.pos.y < WATER_LEVEL + 0.5 && player.swimming && friendDolphin() ? 'op de rug van de dolfijn klimmen 🐬' : null;
      },
      act() {
        if (ride) { dismount(); return; }
        const dolphin = friendDolphin();
        if (dolphin) board(dolphin);
      },
    },
    update(dt) { if (ride) swim(dt); },
  };
}
