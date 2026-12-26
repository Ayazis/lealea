// Making a friend: walk up to an animal yourself and stand still for a moment
// (or press E). An animal that happens to walk up to you does not count.

const WALK_UP = 0.5; // metres you have to walk towards the animal: a step is enough, it may stand close already
const LONGEST_STEP = 1; // metres in one frame: more than that is not walking (you were carried to the beach)
const STAND_STILL = 1.2; // seconds
const STILL = 0.5; // metres per second
const FORGET = 6; // seconds without any animal near: a bird that circles around may come back
const FACING = 0.7; // cosine: how much you must look at the animal

// `allowed()`: is making friends possible yet?
export function createBefriending(animals, player, allowed) {
  const walkedTowards = new Map(); // animal -> metres
  const before = { x: player.pos.x, z: player.pos.z };
  let stoodStill = 0;
  let alone = 0; // seconds without an animal near

  // how far `dx, dz` goes in the direction of the animal (1 metre that way = 1)
  function towards(animal, dx, dz) {
    const x = animal.x - player.pos.x, z = animal.z - player.pos.z;
    return (dx * x + dz * z) / (Math.hypot(x, z) || 1);
  }
  const inFront = (animal) => towards(animal, -Math.sin(player.yaw), -Math.cos(player.yaw)) > FACING;

  // the animal you walked up to and look at, if any
  function candidate() {
    if (!allowed()) return undefined;
    return animals.nearby.find((animal) => walkedTowards.get(animal) >= WALK_UP && inFront(animal));
  }

  function rememberWalk(dt) {
    const dx = player.pos.x - before.x, dz = player.pos.z - before.z;
    before.x = player.pos.x;
    before.z = player.pos.z;
    alone = animals.nearby.length ? 0 : alone + dt;
    if (alone > FORGET) walkedTowards.clear();
    if (Math.hypot(dx, dz) > LONGEST_STEP) return;
    for (const animal of animals.nearby) {
      walkedTowards.set(animal, (walkedTowards.get(animal) ?? 0) + Math.max(0, towards(animal, dx, dz)));
    }
  }

  return {
    source: {
      prompt() {
        const animal = candidate();
        return animal ? `word vriendjes met ${animal.name}` : null;
      },
      act() {
        const animal = candidate();
        if (animal) animals.befriend(animal);
      },
    },
    update(dt) {
      rememberWalk(dt);
      const animal = candidate();
      if (player.speed >= STILL) stoodStill = 0;
      else if (animal) stoodStill += dt;
      if (!animal || stoodStill < STAND_STILL) return;
      stoodStill = 0;
      animals.befriend(animal);
    },
  };
}
