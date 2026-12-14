// engine.test.mjs — node tests: seeded pass, one true-clued quest, priced
// encounter choices, gear gates, the changed return, death and a full
// winning route walked tile by tile through all nine regions and back.

import assert from 'node:assert';
import { newGame, move, act, interact, foeBeside, region } from '../game/src/engine.js';
import { encounterOptions, stanceOf } from '../game/src/combat.js';
import { tileAt, W, H } from '../game/src/world.js';
import { stagedShot } from '../game/src/shots.js';

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log('ok -', name); };

ok('same seed builds the same pass and quest', () => {
  const a = newGame('NINTH-1'), b = newGame('NINTH-1');
  assert.equal(a.quest.title, b.quest.title);
  assert.deepEqual(a.regions.map((r) => r.tiles.map((row) => row.join(''))),
    b.regions.map((r) => r.tiles.map((row) => row.join(''))));
  assert.equal(a.regions.length, 9);
});

ok('every seed sets exactly one quest with a true clue', () => {
  const kinds = new Set();
  for (let i = 0; i < 60; i++) {
    const g = newGame('SEED-' + i);
    kinds.add(g.quest.kind);
    assert.ok(g.quest.clue.includes('region ' + g.quest.region));
    const home = g.regions[g.quest.region - 1];
    assert.ok(home.objective || home.enemies.some((e) => e.questBeast), 'objective in clued region');
  }
  assert.deepEqual([...kinds].sort(), ['beast', 'curse', 'relic']);
});

ok('encounter options carry exact prices and gear changes them', () => {
  const s = stagedShot('encounter', 'NINTH-1');
  const foe = foeBeside(s);
  assert.equal(stanceOf(foe), 'braced');
  const opts = encounterOptions(s, foe);
  assert.match(opts[0].line, /INTO THE DROP/); // knockback kills
  assert.match(opts[1].line, /\+5 breath/); // 3 + staff 2
  assert.match(opts[1].line, /take 3 dmg/);
  assert.match(opts[2].line, /boots: wind cannot push/);
});

ok('PUSH over a drop kills; breath is spent', () => {
  const s = stagedShot('encounter', 'NINTH-1');
  act(s, 'push');
  assert.equal(s.kills, 1);
  assert.equal(s.player.breath, 4);
  assert.equal(foeBeside(s), null);
});

ok('HOLD against a lunge can end the run with an outcome', () => {
  const s = stagedShot('end', 'NINTH-1');
  assert.equal(s.phase, 'ended');
  assert.equal(s.outcome.won, false);
  assert.match(s.outcome.text, /Death in region 7\/9/);
});

ok('GIVE GROUND without boots lets the wind shove you', () => {
  const s = newGame('NINTH-1');
  const reg = region(s);
  for (let y = 7; y <= 11; y++) for (let x = 16; x <= 24; x++) reg.tiles[y][x] = '.';
  s.player.x = 20; s.player.y = 9;
  reg.enemies = [{ glyph: 'g', name: 'scree goat', hp: 6, maxHp: 6, dmg: 2, x: 21, y: 9, stance: 0, home: {} }];
  const before = s.player.x;
  act(s, 'give');
  assert.ok(s.player.x < before, 'stepped back');
  assert.equal(stanceOf(reg.enemies[0]), 'lunging');
});

ok('dark cleft refuses entry without the ember tin', () => {
  const s = newGame('NINTH-1');
  s.regionIndex = 6;
  const reg = region(s);
  // Stand west of a dark tile with floor beyond.
  outer: for (let y = 1; y < H - 1; y++) for (let x = 2; x < W - 2; x++) {
    if (reg.tiles[y][x] === '%' && reg.tiles[y][x - 1] !== '#' && reg.tiles[y][x - 1] !== 'v') {
      s.player.x = x - 1; s.player.y = y; reg.enemies = [];
      move(s, 1, 0);
      assert.equal(s.player.x, x - 1, 'blocked');
      s.player.gear.add('ember');
      move(s, 1, 0);
      assert.equal(s.player.x, x, 'ember lights the way');
      break outer;
    }
  }
});

ok('scree costs breath without boots, free with them', () => {
  const s = newGame('NINTH-1');
  s.regionIndex = 2;
  const reg = region(s);
  reg.enemies = [];
  outer: for (let y = 1; y < H - 1; y++) for (let x = 2; x < W - 2; x++) {
    if (reg.tiles[y][x] === ':' && reg.tiles[y][x - 1] === '.') {
      s.player.x = x - 1; s.player.y = y; s.player.breath = 5;
      move(s, 1, 0);
      assert.equal(s.player.breath, 4);
      s.player.gear.add('boots');
      s.player.x = x - 1; s.player.y = y;
      move(s, 1, 0);
      assert.equal(s.player.breath, 4);
      break outer;
    }
  }
});

// Walk a full winning route with BFS replanning each step. HP/breath are
// raised so the test proves the route, gates and quest logic end to end;
// combat lethality at real numbers is covered by the tests above.
ok('full win path: nine regions up, quest done, changed pass back down', () => {
  const s = newGame('NINTH-1');
  s.player.hp = 999; s.player.maxHp = 999;
  let guard = 0;
  const stepToward = (tx, ty) => {
    const reg = region(s), p = s.player;
    const foe = foeBeside(s);
    if (foe) { act(s, p.breath >= 2 ? 'push' : 'hold'); return; }
    const path = bfs(reg, p.x, p.y, tx, ty, p.gear.has('ember'));
    assert.ok(path && path.length, `route to ${tx},${ty} in region ${reg.number}`);
    const [nx, ny] = path[0];
    if (nx === p.x && ny === p.y) { interact(s); return; }
    move(s, Math.sign(nx - p.x), Math.sign(ny - p.y));
    p.breath = Math.max(p.breath, 6);
  };
  while (s.phase !== 'ended' && guard++ < 6000) {
    const reg = region(s);
    if (s.phase === 'climb') {
      if (reg.gear) stepToward(reg.gear.x, reg.gear.y);
      else if (reg.objective) {
        if (s.player.x === reg.objective.x && s.player.y === reg.objective.y) interact(s);
        else stepToward(reg.objective.x, reg.objective.y);
      } else if (reg.enemies.some((e) => e.questBeast)) {
        const beast = reg.enemies.find((e) => e.questBeast);
        stepToward(beast.x, beast.y);
      } else stepToward(W - 2, reg.eastY);
    } else {
      stepToward(1, reg.westY);
    }
  }
  assert.equal(s.phase, 'ended');
  assert.equal(s.outcome.won, true, s.outcome.text);
  assert.equal(s.outcome.regionsSeen, 9);
  console.log('   win path turns:', s.turn, 'kills:', s.kills, 'gear:', [...s.player.gear].join(','));
});

function bfs(reg, sx, sy, tx, ty, hasEmber) {
  const key = (x, y) => y * W + x;
  const prev = new Map([[key(sx, sy), null]]);
  const queue = [[sx, sy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) {
      const path = [];
      let cur = key(x, y);
      while (prev.get(cur) !== null && prev.get(cur) !== undefined) {
        path.unshift([cur % W, Math.floor(cur / W)]);
        cur = prev.get(cur);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (prev.has(key(nx, ny))) continue;
      const glyph = tileAt(reg, nx, ny);
      if (glyph === '#' || glyph === 'v') continue;
      if (glyph === '%' && !hasEmber) continue;
      prev.set(key(nx, ny), key(x, y));
      queue.push([nx, ny]);
    }
  }
  return null;
}

console.log(`\n${passed} tests passed`);
