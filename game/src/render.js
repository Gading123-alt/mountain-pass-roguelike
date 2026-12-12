// Rendering: one <pre> for the ASCII pass, one panel that always
// shows seed, region, quest, clue and gear -- the whole run readable
// at a glance, in play and in a screenshot.
import { W, H, REGION_NAMES, regionOf, GEAR } from './world.js';
import { FOES } from './actors.js';

const COLORS = {
  '#': '#5b6b82', '.': '#9fb4c7', ':': '#cfe3f2', "'": '#7e93a8',
  T: '#4fae62', '"': '#8fd07a', ',': '#d8b36a', '~': '#4aa3df',
  '+': '#e8c96a', '^': '#b48ce0', '%': '#bfe9ff', '=': '#a8a29e',
  '*': '#ffd94d', '&': '#ff9d5c', '?': '#7ef0d4', f: '#ff8fa3',
  X: '#e8eef4', '@': '#ffffff',
  w: '#f2f2f2', g: '#ffb35c', h: '#c9b8ff', R: '#ff6b81', B: '#ff4757',
  r: '#ffd94d', l: '#ffe98a', a: '#9be7ff', s: '#d8b36a',
  b: '#9be7ff', c: '#ff9d5c',
};

const esc = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c);

export function render(state, els) {
  const { world, player, foes } = state;
  const foeAt = new Map();
  for (const f of foes) if (f.alive) foeAt.set(`${f.x},${f.y}`, f);

  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let glyph = world.grid[y][x];
      let color = COLORS[glyph] || '#9fb4c7';
      let bg = '';
      const foe = foeAt.get(`${x},${y}`);
      if (foe) {
        glyph = foe.kind;
        color = COLORS[foe.kind];
        if (foe.intent === '!') bg = 'background:#5c1a24;';
      }
      if (x === player.x && y === player.y) {
        glyph = '@';
        color = '#ffffff';
        bg = 'background:#1d4ed8;';
      }
      html += `<span style="color:${color};${bg}">${esc(glyph)}</span>`;
    }
    html += '\n';
  }
  els.map.innerHTML = html;

  const region = regionOf(player.x, player.y);
  const hearts = '♥'.repeat(Math.max(0, player.hp)) +
    '♡'.repeat(Math.max(0, player.maxHp - player.hp));
  const gearList = [...player.gear].map((id) => `${GEAR[id].glyph} ${GEAR[id].name}`).join('<br>') || '(none yet)';
  const near = foes.filter((f) => f.alive &&
    Math.abs(f.x - player.x) + Math.abs(f.y - player.y) <= 9);
  const foeLines = near.map((f) =>
    `<span style="color:${COLORS[f.kind]}">${f.kind}</span> ${FOES[f.kind].name} ` +
    `HP ${f.hp}/${f.maxHp} intent <b>${f.intent}</b>`).join('<br>') || 'none in sight';

  els.panel.innerHTML = `
    <h1>WHEN THE MOUNTAIN CALLS</h1>
    <p class="sub">An ASCII roguelike of one seeded pass</p>
    <p><b>Seed</b> ${state.seed} &nbsp; <b>Turn</b> ${state.turn}</p>
    <p><b>Region</b> ${region} / 9 -- ${REGION_NAMES[region - 1]}</p>
    <p><b>HP</b> <span class="hp">${hearts}</span> ${player.hp}/${player.maxHp}</p>
    <p><b>Quest</b> ${world.quest.name}${state.questDone ? ' -- DONE, get home!' : ''}</p>
    <p><b>Target</b> ${world.quest.target}</p>
    <p class="clue">${state.clueRead ? world.quest.clue : 'Find the clue stone (?) in Goat Meadow.'}</p>
    <h2>Gear carried</h2><p>${gearList}</p>
    <h2>Enemies in sight</h2><p>${foeLines}</p>
    <h2>Log</h2><p class="log">${state.log.slice(-5).join('<br>')}</p>
    <p class="keys">Move: arrows / WASD / HJKL &nbsp; Bump: attack<br>
    . wait &nbsp; R new seed &nbsp; Intent ! = strike next turn</p>
    <p class="credits">Credits: original ASCII art by this game; code split by job (rng/world/actors/render).
    No external assets. Gear gates danger: rope, lantern, axe, shield.</p>`;
  if (state.over) {
    els.banner.textContent = state.won
      ? `🏔 YOU CAME HOME -- quest done in ${state.turn} turns, HP ${player.hp}/${player.maxHp}. Press R for a new pass.`
      : `💀 THE MOUNTAIN KEEPS YOU -- fell in ${REGION_NAMES[region - 1]} on turn ${state.turn}. Press R to climb again.`;
    els.banner.style.display = 'block';
  } else {
    els.banner.style.display = 'none';
  }
}
