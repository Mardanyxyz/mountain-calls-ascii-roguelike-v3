// engine.js — the run itself: keyboard turns across nine regions, breath
// and cold, gear gates, the one quest, the changed return, and death or
// homecoming ending the run with its outcome. Pure logic, no DOM: the same
// engine drives the browser, the screenshots and the node tests.

import { makeRng } from './rng.js';
import { rollQuest } from './quest.js';
import { buildPass, changePassForReturn, tileAt, W } from './world.js';
import { GEAR, GATE_TEXT } from './gear.js';
import { adjacent, resolveChoice, moveToward } from './combat.js';

export function newGame(seed) {
  const rng = makeRng(seed);
  const quest = rollQuest(rng);
  const regions = buildPass(rng, quest);
  const state = {
    seed: String(seed), rng, quest, regions,
    regionIndex: 0, turn: 0, kills: 0,
    phase: 'climb', // climb -> return -> ended
    outcome: null, beastDown: false, beastKnocks: 0,
    player: {
      x: 2, y: regions[0].westY, hp: 12, maxHp: 12,
      breath: 10, maxBreath: 10, gear: new Set(),
    },
    log: [
      `Seed ${seed}. Quest: ${quest.title}.`,
      quest.clue,
      'Arrows/WASD move. Bump a foe, then 1 PUSH / 2 HOLD / 3 GIVE GROUND.',
    ],
    seen: new Set([0]),
  };
  if (quest.kind === 'beast') {
    const home = regions[quest.region - 1];
    const spot = home.objective;
    home.enemies.push({ glyph: 'A', name: quest.name.replace(/^the |^a /, ''), hp: 14, maxHp: 14, dmg: 3, x: spot.x, y: spot.y, stance: 0, home: spot, questBeast: true });
    home.objective = null;
  }
  return state;
}

export function region(state) { return state.regions[state.regionIndex]; }

export function foeBeside(state) {
  return region(state).enemies.find((e) => adjacent(state.player, e)) || null;
}

// One keyboard turn of movement (or waiting with 0,0).
export function move(state, dx, dy) {
  if (state.phase === 'ended') return state;
  const p = state.player, reg = region(state);
  const nx = p.x + dx, ny = p.y + dy;
  const foe = reg.enemies.find((e) => e.x === nx && e.y === ny);
  if (foe) { say(state, `The ${foe.name} blocks you — choose 1, 2 or 3.`); return state; }
  const glyph = tileAt(reg, nx, ny);
  if (glyph === '#') { say(state, 'Rock. The mountain says no.'); return state; }
  if (glyph === 'v') { say(state, 'A drop. One PUSH could send a foe over — not you.'); return state; }
  if (glyph === '%' && !p.gear.has('ember')) { say(state, GATE_TEXT.dark); return state; }
  p.x = nx; p.y = ny;
  state.turn++;
  applyTile(state, glyph);
  if (glyph === '~' && !p.gear.has('staff')) slide(state, dx, dy);
  checkPickups(state);
  checkExits(state, glyph);
  if (state.phase !== 'ended') enemyTurn(state);
  checkDeath(state);
  return state;
}

// One encounter answer: 'push' | 'hold' | 'give'.
export function act(state, choice) {
  if (state.phase === 'ended') return state;
  const foe = foeBeside(state);
  if (!foe) { say(state, 'No foe beside you. Move with arrows/WASD.'); return state; }
  if (choice === 'push' && state.player.breath < 2) {
    say(state, 'Winded: PUSH needs 2 breath. HOLD to breathe.');
    return state;
  }
  const before = { x: foe.x, y: foe.y };
  for (const line of resolveChoice(state, foe, choice)) say(state, line);
  state.turn++;
  if (foe.questBeast && choice === 'push' && (foe.x !== before.x || foe.y !== before.y || foe.hp <= 0)) {
    state.beastKnocks++;
    if (state.beastKnocks >= 2 && foe.hp > 0) {
      region(state).enemies = region(state).enemies.filter((e) => e !== foe);
      state.beastDown = true;
      say(state, 'Driven back twice, it breaks and runs for the far ridge.');
    }
  }
  checkQuest(state);
  checkDeath(state);
  return state;
}

// Press E: break a curse on its mark, read a cairn, or rest a turn.
export function interact(state) {
  if (state.phase === 'ended') return state;
  const reg = region(state), p = state.player;
  if (reg.objective && state.quest.kind === 'curse' && p.x === reg.objective.x && p.y === reg.objective.y) {
    completeQuest(state);
    return state;
  }
  if (Math.abs(p.x - reg.cairn.x) + Math.abs(p.y - reg.cairn.y) <= 1) {
    say(state, `Cairn carving: "${state.quest.clue} Gear gates the way: boots, staff, cloak, ember."`);
    return state;
  }
  p.breath = Math.min(p.maxBreath, p.breath + 2);
  state.turn++;
  say(state, 'You rest a turn and breathe (+2).');
  enemyTurn(state);
  checkDeath(state);
  return state;
}

function applyTile(state, glyph) {
  const p = state.player, reg = region(state);
  if (glyph === ':' && !p.gear.has('boots')) {
    p.breath = Math.max(0, p.breath - 1);
    if (p.breath === 0) { p.hp -= 1; say(state, 'Scree steals your last breath; your legs burn (-1 HP).'); }
    else say(state, `Scree slides underfoot (-1 breath, ${p.breath} left). Boots would end this.`);
  }
  if (reg.number >= 7 && state.turn % 4 === 0 && !p.gear.has('cloak')) {
    p.breath = Math.max(0, p.breath - 1);
    say(state, `Thin cold air (-1 breath, ${p.breath} left). A salt-wool cloak would hold it.`);
  }
}

function slide(state, dx, dy) {
  const p = state.player, reg = region(state);
  let slid = 0;
  while (tileAt(reg, p.x, p.y) === '~') {
    const nx = p.x + dx, ny = p.y + dy;
    const glyph = tileAt(reg, nx, ny);
    if (glyph === '#' || glyph === 'v' || reg.enemies.some((e) => e.x === nx && e.y === ny)) break;
    p.x = nx; p.y = ny; slid++;
    if (slid > W) break;
  }
  if (slid) say(state, `Black ice carries you ${slid} tiles. An ashwood staff would plant you.`);
}

function checkPickups(state) {
  const reg = region(state), p = state.player;
  if (reg.gear && p.x === reg.gear.x && p.y === reg.gear.y) {
    const g = GEAR[reg.gear.key];
    p.gear.add(reg.gear.key);
    say(state, `You take the ${g.name}: ${g.line}.`);
    reg.gear = null;
  }
  if (reg.objective && state.quest.kind === 'relic' && p.x === reg.objective.x && p.y === reg.objective.y) {
    reg.objective = null;
    completeQuest(state);
  }
}

function checkExits(state, glyph) {
  const reg = region(state), p = state.player;
  if (glyph === '>' && state.regionIndex < 8) {
    state.regionIndex++;
    const next = region(state);
    p.x = 2; p.y = next.westY;
    state.seen.add(state.regionIndex);
    say(state, `Region ${next.number}/9: ${next.name}. Wind ${next.wind > 0 ? 'east ->' : '<- west'}.`);
    if (next.number === 3) say(state, GATE_TEXT.scree);
    if (next.number === 5) say(state, GATE_TEXT.ice);
    if (next.number === 7) { say(state, GATE_TEXT.dark); say(state, GATE_TEXT.cold); }
  } else if (glyph === '<') {
    if (state.regionIndex === 0) {
      if (state.phase === 'return') endRun(state, true, 'You come down through the pines with the quest done. The mountain lets you go.');
      else say(state, 'The trailhead. The quest is still up there — region ' + state.quest.region + '.');
    } else {
      state.regionIndex--;
      const prev = region(state);
      p.x = W - 3; p.y = prev.eastY;
      state.seen.add(state.regionIndex);
      say(state, `Down to region ${prev.number}/9: ${prev.name}${prev.changed ? ' — ashfall grey, wind turned' : ''}.`);
      if (prev.ashNote && state.phase === 'return') say(state, prev.ashNote);
    }
  }
}

function enemyTurn(state) {
  const reg = region(state), p = state.player;
  for (const foe of reg.enemies) {
    const dist = Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y);
    if (dist > 1 && dist <= 6) moveToward(state, foe, p);
    else if (dist <= 1) {
      // A foe beside you waits for your answer; its stance is the clock.
    }
  }
}

function checkQuest(state) {
  if (state.phase === 'climb' && state.quest.kind === 'beast' && state.beastDown) completeQuest(state);
}

function completeQuest(state) {
  if (state.phase !== 'climb') return;
  state.phase = 'return';
  changePassForReturn(state.regions, state.rng);
  say(state, state.quest.doneText);
  say(state, 'RETURN: ashfall greys the trail, the wind has turned, wolves hunt below. Reach the trailhead (region 1, <).');
}

function checkDeath(state) {
  if (state.player.hp <= 0 && state.phase !== 'ended') {
    const reg = region(state);
    endRun(state, false, `Death in region ${reg.number}/9 (${reg.name}) on turn ${state.turn}. The pass keeps the ${state.phase === 'return' ? 'prize' : 'quest'}: ${state.quest.title} — unfinished.`);
  }
}

function endRun(state, won, text) {
  state.phase = 'ended';
  state.outcome = {
    won, text, turns: state.turn, kills: state.kills,
    regionsSeen: state.seen.size, gear: [...state.player.gear],
    quest: state.quest.title, seed: state.seed,
  };
  say(state, text);
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
}
