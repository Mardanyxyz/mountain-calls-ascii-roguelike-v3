// shots.js — staged screenshot states (?shot=encounter|pass|return|end).
// Each one is a real engine state, arranged at the moment that shows the
// game best: an ordinary encounter with its three priced answers, the ice
// region with gear shaping the route, the changed return, and death's
// outcome. The same states are asserted in the node tests.

import { newGame, act } from './engine.js';
import { changePassForReturn } from './world.js';

export function stagedShot(name, seed) {
  const state = newGame(seed);
  if (name === 'encounter') stageEncounter(state);
  else if (name === 'pass') stagePass(state);
  else if (name === 'return') stageReturn(state);
  else if (name === 'end') stageEnd(state);
  return state;
}

// Region 3 scree: boots and staff carried, breath spent, a braced marmot
// brute between you and a drop — PUSH kills by knockback, HOLD bleeds
// breath back under a counter, GIVE GROUND lets the wind shove you.
function stageEncounter(state) {
  state.regionIndex = 2;
  state.seen = new Set([0, 1, 2]);
  state.turn = 47;
  const p = state.player;
  p.gear = new Set(['boots', 'staff']);
  p.hp = 10; p.breath = 6;
  const reg = state.regions[2];
  clearAround(reg, 22, 9);
  reg.tiles[9][24] = 'v'; // the drop directly behind the brute
  p.x = 22; p.y = 9;
  reg.enemies = [{ glyph: 'm', name: 'marmot brute', hp: 9, maxHp: 9, dmg: 3, x: 23, y: 9, stance: 0, home: { x: 23, y: 9 } }];
  state.log.push('The marmot brute plants itself on the scree, back to the drop.');
}

function stagePass(state) {
  state.regionIndex = 4;
  state.seen = new Set([0, 1, 2, 3, 4]);
  state.turn = 96;
  const p = state.player;
  p.gear = new Set(['boots', 'staff', 'cloak']);
  p.hp = 11; p.breath = 8;
  const reg = state.regions[4];
  for (const r of state.regions) if (r.gear && p.gear.has(r.gear.key)) r.gear = null;
  p.x = 6; p.y = reg.westY;
  state.log = [
    'Region 5/9: Glasswater Ice. Wind east ->.',
    'Black ice ahead — but the ashwood staff plants, and you do not slide.',
    'The ember tin waits in region 6, before the dark cleft.',
  ];
}

function stageReturn(state) {
  state.player.gear = new Set(['boots', 'staff', 'cloak', 'ember']);
  state.phase = 'return';
  changePassForReturn(state.regions, state.rng);
  state.regionIndex = 3;
  state.seen = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  state.turn = 231;
  const p = state.player;
  p.hp = 8; p.breath = 7;
  const reg = state.regions[3];
  for (const r of state.regions) r.gear = null; // all four pieces carried
  clearAround(reg, 26, reg.westY);
  p.x = 26; p.y = reg.westY;
  state.log.push(state.quest.doneText);
  state.log.push('RETURN: ashfall greys the trail, the wind has turned, wolves hunt below.');
  if (reg.ashNote) state.log.push(reg.ashNote);
}

function stageEnd(state) {
  state.regionIndex = 6;
  state.seen = new Set([0, 1, 2, 3, 4, 5, 6]);
  state.turn = 178;
  const p = state.player;
  p.gear = new Set(['boots', 'staff', 'cloak']);
  p.hp = 4; p.breath = 1;
  const reg = state.regions[6];
  clearAround(reg, 18, 9);
  p.x = 18; p.y = 9;
  reg.enemies = [{ glyph: 'w', name: 'wind wisp', hp: 4, maxHp: 4, dmg: 3, x: 19, y: 9, stance: 1, home: { x: 19, y: 9 } }];
  act(state, 'hold'); // lunging wisp: 3+2 dmg ends the run, for real
}

function clearAround(reg, cx, cy) {
  for (let y = cy - 2; y <= cy + 2; y++)
    for (let x = cx - 3; x <= cx + 3; x++)
      if (reg.tiles[y] && reg.tiles[y][x]) reg.tiles[y][x] = '.';
}
