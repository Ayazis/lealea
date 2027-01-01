// In the evening you put on your pyjamas, in the morning your clothes (another
// shirt every day). You see it on your own arms; opa has a nightcap.
const HINT_SECONDS = 20;
const SHIRTS = [
  { color: '#2f9e8f', name: 'een groen shirt' }, { color: '#e8553f', name: 'een rood shirt' }, { color: '#f2c230', name: 'een zonnig geel shirt' },
  { color: '#e86aa6', name: 'een roze shirt' }, { color: '#3f7fd8', name: 'een blauw shirt' }, { color: '#8a5cd0', name: 'een paars shirt' },
];
const GIGGLE_AFTER = 45; // seconds in your pyjamas in broad daylight
const FUN = 10;

// `wear(outfit, color)` puts it on your arms
export function createWardrobe({ cycle, grandpa, wear, hud, sound, needs }) {
  let pyjama = false;
  let shirt = 0;
  let silly = 0; // seconds that you walk around in your pyjamas by day

  const show = () => wear(pyjama ? 'pyjama' : 'clothes', SHIRTS[shirt].color);
  const evening = () => cycle.isNight;
  show();

  function putOnPyjama() {
    pyjama = true;
    show();
    sound.play('flap');
  }

  function getDressed() {
    pyjama = false;
    silly = 0;
    shirt = (shirt + 1) % SHIRTS.length;
    show();
    sound.play('flap');
    needs.delight(FUN);
    hud.tell(`👕 Aangekleed! Vandaag draag je ${SHIRTS[shirt].name}.`, 3.5);
  }

  return {
    get inPyjama() { return pyjama; },
    save: () => ({ pyjama, shirt }),
    load(data) { ({ pyjama, shirt } = data); show(); },
    // going to bed: pyjamas first
    getReadyForBed() {
      if (pyjama) return;
      putOnPyjama();
      hud.tell('🌙 Eerst je pyjama aan... welterusten!', 3);
    },
    source: {
      hintSeconds: HINT_SECONDS,
      prompt() {
        if (evening()) return pyjama ? null : 'je pyjama aantrekken 🌙';
        return pyjama ? 'je kleren aantrekken 👕' : null;
      },
      act() {
        if (pyjama) { getDressed(); return; }
        putOnPyjama();
        needs.delight(FUN);
        hud.tell('🌙 Je pyjama met sterretjes! Lekker zacht.', 3);
      },
    },
    update(dt) {
      grandpa.sleepy = evening();
      if (!pyjama || evening()) { silly = 0; return; }
      const before = silly;
      silly += dt;
      if (before < GIGGLE_AFTER && silly >= GIGGLE_AFTER && !hud.mention('🙈 Hihihi! De dieren lachen: jij hebt je pyjama nog aan!', 4)) silly = before;
    },
  };
}
