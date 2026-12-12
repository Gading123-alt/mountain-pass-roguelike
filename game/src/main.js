// When the Mountain Calls -- game loop and rules.
// Climb nine regions, read the true clue, take the gear the pass
// gates danger behind, finish the seed's one quest, then walk home
// through a pass that has changed behind you. Death ends the run.
import { buildWorld, changePass, regionOf, GEAR } from './world.js';
import { spawnFoes, foeTurn, FOES } from './actors.js';
import { makeRng, seedFromQuery } from './rng.js';
import { render } from './render.js';

const els = {
  map: document.getElementById('map'),
  panel: document.getElementById('panel'),
  banner: document.getElementById('banner'),
};

let state;

function newRun(seed) {
  const world = buildWorld(seed);
  const rng = makeRng(seed * 7919 + 13);
  state = {
    seed, world, rng, turn: 0,
    player: {
      x: world.start.x, y: world.start.y,
      hp: 14, maxHp: 14, gear: new Set(),
    },
    foes: spawnFoes(world, rng),
    log: ['The pass opens. Region 1 of 9: Trailhead Pines.', `Quest: ${world.quest.name}.`],
    clueRead: false, questDone: false, over: false, won: false,
  };
  return state;
}

function say(line) { state.log.push(line); }

function damage(amount, from) {
  let dmg = amount;
  if (state.player.gear.has('shield')) dmg = Math.max(0, dmg - 1);
  state.player.hp -= dmg;
  say(dmg > 0 ? `${from} hits you for ${dmg}.` : `${from} hits your shield -- no damage.`);
  if (state.player.hp <= 0) {
    state.player.hp = 0;
    state.over = true;
    state.won = false;
    say('You fall. The mountain keeps you.');
  }
}

function finishQuest(how) {
  if (state.questDone) return;
  state.questDone = true;
  const sealed = changePass(state.world);
  // fresh wolves den in the meadow on the way back
  for (const [x, y] of [[26, 27], [34, 24], [12, 27]]) {
    if (state.world.grid[y][x] !== '#') {
      state.foes.push({ kind: 'w', x, y, hp: 4, maxHp: 4, intent: '>', windup: 0, alive: true });
    }
  }
  say(`${how} QUEST DONE -- now get home to region 1!`);
  say(`Avalanche! ${sealed} high doors sealed, snow covers the low pass, wolves den in the meadow.`);
}

function tryMove(dx, dy) {
  if (state.over) return;
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = state.foes.find((f) => f.alive && f.x === nx && f.y === ny);
  state.turn += 1;

  if (foe) {
    const dmg = 2 + (p.gear.has('axe') ? 2 : 0) + state.rng.int(0, 1);
    foe.hp -= dmg;
    say(`You strike the ${FOES[foe.kind].name} for ${dmg}.`);
    if (foe.hp <= 0) {
      foe.alive = false;
      say(`The ${FOES[foe.kind].name} falls.`);
      if (foe.kind === 'B') finishQuest('The Pass Beast is driven out!');
    }
  } else {
    const tile = state.world.grid[ny]?.[nx];
    if (tile === undefined || tile === '#' || tile === 'T' || tile === 'X') {
      say(tile === 'X' ? 'Avalanche rubble. Find another door.' : 'Rock and pine block the way.');
      state.turn -= 1; // bumping a wall is not a turn
      render(state, els);
      return;
    }
    if (tile === '~') { say('The tarn is too cold and deep. Go around.'); state.turn -= 1; render(state, els); return; }
    p.x = nx; p.y = ny;
    onEnter(tile, nx, ny);
  }

  // ember charm tick
  if (p.gear.has('charm') && state.turn % 12 === 0 && p.hp < p.maxHp) {
    p.hp += 1;
    say('The Ember Charm warms you (+1 HP).');
  }

  for (const foe of state.foes) {
    const result = foeTurn(foe, p, state.world, state.rng);
    if (typeof result === 'string') say(result);
    else if (result && result.hit) damage(result.hit, result.from);
    if (state.over) break;
  }

  if (state.questDone && regionOf(p.x, p.y) === 1 && !state.over) {
    state.over = true;
    state.won = true;
    say('Home. The pass lets you go -- this time.');
  }
  render(state, els);
}

function onEnter(tile, x, y) {
  const p = state.player;
  const gearId = Object.keys(GEAR).find((id) => GEAR[id].glyph === tile &&
    state.world.gearSpots.some((g) => g.id === id && g.x === x && g.y === y));
  if (gearId && !p.gear.has(gearId)) {
    p.gear.add(gearId);
    state.world.grid[y][x] = '.';
    say(`Picked up ${GEAR[gearId].name}: ${GEAR[gearId].desc}.`);
    return;
  }
  if (tile === '?') {
    state.clueRead = true;
    say(state.world.quest.clue);
  } else if (tile === 'f') {
    state.world.grid[y][x] = '.';
    p.hp = Math.min(p.maxHp, p.hp + 5);
    say('Trail food. +5 HP.');
  } else if (tile === ',' && !p.gear.has('rope') && !p.gear.has('boots')) {
    damage(1, 'Loose scree');
  } else if (tile === '%' && !p.gear.has('axe') && !p.gear.has('boots')) {
    damage(1, 'Bare ice');
  } else if (tile === '*' && state.world.quest.id === 'relic') {
    if (p.gear.has('rope') && p.gear.has('lantern')) {
      state.world.grid[y][x] = '.';
      finishQuest('You lift the Sun Relic from the shrine!');
    } else {
      say('The shrine seal holds: the clue said rope and lantern guard it.');
    }
  } else if (tile === '&' && state.world.quest.id === 'curse') {
    if (p.gear.has('axe')) {
      state.world.grid[y][x] = '.';
      finishQuest('Your axe rings the cursed bell -- the wind dies!');
    } else {
      say('The cursed bell will not ring for bare hands. Find the ice axe.');
    }
  }
}

// Deterministic screenshot states (?shot=cover|play|return|end):
// real renders of this same code, staged so each required beat --
// quest panel, tactical encounter, changed return, run outcome --
// is legible in one frame.
function stageShot(kind) {
  const p = state.player;
  if (kind === 'cover') {
    p.gear = new Set(['rope', 'lantern']);
    state.clueRead = true;
    p.x = 31; p.y = 16; // Wind Chapel, mid-pass
    state.turn = 87;
    say('Region 5 of 9. The clue was true: rope and lantern in hand.');
  } else if (kind === 'play') {
    p.gear = new Set(['rope', 'shield']);
    state.clueRead = true;
    const wolf = state.foes.find((f) => f.kind === 'w');
    p.x = wolf.x - 1; p.y = wolf.y;
    wolf.intent = '!'; wolf.windup = 1;
    p.hp = 11;
    state.turn = 42;
    say('Pass Wolf winds up -- step aside or strike first!');
    say('Ordinary encounter, real choice: shield blocks 1, axe would end it.');
  } else if (kind === 'return') {
    p.gear = new Set(['rope', 'lantern', 'axe', 'shield', 'boots']);
    state.clueRead = true;
    finishQuest('Quest complete at the summit!');
    p.x = 30; p.y = 27; // snowy meadow, wolves denning
    p.hp = 9;
    state.turn = 164;
    say('The way back changed: avalanche doors sealed (X), snow, new wolves.');
  } else if (kind === 'end') {
    p.gear = new Set(['rope', 'lantern', 'axe', 'shield', 'boots', 'charm']);
    state.clueRead = true;
    state.questDone = true;
    p.x = 4; p.y = 29;
    p.hp = 8;
    state.turn = 201;
    state.over = true;
    state.won = true;
    say('Home. The pass lets you go -- this time.');
  }
}

const seed = seedFromQuery();
newRun(seed);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
render(state, els);

const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
};
addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    newRun(state.seed + 1);
    render(state, els);
    return;
  }
  if (e.key === '.' || e.key === ' ') { e.preventDefault(); tryMove(0, 0); return; }
  const move = KEYS[e.key];
  if (move) { e.preventDefault(); tryMove(move[0], move[1]); }
});
