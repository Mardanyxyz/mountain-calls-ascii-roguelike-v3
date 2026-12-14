// combat.js — the ordinary encounter, the heart of the game. Every foe
// cycles three stances (braced, lunging, winded) and every turn offers the
// same three answers at exact, shown prices: PUSH spends breath for damage
// and knockback, HOLD buys breath back under the foe's blow, GIVE GROUND
// trades position for safety while the wind shoves you. Gear rewrites the
// numbers, and a knockback over a drop ends any fight at once.

import { tileAt } from './world.js';

export const STANCES = ['braced', 'lunging', 'winded'];
export const STANCE_LINE = {
  braced: 'braced: PUSH damage halved, it will counter',
  lunging: 'lunging: HOLD takes +2; PUSH interrupts it',
  winded: 'winded: PUSH +2, it cannot counter',
};

export function stanceOf(enemy) { return STANCES[enemy.stance % 3]; }

export function pushDamage(player, enemy) {
  let dmg = 3;
  if (player.gear.has('boots')) dmg += 1;
  if (player.gear.has('ember')) dmg += 1;
  const stance = stanceOf(enemy);
  if (stance === 'winded') dmg += 2;
  if (stance === 'braced') dmg = Math.max(1, Math.floor(dmg / 2));
  return dmg;
}

// The three choices with their exact prices, as the fight panel prints them.
export function encounterOptions(state, enemy) {
  const p = state.player, region = state.regions[state.regionIndex];
  const stance = stanceOf(enemy);
  const dmg = pushDamage(p, enemy);
  const knock = knockTile(p, enemy);
  const knockTileGlyph = tileAt(region, knock.x, knock.y);
  const holdGain = 3 + (p.gear.has('staff') ? 2 : 0);
  const holdHit = stance === 'winded' ? 0 : enemy.dmg + (stance === 'lunging' ? 2 : 0);
  const counter = stance === 'braced' ? enemy.dmg : 0;
  return [
    {
      key: 'push', label: '1 PUSH',
      ok: p.breath >= 2,
      line: p.breath >= 2
        ? `2 breath -> ${dmg} dmg, knockback 1${knockTileGlyph === 'v' ? ' INTO THE DROP: it falls, no counter' : knockTileGlyph === '#' ? ` into rock: +1 crush${counter ? `; counter ${counter}` : '; no counter'}` : counter ? `; counter ${counter}` : '; no counter'}`
        : 'needs 2 breath — you are winded, HOLD first',
    },
    {
      key: 'hold', label: '2 HOLD GROUND',
      ok: true,
      line: `+${holdGain} breath; ${holdHit ? `take ${holdHit} dmg` : 'it gasps, no blow'}; stance turns`,
    },
    {
      key: 'give', label: '3 GIVE GROUND',
      ok: true,
      line: `step back 2, +1 breath, no blow; ${p.gear.has('boots') ? 'boots: wind cannot push you' : `wind shoves you ${region.wind > 0 ? 'east ->' : '<- west'}`}; it follows, then lunges`,
    },
  ];
}

function knockTile(player, enemy) {
  const dx = Math.sign(enemy.x - player.x), dy = Math.sign(enemy.y - player.y);
  return { x: enemy.x + dx, y: enemy.y + dy };
}

// Resolve one chosen answer. Mutates state; returns log lines.
export function resolveChoice(state, enemy, choice) {
  const p = state.player, region = state.regions[state.regionIndex];
  const stance = stanceOf(enemy);
  const log = [];
  if (choice === 'push') {
    p.breath -= 2;
    let dmg = pushDamage(p, enemy);
    const knock = knockTile(p, enemy);
    const glyph = tileAt(region, knock.x, knock.y);
    if (glyph === 'v') {
      enemy.hp = 0;
      log.push(`You PUSH the ${enemy.name} over the drop. It falls without a sound.`);
    } else {
      if (glyph === '#') { dmg += 1; log.push(`You PUSH the ${enemy.name} into the rock: ${dmg} dmg.`); }
      else { enemy.x = knock.x; enemy.y = knock.y; log.push(`You PUSH the ${enemy.name} back: ${dmg} dmg.`); }
      enemy.hp -= dmg;
      if (enemy.hp <= 0) log.push(`The ${enemy.name} goes down. The trail is yours.`);
      else if (stance === 'braced' && adjacent(p, enemy)) {
        p.hp -= enemy.dmg;
        log.push(`Braced, it counters for ${enemy.dmg}. Your HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
      } else if (stance === 'lunging') log.push('Your PUSH interrupts its lunge.');
    }
    enemy.stance++;
  } else if (choice === 'hold') {
    const gain = 3 + (p.gear.has('staff') ? 2 : 0);
    p.breath = Math.min(p.maxBreath, p.breath + gain);
    if (stance === 'winded') log.push(`You HOLD and breathe (+${gain}). The ${enemy.name} gasps, spent.`);
    else if (adjacent(p, enemy)) {
      const hit = enemy.dmg + (stance === 'lunging' ? 2 : 0);
      p.hp -= hit;
      log.push(`You HOLD (+${gain} breath) and take ${hit} dmg. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
    } else log.push(`You HOLD and breathe (+${gain}).`);
    enemy.stance++;
  } else if (choice === 'give') {
    const dx = Math.sign(p.x - enemy.x) || -region.wind, dy = Math.sign(p.y - enemy.y);
    stepPlayer(state, dx, dy); stepPlayer(state, dx, dy);
    p.breath = Math.min(p.maxBreath, p.breath + 1);
    if (!p.gear.has('boots')) {
      const moved = stepPlayer(state, region.wind, 0);
      log.push(moved ? `You GIVE GROUND; the wind shoves you ${region.wind > 0 ? 'east' : 'west'}.` : 'You GIVE GROUND against the rock; the wind finds no purchase.');
    } else log.push('You GIVE GROUND. Your boots bite; the wind slides off.');
    moveToward(state, enemy, p);
    enemy.stance = 1; // it gathers into a lunge
    log.push(`The ${enemy.name} follows and lunges next — PUSH interrupts, HOLD bleeds.`);
  }
  if (enemy.hp <= 0) {
    region.enemies = region.enemies.filter((e) => e !== enemy);
    state.kills++;
    if (state.quest.kind === 'beast' && enemy.questBeast) state.beastDown = true;
  }
  return log;
}

export function adjacent(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1;
}

export function stepPlayer(state, dx, dy) {
  const region = state.regions[state.regionIndex];
  const nx = state.player.x + dx, ny = state.player.y + dy;
  const glyph = tileAt(region, nx, ny);
  if (glyph === '#' || glyph === 'v') return false;
  if (region.enemies.some((e) => e.x === nx && e.y === ny)) return false;
  state.player.x = nx; state.player.y = ny;
  return true;
}

export function moveToward(state, enemy, target) {
  const region = state.regions[state.regionIndex];
  const dx = Math.sign(target.x - enemy.x), dy = Math.sign(target.y - enemy.y);
  for (const [mx, my] of [[dx, 0], [0, dy], [dx, dy]]) {
    if (!mx && !my) continue;
    const nx = enemy.x + mx, ny = enemy.y + my;
    const glyph = tileAt(region, nx, ny);
    if (glyph !== '#' && glyph !== 'v' && !(nx === target.x && ny === target.y)) {
      enemy.x = nx; enemy.y = ny; return true;
    }
  }
  return false;
}
