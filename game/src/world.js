// The pass: nine connected regions in a 3x3 climb, one quest per seed.
// Region 1 is the trailhead (bottom-left), region 9 the summit shrine
// (top-right). Doors between neighbours are carved first, decoration
// second, so the pass is always walkable end to end.
import { makeRng } from './rng.js';

export const W = 63;
export const H = 33;
export const REGION_W = 21;
export const REGION_H = 11;

export const REGION_NAMES = [
  'Trailhead Pines', 'Goat Meadow', 'Scree Slope',
  'Frozen Tarn', 'Wind Chapel', 'Raven Roost',
  'Icefall Steps', 'Old Watchtower', 'Summit Shrine',
];

const QUESTS = [
  {
    id: 'relic', name: 'Recover the Sun Relic',
    clue: 'The clue stone reads: "What the shrine keeps, the rope and lantern guard."',
    target: 'the Sun Relic (*) in the Summit Shrine',
  },
  {
    id: 'curse', name: 'Break the Wind Curse',
    clue: 'The clue stone reads: "Ring the chapel bell with the ice axe in hand."',
    target: 'the cursed bell (&) in the Wind Chapel',
  },
  {
    id: 'beast', name: 'Drive Out the Pass Beast',
    clue: 'The clue stone reads: "The beast fears lantern-light and a steady shield."',
    target: 'the Pass Beast (B) at Raven Roost',
  },
];

export const GEAR = {
  rope: { glyph: 'r', name: 'Climbing Rope', desc: 'cross scree (,) safely' },
  lantern: { glyph: 'l', name: 'Storm Lantern', desc: 'ghosts cannot ambush you' },
  axe: { glyph: 'a', name: 'Ice Axe', desc: '+2 damage, climb ice (%)' },
  shield: { glyph: 's', name: 'Oak Shield', desc: 'block 1 damage each hit' },
  boots: { glyph: 'b', name: 'Spiked Boots', desc: 'ice and scree cost no HP' },
  charm: { glyph: 'c', name: 'Ember Charm', desc: 'heal 1 HP every 12 turns' },
};

export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / REGION_W));
  const row = Math.min(2, Math.floor(y / REGION_H));
  // bottom-left is region 1, top-right is region 9
  return (2 - row) * 3 + col + 1;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const grid = Array.from({ length: H }, () => Array(W).fill('#'));
  const quest = QUESTS[seed % QUESTS.length];

  // carve each region as a room with a ragged edge
  for (let r = 0; r < 9; r++) {
    const col = r % 3;
    const row = 2 - Math.floor(r / 3);
    const x0 = col * REGION_W;
    const y0 = row * REGION_H;
    for (let y = y0 + 1; y < y0 + REGION_H - 1; y++) {
      for (let x = x0 + 1; x < x0 + REGION_W - 1; x++) {
        grid[y][x] = '.';
      }
    }
    // scatter theme terrain per region
    const theme = ['T', '"', ',', '~', '+', '^', '%', '=', ':'][r];
    for (let i = 0; i < 16; i++) {
      const x = rng.int(x0 + 2, x0 + REGION_W - 3);
      const y = rng.int(y0 + 2, y0 + REGION_H - 3);
      if (grid[y][x] === '.') grid[y][x] = theme;
    }
    for (let i = 0; i < 7; i++) {
      const x = rng.int(x0 + 2, x0 + REGION_W - 3);
      const y = rng.int(y0 + 2, y0 + REGION_H - 3);
      if (grid[y][x] === '.') grid[y][x] = rng.pick(['.', '.', ':', "'"]);
    }
  }

  // doors: connect the 3x3 in a snake so every region is reachable,
  // plus two rng shortcuts that make route choice a real decision
  const doors = [];
  const carveDoor = (x, y) => { grid[y][x] = '+'; doors.push({ x, y }); };
  for (let row = 0; row < 3; row++) {
    const yMid = row * REGION_H + 5;
    carveDoor(REGION_W - 1, yMid); carveDoor(REGION_W, yMid);
    carveDoor(2 * REGION_W - 1, yMid); carveDoor(2 * REGION_W, yMid);
  }
  for (let col = 0; col < 3; col++) {
    const xMid = col * REGION_W + 10;
    carveDoor(xMid, REGION_H - 1); carveDoor(xMid, REGION_H);
    carveDoor(xMid, 2 * REGION_H - 1); carveDoor(xMid, 2 * REGION_H);
  }
  // keep door approaches clear
  for (const d of doors) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = d.x + dx, y = d.y + dy;
      if (grid[y] && grid[y][x] !== '#' && grid[y][x] !== '+') grid[y][x] = '.';
    }
  }

  const free = (region) => {
    const col = (region - 1) % 3;
    const row = 2 - Math.floor((region - 1) / 3);
    for (let tries = 0; tries < 200; tries++) {
      const x = rng.int(col * REGION_W + 2, col * REGION_W + REGION_W - 3);
      const y = rng.int(row * REGION_H + 2, row * REGION_H + REGION_H - 3);
      if (grid[y][x] === '.') return { x, y };
    }
    return { x: col * REGION_W + 10, y: row * REGION_H + 5 };
  };

  const start = { x: 3, y: H - 4 };
  grid[start.y][start.x] = '.';
  const clueStone = free(2);
  grid[clueStone.y][clueStone.x] = '?';

  // gear is spread so the climb forces detours: rope low, lantern mid,
  // axe high -- exactly the gates the quest clue names
  const gearSpots = [
    ['rope', 2], ['shield', 3], ['lantern', 4],
    ['boots', 5], ['axe', 7], ['charm', 8],
  ].map(([id, region]) => ({ id, ...free(region) }));
  for (const g of gearSpots) grid[g.y][g.x] = GEAR[g.id].glyph;

  const targetRegion = quest.id === 'relic' ? 9 : quest.id === 'curse' ? 5 : 6;
  const target = free(targetRegion);
  grid[target.y][target.x] = quest.id === 'relic' ? '*' : quest.id === 'curse' ? '&' : '.';

  const foods = [2, 5, 8].map((region) => free(region));
  for (const f of foods) grid[f.y][f.x] = 'f';

  return { grid, quest, start, clueStone, gearSpots, target, targetRegion, foods, rng };
}

// The way back is not the way up: once the quest is done an avalanche
// seals two doors, snow covers the low regions and fresh wolves den
// where the meadow was safe. The player must re-route with their gear.
export function changePass(world) {
  const { grid } = world;
  let sealed = 0;
  for (let y = 0; y < H && sealed < 2; y++) {
    for (let x = 0; x < W && sealed < 2; x++) {
      if (grid[y][x] === '+' && regionOf(x, y) >= 5 && (x + y) % 3 === 0) {
        grid[y][x] = 'X'; // avalanche rubble
        sealed++;
      }
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (regionOf(x, y) <= 3 && grid[y][x] === '.') grid[y][x] = ':';
      if (grid[y][x] === '~') grid[y][x] = '%'; // the tarn freezes hard
    }
  }
  return sealed;
}
