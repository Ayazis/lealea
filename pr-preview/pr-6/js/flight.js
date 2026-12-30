// Flying with your own wings: V (or 🪽) puts them out or away.
import { createWings } from './wings.js';

const FLAP_SOUND_SECONDS = 0.55;
const FUN_PER_SECOND = 0.4;

// `busy()` is true when something else holds you (a palm, a dolphin, sleep)
export function createFlight({ player, camera, controls, hud, sound, needs, busy }) {
  const wings = createWings(camera);
  let sinceFlap = 0;
  let flights = 0;
  return {
    get landed() { return flights > 0 && !player.flying; }, // you flew, and you are down again
    save: () => flights,
    load(count) { flights = count; },
    toggle() {
      if (busy()) return;
      const flying = player.toggleFlying();
      if (flying) flights++;
      sound.play('whoosh');
      hud.tell(flying ? '🪽 Je vliegt! Kijk waar je heen wilt. V = landen' : '🪽 Je landt zachtjes...', 4);
    },
    update(dt) {
      wings.update(dt, { flying: player.flying, climbing: controls.up });
      if (!player.flying) return;
      needs.delight(FUN_PER_SECOND * dt);
      sinceFlap += dt;
      if (sinceFlap < FLAP_SOUND_SECONDS) return;
      sinceFlap = 0;
      sound.play('flap');
    },
  };
}
