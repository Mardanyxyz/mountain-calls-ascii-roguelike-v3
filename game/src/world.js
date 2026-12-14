// world.js — the seeded pass: nine connected regions climbing from the
// trailhead (region 1) to the summit shoulder (region 9). Each region is a
// carved ASCII map; altitude decides its hazards, and the return journey
// rewrites every region (ashfall, reversed wind, a blocked old trail).

import { GEAR } from './gear.js';

export const W = 48;
export const H = 19;

const REGION_NAMES = [
  ['Trailhead Pines', 'The First Switchbacks'],
  ['Goat Ledge', 'The Broken Stair'],
  ['The Scree Fan', 'Widow\'s Scree'],
  ['Marmot Meadows', 'The Listening Slope'],
  ['The Black Ice Sheet', 'Glasswater Ice'],
  ['Rookery Crags', 'The Wind Gallery'],
  ['The Dark Cleft', 'Throat of the Mountain'],
  ['The White Silence', 'Cairn Fields'],
  ['Summit Shoulder', 'The Ninth Cairn'],
];

const ENEMY_KINDS = [
  { glyph: 'g', name: 'scree goat', hp: 6, dmg: 2 },
  { glyph: 'm', name: 'marmot brute', hp: 9, dmg: 3 },
  { glyph: 'r', name: 'crag rook', hp: 5, dmg: 2 },
  { glyph: 'w', name: 'wind wisp', hp: 4, dmg: 3 },
];

export function buildPass(rng, quest) {
  const regions = [];
  for (let i = 0; i < 9; i++) regions.push(buildRegion(rng, i, quest));
  return regions;
}

function buildRegion(rng, i, quest) {
  const tiles = [];
  for (let y = 0; y < H; y++) tiles.push(new Array(W).fill('#'));
  // Carve a winding trail band west to east with rocky shoulders.
  let cy = Math.floor(H / 2);
  for (let x = 1; x < W - 1; x++) {
    cy = clamp(cy + rng.int(-1, 1), 4, H - 5);
    const half = rng.int(3, 5);
    for (let y = cy - half; y <= cy + half; y++) {
      if (y > 0 && y < H - 1) tiles[y][x] = '.';
    }
  }
  // Scatter rock teeth and drop edges (void) inside the band.
  for (let n = 0; n < 26; n++) {
    const x = rng.int(3, W - 4), y = rng.int(2, H - 3);
    if (tiles[y][x] === '.') tiles[y][x] = rng.chance(0.45) ? 'v' : '#';
  }
  // Altitude hazards: scree fan (3), black ice (5), dark cleft (7), snow (8-9).
  if (i === 2) paintBand(tiles, rng, 14, 34, ':');
  if (i === 4) paintBand(tiles, rng, 12, 36, '~');
  if (i === 6) paintBand(tiles, rng, 20, 28, '%');
  if (i >= 7) paintBand(tiles, rng, 4, W - 5, '*', 0.35);
  // Exits: west back down, east up to the next region.
  const westY = findFloor(tiles, 2), eastY = findFloor(tiles, W - 3);
  tiles[westY][1] = '<';
  if (i < 8) tiles[eastY][W - 2] = '>';
  const region = {
    index: i, number: i + 1,
    name: rng.pick(REGION_NAMES[i]),
    tiles, westY, eastY,
    wind: i % 2 === 0 ? 1 : -1, // gust direction, flips on the return
    cairn: place(rng, tiles, 6, 12),
    gear: null, enemies: [], objective: null, changed: false,
  };
  for (const [key, g] of Object.entries(GEAR)) {
    if (g.region === i + 1) region.gear = { key, ...place(rng, tiles, 8, 20) };
  }
  const foes = i === 0 ? 1 : rng.int(1, 3);
  for (let n = 0; n < foes; n++) {
    const kind = ENEMY_KINDS[Math.min(ENEMY_KINDS.length - 1, Math.floor(i / 3) + rng.int(0, 1))];
    const spot = place(rng, tiles, 18, W - 8);
    region.enemies.push({ ...kind, maxHp: kind.hp, x: spot.x, y: spot.y, stance: rng.int(0, 2), home: spot });
  }
  if (quest.region === i + 1) {
    region.objective = { ...place(rng, tiles, W - 14, W - 6), glyph: quest.kind === 'relic' ? 'O' : quest.kind === 'curse' ? 'X' : 'A' };
  }
  return region;
}

function paintBand(tiles, rng, x0, x1, glyph, density = 0.85) {
  for (let x = x0; x <= x1; x++)
    for (let y = 1; y < H - 1; y++)
      if (tiles[y][x] === '.' && rng.chance(density)) tiles[y][x] = glyph;
}

function findFloor(tiles, x) {
  for (let d = 0; d < H; d++) {
    const y = Math.floor(H / 2) + (d % 2 ? -Math.ceil(d / 2) : d / 2);
    if (tiles[y] && tiles[y][x] !== '#' && tiles[y][x] !== 'v') return y;
  }
  return Math.floor(H / 2);
}

function place(rng, tiles, x0, x1) {
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.int(x0, x1), y = rng.int(2, H - 3);
    if (tiles[y][x] === '.' || tiles[y][x] === '*') return { x, y };
  }
  return { x: x0, y: Math.floor(H / 2) };
}

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return region.tiles[y][x];
}

export function isWalkable(tile) {
  return tile !== '#' && tile !== 'v';
}

// The return journey: ashfall settles, the wind turns, the old east trail of
// region 4 is buried, and ash wolves hunt the lower pass.
export function changePassForReturn(regions, rng) {
  for (const region of regions) {
    region.changed = true;
    region.wind = -region.wind;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++)
        if (region.tiles[y][x] === '.' && rng.chance(0.5)) region.tiles[y][x] = ',';
    if (region.index === 3) {
      for (let y = 1; y < H - 1; y++)
        if (region.tiles[y][30] !== 'v') region.tiles[y][30] = '#';
      region.tiles[region.westY][30] = ':'; // one scree gap remains
      region.ashNote = 'Avalanche: the old trail is buried. One scree gap remains.';
    }
    if (region.index <= 4) {
      const spot = place(rng, region.tiles, 20, W - 10);
      region.enemies.push({ glyph: 'W', name: 'ash wolf', hp: 7, maxHp: 7, dmg: 3, x: spot.x, y: spot.y, stance: 1, home: spot });
    }
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
