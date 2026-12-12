// Enemies with readable intents: every foe telegraphs its next move
// (! = about to strike, z = asleep, > = charging) so an ordinary
// encounter is a tactical choice -- step aside, strike first, spend a
// turn on the lantern, or run for the door -- never a dice ambush.
export const FOES = {
  w: { name: 'Pass Wolf', hp: 4, dmg: 1, speed: 1, desc: 'circles, then lunges' },
  g: { name: 'Goat Brigand', hp: 6, dmg: 2, speed: 1, desc: 'guards the scree' },
  h: { name: 'Chapel Ghost', hp: 5, dmg: 2, speed: 1, desc: 'only the lantern slows it' },
  R: { name: 'Raven Warden', hp: 8, dmg: 2, speed: 1, desc: 'charges in straight lines' },
  B: { name: 'Pass Beast', hp: 16, dmg: 3, speed: 1, desc: 'the quest itself, if seeded' },
};

export function spawnFoes(world, rng) {
  const plan = [
    ['w', 2], ['w', 3], ['g', 3], ['h', 4], ['g', 5],
    ['R', 6], ['w', 7], ['h', 7], ['R', 8], ['g', 8], ['h', 9],
  ];
  const foes = [];
  const taken = new Set([`${world.start.x},${world.start.y}`]);
  for (const [kind, region] of plan) {
    const col = (region - 1) % 3;
    const row = 2 - Math.floor((region - 1) / 3);
    for (let tries = 0; tries < 200; tries++) {
      const x = rng.int(col * 21 + 2, col * 21 + 18);
      const y = rng.int(row * 11 + 2, row * 11 + 8);
      const key = `${x},${y}`;
      if (world.grid[y][x] === '.' && !taken.has(key)) {
        taken.add(key);
        foes.push({
          kind, x, y, hp: FOES[kind].hp, maxHp: FOES[kind].hp,
          intent: 'z', windup: 0, alive: true,
        });
        break;
      }
    }
  }
  if (world.quest.id === 'beast') {
    foes.push({
      kind: 'B', x: world.target.x, y: world.target.y,
      hp: FOES.B.hp, maxHp: FOES.B.hp, intent: '!', windup: 0, alive: true,
    });
  }
  return foes;
}

const BLOCKED = new Set(['#', 'T', 'X', '~', '?', '&']);

// One enemy turn. Returns log lines; damage is applied by the caller
// so gear (shield, lantern) can modify it in one place.
export function foeTurn(foe, player, world, rng) {
  if (!foe.alive) return null;
  const dx = Math.sign(player.x - foe.x);
  const dy = Math.sign(player.y - foe.y);
  const dist = Math.abs(player.x - foe.x) + Math.abs(player.y - foe.y);
  const spec = FOES[foe.kind];

  if (dist > 9) { foe.intent = 'z'; foe.windup = 0; return null; } // asleep / unaware

  // ghost hesitates in lantern light: a free turn to reposition
  if (foe.kind === 'h' && player.gear.has('lantern') && rng.chance(0.6)) {
    foe.intent = 'z';
    return `${spec.name} shrinks from your lantern.`;
  }

  if (dist === 1) {
    if (foe.windup === 0) {
      foe.windup = 1;
      foe.intent = '!';
      return `${spec.name} winds up -- step aside or strike!`;
    }
    foe.windup = 0;
    foe.intent = '>';
    return { hit: spec.dmg, from: spec.name };
  }

  foe.windup = 0;
  foe.intent = '>';
  // raven warden charges straight; others pick the longer axis first
  const steps = Math.abs(player.x - foe.x) >= Math.abs(player.y - foe.y)
    ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
  for (const [sx, sy] of steps) {
    if (sx === 0 && sy === 0) continue;
    const nx = foe.x + sx, ny = foe.y + sy;
    if (nx === player.x && ny === player.y) continue;
    if (!BLOCKED.has(world.grid[ny][nx])) { foe.x = nx; foe.y = ny; break; }
  }
  return null;
}
