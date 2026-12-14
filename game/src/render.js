// render.js — draws the whole game on one 1280x480 canvas: ASCII map left,
// quest/clue/gear/encounter panel right. Built to stay legible shrunk:
// big bold glyphs, exact numbers in the fight panel, one bright @.

import { W, H } from './world.js';
import { GEAR, GEAR_ORDER } from './gear.js';
import { encounterOptions, stanceOf, STANCE_LINE, adjacent } from './combat.js';
import { region, foeBeside } from './engine.js';
import { objectiveAction } from './quest.js';

export const VIEW_W = 1280;
export const VIEW_H = 480;
const CELL_W = 15, CELL_H = 20, MAP_X = 14, MAP_Y = 58;
const PANEL_X = 752;

const TILE_COLORS = {
  '#': '#4a5a6a', '.': '#8f8574', ':': '#d8a860', '~': '#7fd4e8',
  '%': '#b07fe8', 'v': '#e84a4a', '*': '#e8f2f8', ',': '#9a8f7a',
  '<': '#4ae8c8', '>': '#4ae8c8',
};

export function draw(ctx, state) {
  ctx.fillStyle = '#10151d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(ctx, state);
  drawMap(ctx, state);
  drawPanel(ctx, state);
}

function drawHeader(ctx, state) {
  const reg = region(state), p = state.player;
  ctx.textBaseline = 'top';
  ctx.font = 'bold 24px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#ffd75e';
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 14, 8);
  ctx.font = 'bold 16px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#e8f2f8';
  const phase = state.phase === 'return' ? '  ·  RETURN' : state.phase === 'ended' ? '  ·  RUN OVER' : '';
  ctx.fillText(`seed ${state.seed}   REGION ${reg.number}/9 ${reg.name}   turn ${state.turn}${phase}`, 14, 36);
  ctx.fillStyle = '#ff7a7a';
  ctx.fillText(`HP ${Math.max(0, p.hp)}/${p.maxHp} ${bar(p.hp, p.maxHp)}`, PANEL_X, 8);
  ctx.fillStyle = '#7fd4e8';
  ctx.fillText(`BREATH ${p.breath}/${p.maxBreath} ${bar(p.breath, p.maxBreath)}`, PANEL_X, 32);
}

function bar(v, max) {
  const n = Math.max(0, Math.min(10, Math.round((v / max) * 10)));
  return '[' + '#'.repeat(n) + '-'.repeat(10 - n) + ']';
}

function drawMap(ctx, state) {
  const reg = region(state), p = state.player;
  ctx.font = 'bold 17px ui-monospace, Menlo, Consolas, monospace';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const glyph = reg.tiles[y][x];
      ctx.fillStyle = TILE_COLORS[glyph] || '#8f8574';
      ctx.fillText(glyph, MAP_X + x * CELL_W, MAP_Y + y * CELL_H);
    }
  }
  const put = (x, y, glyph, color, bg) => {
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(MAP_X + x * CELL_W - 1, MAP_Y + y * CELL_H - 1, CELL_W + 2, CELL_H); }
    ctx.fillStyle = color;
    ctx.fillText(glyph, MAP_X + x * CELL_W, MAP_Y + y * CELL_H);
  };
  put(reg.cairn.x, reg.cairn.y, 'n', '#c8b088');
  if (reg.gear) put(reg.gear.x, reg.gear.y, GEAR[reg.gear.key].glyph, '#5ee88a', '#14301c');
  if (reg.objective) put(reg.objective.x, reg.objective.y, reg.objective.glyph, '#ff5ee8', '#33102c');
  for (const foe of reg.enemies) {
    const near = adjacent(p, foe);
    put(foe.x, foe.y, foe.glyph, near ? '#ffffff' : '#ff5e5e', near ? '#7a1414' : null);
  }
  put(p.x, p.y, '@', '#10151d', '#ffd75e');
  ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#9fb4c4';
  ctx.fillText('@ you   # rock   : scree   ~ ice   % dark cleft   v drop   n cairn   < down   > up', MAP_X, MAP_Y + H * CELL_H + 6);
}

function drawPanel(ctx, state) {
  const reg = region(state), p = state.player;
  let y = 58;
  const line = (text, color = '#e8f2f8', size = 15, dy = 20) => {
    ctx.font = `bold ${size}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillStyle = color;
    ctx.fillText(text, PANEL_X, y);
    y += dy;
  };
  line(`QUEST: ${wrap(state.quest.title, 34)[0]}`, '#ffd75e', 16, 21);
  for (const rest of wrap(state.quest.title, 34).slice(1)) line('  ' + rest, '#ffd75e', 16, 21);
  line(state.quest.clue, '#5ee88a', 15, 20);
  line(`Do: ${objectiveAction(state.quest)}`, '#9fb4c4', 14, 19);
  line(`Wind ${reg.wind > 0 ? 'blows east ->' : 'blows <- west'}${reg.changed ? ' (turned!)' : ''} · region ${reg.number} of 9`, '#7fd4e8', 15, 22);
  line('GEAR (found in the pass):', '#ffd75e', 15, 20);
  for (const key of GEAR_ORDER) {
    const g = GEAR[key];
    if (p.gear.has(key)) line(`${g.glyph} ${g.name}: ${g.line}`, '#5ee88a', 13.5, 18);
    else line(`${g.glyph} ${g.name}: region ${g.region} — not yet`, '#5a6a76', 13.5, 18);
  }
  y += 6;
  const foe = foeBeside(state);
  if (state.phase === 'ended' && state.outcome) {
    ctx.fillStyle = state.outcome.won ? '#14301c' : '#3a1010';
    ctx.fillRect(PANEL_X - 6, y - 4, 520, 118);
    line(state.outcome.won ? 'THE MOUNTAIN LETS YOU GO' : 'DEATH ENDS THE RUN', state.outcome.won ? '#5ee88a' : '#ff5e5e', 20, 26);
    for (const l of wrap(state.outcome.text, 38)) line(l, '#e8f2f8', 14, 19);
    line(`turns ${state.outcome.turns} · foes down ${state.outcome.kills} · regions ${state.outcome.regionsSeen}/9`, '#ffd75e', 14, 19);
    line('Press R for a new seed run.', '#9fb4c4', 14, 19);
  } else if (foe) {
    ctx.fillStyle = '#2a1414';
    ctx.fillRect(PANEL_X - 6, y - 4, 520, 168);
    line(`ENCOUNTER: ${foe.glyph} ${foe.name}  HP ${foe.hp}/${foe.maxHp}  dmg ${foe.dmg}`, '#ff7a7a', 17, 23);
    line(`stance: ${STANCE_LINE[stanceOf(foe)]}`, '#ffd75e', 14.5, 20);
    for (const opt of encounterOptions(state, foe)) {
      line(opt.label, opt.ok ? '#ffffff' : '#5a6a76', 16, 19);
      for (const l of wrap(opt.line, 42)) line('   ' + l, opt.ok ? '#c8e8f8' : '#5a6a76', 13.5, 17);
    }
  } else {
    line('Arrows/WASD: move (1 turn each)', '#e8f2f8', 15, 20);
    line('Bump a foe: 1 PUSH · 2 HOLD · 3 GIVE', '#e8f2f8', 15, 20);
    line('E: curse-mark / cairn / rest   R: new run', '#9fb4c4', 14, 20);
    const last = state.log.slice(-3);
    for (const l of last) for (const w of wrap(l, 40)) line(w, '#c8d8e4', 13.5, 18);
  }
  ctx.font = 'bold 12.5px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#7a8a96';
  ctx.fillText('Art: original ASCII glyphs, no external assets. Code: original.', PANEL_X, VIEW_H - 20);
}

export function wrap(text, width) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > width && cur) { lines.push(cur); cur = word; }
    else cur = (cur + ' ' + word).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
