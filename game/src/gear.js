// gear.js — the four pieces of gear found in the pass. Each one gates a
// danger and changes the numbers of an ordinary encounter, so carrying a
// piece is a decision the fight panel shows, not a line in an inventory.

export const GEAR = {
  boots: {
    glyph: 'B', name: 'iron-shod boots', region: 2,
    line: 'scree free, wind-proof, PUSH +1',
  },
  staff: {
    glyph: 'S', name: 'ashwood staff', region: 4,
    line: 'ice cannot slide you; HOLD +2 breath',
  },
  cloak: {
    glyph: 'C', name: 'salt-wool cloak', region: 5,
    line: 'cold above region 6 drains nothing',
  },
  ember: {
    glyph: 'E', name: 'ember tin', region: 6,
    line: 'lights region 7 cleft; PUSH +1',
  },
};

export const GEAR_ORDER = ['boots', 'staff', 'cloak', 'ember'];

// The danger each piece answers, named where the player meets it.
export const GATE_TEXT = {
  scree: 'Loose scree: each step costs 1 breath without iron-shod boots.',
  ice: 'Black ice: you slide until rock stops you, unless the staff plants.',
  cold: 'Thin cold air: breath drains as you climb, unless the cloak holds it.',
  dark: 'The dark cleft: no way through without a light. An ember tin would do.',
};
