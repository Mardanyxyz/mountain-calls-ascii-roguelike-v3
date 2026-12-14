// quest.js — exactly one quest per seed (relic, curse or beast), placed high
// in the pass, with a clue that is always true: it names the region number
// and the landmark sign carved beside the objective.

const RELICS = ['the Ninth Cairn\'s heart-stone', 'a bronze astrolabe', 'the surveyor\'s brass chain', 'a prayer wheel of black ice'];
const CURSES = ['the echo that answers first', 'the frost that counts your steps', 'a name the wind keeps saying', 'the shadow that climbs ahead of you'];
const BEASTS = ['the Ash-Mane ibex', 'a rook the size of a door', 'the last snow leopard', 'a goat with iron bells'];
const SIGNS = ['three stacked stones', 'a split pine', 'red lichen in a ring', 'a cairn wearing a scarf', 'claw marks at head height'];

export function rollQuest(rng) {
  const kind = rng.pick(['relic', 'curse', 'beast']);
  const names = kind === 'relic' ? RELICS : kind === 'curse' ? CURSES : BEASTS;
  const name = rng.pick(names);
  const region = rng.int(8, 9); // 1-based region holding the objective
  const sign = rng.pick(SIGNS);
  const verb = kind === 'relic' ? 'Recover' : kind === 'curse' ? 'Break' : 'Drive out';
  return {
    kind,
    name,
    region,
    sign,
    title: `${verb} ${name}`,
    clue: `True clue: region ${region}, beside ${sign}.`,
    doneText:
      kind === 'relic' ? `You lift ${name}. The pass exhales — and changes.`
      : kind === 'curse' ? `You speak the last word backwards. ${cap(name)} breaks. The pass changes.`
      : `${cap(name)} goes over the ridge and does not come back. The pass changes.`,
  };
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// What the player must do on the objective tile, by quest kind.
export function objectiveAction(quest) {
  if (quest.kind === 'relic') return 'take the relic (walk onto it)';
  if (quest.kind === 'curse') return 'stand on the curse-mark and press E';
  return 'drive the beast off: knock it back twice, or drop it';
}
