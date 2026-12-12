// engine.js — region generation, gear gates, encounters, deed memory,
// and the changed pass you walk home through.
'use strict';
function newRun(seed) {
  const state = {
    seed, rand: mulberry(seed), region: 1, returning: false,
    hp: TUNING.startHp, maxHp: TUNING.startHp, food: TUNING.startFood,
    warmth: TUNING.startWarmth, turns: 0, gear: [], deeds: [],
    player: { x: 2, y: 11 }, map: [], creatures: [], npcs: [],
    hasBell: false, over: false, won: false, encounter: null,
    log: 'Pinefoot. The snow is blank — for now.', footprints: new Set(),
    visited: new Set([1]),
  };
  enterRegion(state, 1, 'east');
  return state;
}
function enterRegion(state, region, from) {
  state.region = region;
  if (state.turns > 0) state.warmth = Math.min(14, state.warmth + 4);
  state.visited.add(region);
  const { cols, rows } = TUNING;
  const rand = state.rand;
  const map = [];
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) {
      let tile = '.';
      if (x === 0 || y === 0 || x === cols - 1 || y === rows - 1) tile = '#';
      else if (rand() < 0.13) tile = '#';
      else if (rand() < 0.05) tile = '♣';
      row.push(tile);
    }
    map.push(row);
  }
  // Carve a guaranteed winding path west->east so gear, not luck, gates you.
  let y = 11;
  for (let x = 1; x < cols - 1; x++) {
    map[y][x] = '.';
    if (rand() < 0.4) { y = Math.max(2, Math.min(rows - 3, y + (rand() < 0.5 ? -1 : 1))); map[y][x] = '.'; }
  }
  const hazard = REGIONS[region - 1].hazard;
  const hazardTile = { ice: '=', dark: '░', cliff: '^', wolf: '.' }[hazard];
  if (hazard !== 'wolf') {
    for (let i = 0; i < 46; i++) {
      const x = 6 + Math.floor(rand() * (cols - 12)), hy = 2 + Math.floor(rand() * (rows - 4));
      if (map[hy][x] === '.') map[hy][x] = hazardTile;
    }
  }
  // Gear caches: one per region rotation, so every gate has its key nearby.
  const gearHere = GEAR[(region - 1) % GEAR.length];
  if (!state.gear.includes(gearHere.id)) {
    map[3 + Math.floor(rand() * 4)][8 + Math.floor(rand() * 10)] = 'g';
    state.gearSpot = gearHere;
  } else state.gearSpot = null;
  for (let i = 0; i < 3; i++) map[2 + Math.floor(rand() * (rows - 4))][4 + Math.floor(rand() * (cols - 8))] = '🍞';
  map[11][cols - 2] = region === 9 && !state.returning ? '🔔' : '>';
  map[11][1] = state.returning && region === 1 ? '⌂' : '<';
  if (state.returning) {
    // THE CHANGED PASS: meltwater where you walked, rocks where you fought.
    for (const key of state.footprints) {
      const [fx, fy] = key.split(',').map(Number);
      if (map[fy] && map[fy][fx] === '.' && rand() < 0.5) map[fy][fx] = '~';
    }
    for (let i = 0; i < state.deeds.length * 2; i++) {
      const x = 3 + Math.floor(rand() * (cols - 6)), ry = 2 + Math.floor(rand() * (rows - 4));
      if (map[ry][x] === '.') map[ry][x] = '◍';
    }
  }
  state.map = map;
  state.player = from === 'east' ? { x: 2, y: 11 } : { x: cols - 3, y: 11 };
  state.creatures = [];
  const wolves = hazard === 'wolf' ? 4 : 2;
  for (let i = 0; i < wolves; i++) {
    state.creatures.push({ x: 14 + Math.floor(rand() * (cols - 20)), y: 3 + Math.floor(rand() * (rows - 6)), glyph: 'w', hp: 3 });
  }
  const npc = NPCS[(region - 1) % NPCS.length];
  state.npcs = [{ ...npc, x: 12 + Math.floor(rand() * 18), y: 4 + Math.floor(rand() * (rows - 8)) }];
  state.log = (state.returning ? '↩ ' : '') + 'Region ' + region + '/9 — ' + REGIONS[region - 1].name
    + (state.returning ? '. The pass has changed around your footprints.' : '.');
}
function tileAt(state, x, y) {
  return state.map[y] && state.map[y][x];
}
function remember(state, deed) {
  if (!state.deeds.includes(deed)) state.deeds.push(deed);
}
function movePlayer(state, dx, dy) {
  if (state.over || state.encounter) return 'wait';
  const nx = state.player.x + dx, ny = state.player.y + dy;
  const tile = tileAt(state, nx, ny);
  if (tile === undefined || tile === '#' || tile === '♣' || tile === '◍') return 'bump';
  const hazard = REGIONS[state.region - 1].hazard;
  const gearFor = { '=': 'crampons', '░': 'lantern', '^': 'rope' }[tile];
  if (gearFor && !state.gear.includes(gearFor)) {
    state.hp -= 1; state.warmth -= 1;
    state.log = '⚠️ ' + tile + ' without ' + gearFor + ': you slip, scrape, lose 1 HP and 1 warmth. Find the gear cache (g).';
    if (state.hp <= 0) return die(state);
    return 'hazard';
  }
  if (tile === '~') { if (state.turns % 6 === 0) state.warmth -= 1; state.log = '💧 Meltwater in your own footprint. The pass changed here.'; }
  state.player = { x: nx, y: ny };
  state.turns++;
  state.footprints.add(nx + ',' + ny);
  if (state.turns % 30 === 0) { state.food--; state.warmth--; state.log = '🍞 You eat on the move. Food and warmth tick down.'; }
  if (tile === '🍞') { state.map[ny][nx] = '.'; state.food += 2; state.warmth += 1; state.log = '🍞 Trail bread! Food +2, warmth +1.'; }
  if (tile === 'g' && state.gearSpot) {
    state.map[ny][nx] = '.';
    state.gear.push(state.gearSpot.id);
    remember(state, 'took the ' + state.gearSpot.name + ' in ' + REGIONS[state.region - 1].name);
    state.log = state.gearSpot.art + ' ' + state.gearSpot.name + ' — now you can ' + state.gearSpot.text + '.';
    state.gearSpot = null;
  }
  if (tile === '🔔') {
    state.hasBell = true; state.returning = true;
    remember(state, 'rang the Star Bell at the summit');
    state.log = '🔔 THE STAR BELL IS YOURS. Now walk home — the pass remembers everything.';
    enterRegion(state, 9, 'west');
    return 'bell';
  }
  if (tile === '>' && !state.returning) { enterRegion(state, Math.min(9, state.region + 1), 'east'); return 'region'; }
  if (tile === '<' && state.returning) {
    if (state.region === 1) return 'bump';
    enterRegion(state, state.region - 1, 'west');
    return 'region';
  }
  if (tile === '⌂' && state.returning && state.hasBell) {
    state.over = true; state.won = true;
    state.log = '🏆 HOME. The Star Bell rings over Pinefoot; Mira, Hask and Pip tell your deeds back to you.';
    return 'win';
  }
  // NPC encounter: they remember what you did last time.
  const npc = state.npcs.find(n => Math.abs(n.x - nx) + Math.abs(n.y - ny) <= 1);
  if (npc && !npc.met) { npc.met = true; openNpcEncounter(state, npc); return 'encounter'; }
  const wolf = state.creatures.find(c => Math.abs(c.x - nx) + Math.abs(c.y - ny) <= 1);
  if (wolf && !state.gear.includes('salt')) { openWolfEncounter(state, wolf); return 'encounter'; }
  moveCreatures(state);
  if (state.hp <= 0 || state.warmth <= -6) return die(state);
  return 'move';
}
function moveCreatures(state) {
  for (const c of state.creatures) {
    if (state.gear.includes('salt')) continue;
    const dx = Math.sign(state.player.x - c.x), dy = Math.sign(state.player.y - c.y);
    const nx = c.x + (state.rand() < 0.7 ? dx : 0), ny = c.y + (state.rand() < 0.7 ? dy : 0);
    if (tileAt(state, nx, ny) === '.') { c.x = nx; c.y = ny; }
  }
}
function die(state) {
  state.hp = Math.max(0, state.hp); state.over = true;
  state.log = '💀 The pass keeps you. Your footprints fill with snow by morning.';
  return 'dead';
}
function openWolfEncounter(state, wolf) {
  state.encounter = {
    title: '🐺 A WOLF BLOCKS THE PATH',
    text: 'It is thin, polite, and absolutely going to eat you. Tactical choice — gear and food both speak here.',
    choices: [
      { label: '⚔️ Fight it (lose 2-4 HP, gain a deed)', act: s => {
          const hurt = 2 + Math.floor(s.rand() * 3); s.hp -= hurt;
          s.creatures = s.creatures.filter(c => c !== wolf);
          remember(s, 'fought a wolf in ' + REGIONS[s.region - 1].name);
          s.log = '⚔️ You win, bleeding ' + hurt + ' HP. The pass remembers.';
        } },
      { label: '🍞 Throw food (lose 2 food, walk past)', act: s => {
          s.food -= 2; s.creatures = s.creatures.filter(c => c !== wolf);
          remember(s, 'fed a wolf instead of fighting it');
          s.log = '🍞 The wolf eats. You walk. Both of you remember this.';
        } },
      { label: '🏃 Run back (lose 2 warmth)', act: s => {
          s.warmth -= 2; s.player.x = Math.max(2, s.player.x - 3);
          s.log = '🏃 You run. The wolf lets you. This time.';
        } },
    ],
  };
}
function openNpcEncounter(state, npc) {
  const known = state.deeds.length
    ? npc.name + ' squints: "I heard you ' + state.deeds[state.deeds.length - 1] + '."'
    : npc.name + ' has heard nothing of you. Yet.';
  state.encounter = {
    title: npc.glyph + ' ' + npc.name.toUpperCase(),
    text: known + ' They need ' + npc.want + '. What you do here is remembered on the way home.',
    choices: [
      { label: '🤝 Help them (lose 1 food, gain a friend)', act: s => {
          s.food -= 1; s.hp = Math.min(s.maxHp, s.hp + 3);
          remember(s, 'helped ' + npc.name);
          s.log = '🤝 ' + npc.name + ' shares hot tea. +3 HP. A deed is written in snow.';
        } },
      { label: '🗣 Ask the way (gain the true clue)', act: s => {
          remember(s, 'asked ' + npc.name + ' the way');
          s.log = '🗣 "' + QUESTS[s.returning ? 1 : 0].clue + '"';
        } },
      { label: '🚶 Walk on (the pass notes it)', act: s => {
          remember(s, 'walked past ' + npc.name);
          s.log = '🚶 You walk on. Somewhere, a footprint deepens.';
        } },
    ],
  };
}
function chooseEncounter(state, index) {
  if (!state.encounter || !state.encounter.choices[index]) return 'no';
  state.encounter.choices[index].act(state);
  state.encounter = null;
  if (state.hp <= 0) return die(state);
  return 'done';
}
function bfsStep(state, targets) {
  const { cols, rows } = TUNING;
  const prev = new Map([[state.player.y * cols + state.player.x, -1]]);
  const queue = [[state.player.x, state.player.y]];
  const passable = (x, y) => {
    const t = tileAt(state, x, y);
    if (t === undefined || t === '#' || t === '♣' || t === '◍') return false;
    const gearFor = { '=': 'crampons', '░': 'lantern', '^': 'rope' }[t];
    return !gearFor || state.gear.includes(gearFor);
  };
  let found = null;
  for (let head = 0; head < queue.length && !found; head++) {
    const [x, y] = queue[head];
    if (targets.some(([tx, ty]) => tx === x && ty === y) && !(x === state.player.x && y === state.player.y)) { found = [x, y]; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, id = ny * cols + nx;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || prev.has(id) || !passable(nx, ny)) continue;
      prev.set(id, y * cols + x);
      queue.push([nx, ny]);
    }
  }
  if (!found) return null;
  let id = found[1] * cols + found[0];
  const path = [];
  while (id !== -1) { path.push([id % cols, Math.floor(id / cols)]); id = prev.get(id); }
  path.reverse();
  return path[1] ? [path[1][0] - state.player.x, path[1][1] - state.player.y] : null;
}
function autopilotStep(state) {
  if (state.over) return 'over';
  if (state.encounter) {
    const wolf = state.encounter.title.includes('WOLF');
    return chooseEncounter(state, wolf ? (state.hp > 9 ? 0 : 1) : 0);
  }
  const targets = [];
  if (state.gearSpot) {
    for (let y = 0; y < TUNING.rows; y++) for (let x = 0; x < TUNING.cols; x++)
      if (state.map[y][x] === 'g') targets.push([x, y]);
  }
  targets.push(state.returning ? [1, 11] : [TUNING.cols - 2, 11]);
  const step = bfsStep(state, targets);
  if (step) return movePlayer(state, step[0], step[1]);
  // No gear-safe route: push east and pay the hazard price.
  return movePlayer(state, state.returning ? -1 : 1, 0);
}
