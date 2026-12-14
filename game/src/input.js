// input.js — keyboard turns and mouse answers. Arrows/WASD move one tile
// per turn; 1/2/3 answer an encounter; E interacts; R starts a new seed.
// Clicking an encounter option or a neighbouring tile does the same.

export function keyAction(key) {
  const k = key.toLowerCase();
  if (k === 'arrowup' || k === 'w') return { type: 'move', dx: 0, dy: -1 };
  if (k === 'arrowdown' || k === 's') return { type: 'move', dx: 0, dy: 1 };
  if (k === 'arrowleft' || k === 'a') return { type: 'move', dx: -1, dy: 0 };
  if (k === 'arrowright' || k === 'd') return { type: 'move', dx: 1, dy: 0 };
  if (k === '1') return { type: 'act', choice: 'push' };
  if (k === '2') return { type: 'act', choice: 'hold' };
  if (k === '3') return { type: 'act', choice: 'give' };
  if (k === 'e' || k === ' ') return { type: 'interact' };
  if (k === 'r') return { type: 'restart' };
  return null;
}

// Panel option rows (canvas coordinates) for mouse answers.
export function clickAction(x, y, playerTile) {
  if (x > 746) {
    if (y > 300 && y < 345) return { type: 'act', choice: 'push' };
    if (y >= 345 && y < 385) return { type: 'act', choice: 'hold' };
    if (y >= 385 && y < 425) return { type: 'act', choice: 'give' };
    return null;
  }
  const tx = Math.floor((x - 14) / 15), ty = Math.floor((y - 58) / 20);
  const dx = Math.sign(tx - playerTile.x), dy = Math.sign(ty - playerTile.y);
  if (dx || dy) return { type: 'move', dx: Math.abs(tx - playerTile.x) >= Math.abs(ty - playerTile.y) ? dx : 0, dy: Math.abs(tx - playerTile.x) >= Math.abs(ty - playerTile.y) ? 0 : dy };
  return null;
}
