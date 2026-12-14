// main.js — browser shell: canvas, keyboard/mouse turns, seed from the URL
// (?seed=NINTH-1), screenshot staging (?shot=encounter). All rules live in
// engine.js; this file only wires input to turns and turns to pixels.

import { newGame, move, act, interact } from './engine.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { keyAction, clickAction } from './input.js';
import { stagedShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'NINTH-1';
let state = params.get('shot') ? stagedShot(params.get('shot'), seed) : newGame(seed);

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function paint() {
  draw(ctx, state);
  const last = state.log[state.log.length - 1] || '';
  status.textContent = `Region ${state.regionIndex + 1} of 9. HP ${state.player.hp}, breath ${state.player.breath}. ${last}`;
}

function apply(action) {
  if (!action) return;
  if (action.type === 'move') move(state, action.dx, action.dy);
  else if (action.type === 'act') act(state, action.choice);
  else if (action.type === 'interact') interact(state);
  else if (action.type === 'restart') state = newGame(seed + '-' + (state.turn + 1));
  paint();
}

addEventListener('keydown', (event) => {
  const action = keyAction(event.key);
  if (action) { event.preventDefault(); apply(action); }
});

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
  apply(clickAction(x, y, state.player));
});

paint();
