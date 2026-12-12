// render.js — big readable ASCII, region colour, HUD, deed ledger.
'use strict';
const $ = id => document.getElementById(id);
function drawBoard(ctx, state, t) {
  const T = TUNING.tile, theme = REGIONS[state.region - 1];
  ctx.fillStyle = '#0d1526'; ctx.fillRect(0, 0, 900, 640);
  // Sky band with stars and the summit silhouette.
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, state.returning ? '#2a1c3f' : '#10203a');
  sky.addColorStop(1, theme.ground);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 118);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 137) % 900, sy = (i * 53) % 100;
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t / 900 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0a1220';
  ctx.beginPath(); ctx.moveTo(0, 118);
  for (let x = 0; x <= 900; x += 90) ctx.lineTo(x + 45, 34 + ((x * 7) % 44)), ctx.lineTo(x + 90, 118);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'left';
  ctx.fillText((state.returning ? '↩ RETURN — ' : '') + 'Region ' + state.region + '/9 · ' + theme.name, 18, 40);
  ctx.font = 'italic 16px Georgia'; ctx.fillStyle = '#ffd97a';
  ctx.fillText(state.hasBell ? '🔔 Star Bell carried — get home to ⌂' : 'Quest: the Star Bell waits in region 9', 18, 64);
  const ox = (900 - TUNING.cols * T) / 2, oy = 122;
  ctx.font = 'bold ' + (T - 2) + 'px "Courier New", monospace';
  ctx.textAlign = 'center';
  for (let y = 0; y < TUNING.rows; y++) for (let x = 0; x < TUNING.cols; x++) {
    const tile = state.map[y][x];
    const px = ox + x * T, py = oy + y * T;
    ctx.fillStyle = theme.ground;
    ctx.fillRect(px, py, T, T);
    let glyph = tile, color = theme.ink;
    if (tile === '#') { glyph = '█'; color = '#5a6b85'; }
    else if (tile === '.') { glyph = theme.glyph; color = theme.ink + '55'; }
    else if (tile === '=') { glyph = '='; color = '#aee6ff'; }
    else if (tile === '░') { glyph = '░'; color = '#6b5a9e'; }
    else if (tile === '^') { glyph = '^'; color = '#ffb02e'; }
    else if (tile === '~') { glyph = '~'; color = '#4db8ff'; }
    else if (tile === '◍') { glyph = '◍'; color = '#9a8a7a'; }
    else if (tile === 'g') { glyph = 'g'; color = '#ffd97a'; }
    else if (tile === '>' || tile === '<') { glyph = tile; color = '#4dff88'; }
    else if (tile === '⌂') { glyph = '⌂'; color = '#ffd97a'; }
    ctx.fillStyle = color;
    ctx.fillText(glyph, px + T / 2, py + T - 4);
  }
  // Footprints you left, glowing on the return.
  if (state.returning) {
    ctx.fillStyle = 'rgba(255,217,122,0.8)';
    for (const key of state.footprints) {
      const [fx, fy] = key.split(',').map(Number);
      ctx.beginPath(); ctx.ellipse(ox + fx * T + T / 2, oy + fy * T + T - 4, 4, 2, 0, 0, 7); ctx.fill();
    }
  }
  for (const npc of state.npcs) {
    ctx.fillStyle = '#ffd97a';
    ctx.fillText(npc.glyph, ox + npc.x * T + T / 2, oy + npc.y * T + T - 4);
  }
  for (const c of state.creatures) {
    ctx.fillStyle = '#ff7a8a';
    ctx.fillText('w', ox + c.x * T + T / 2, oy + c.y * T + T - 4);
  }
  const px = ox + state.player.x * T + T / 2, py = oy + state.player.y * T + T / 2;
  const lamp = ctx.createRadialGradient(px, py, 3, px, py, state.gear.includes('lantern') ? 110 : 64);
  lamp.addColorStop(0, 'rgba(255,220,140,0.5)'); lamp.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = lamp; ctx.beginPath(); ctx.arc(px, py, 110, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 21px "Courier New", monospace';
  ctx.fillText('@', px, py + 7);
  ctx.fillStyle = '#bfe3ff'; ctx.font = '15px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('@ you · w wolf · g gear cache · > east gate · < west gate · ' + theme.glyph + ' ' + theme.name
    + (state.returning ? ' · ~ meltwater in your footprints' : ''), 18, 622);
}
function render(state) {
  $('hud-seed').textContent = state.seed;
  $('hud-region').textContent = state.region + ' / 9 · ' + REGIONS[state.region - 1].name;
  $('hud-hp').textContent = state.hp + ' / ' + state.maxHp;
  $('hud-food').textContent = state.food;
  $('hud-warmth').textContent = state.warmth;
  $('hud-turns').textContent = state.turns;
  $('quest').innerHTML = '🔔 <b>Quest:</b> ' + (state.hasBell
    ? 'carry the Star Bell home to ⌂ in Pinefoot.'
    : 'take the Star Bell from region 9, then walk home.')
    + '<br>🧭 <b>Clue:</b> ' + QUESTS[state.returning ? 1 : 0].clue;
  $('gear').innerHTML = GEAR.map(g => {
    const have = state.gear.includes(g.id);
    return (have ? '✅ ' : '⬜ ') + g.art + ' <b>' + g.name + '</b> — ' + g.text;
  }).join('<br>');
  $('deeds').innerHTML = state.deeds.length
    ? state.deeds.map(d => '👣 ' + d).join('<br>')
    : 'No deeds yet. The snow is blank.';
  $('log').textContent = state.log;
  const enc = $('encounter');
  if (state.encounter) {
    enc.style.display = 'block';
    $('enc-title').textContent = state.encounter.title;
    $('enc-text').textContent = state.encounter.text;
    const box = $('enc-choices');
    box.innerHTML = '';
    state.encounter.choices.forEach((choice, i) => {
      const btn = document.createElement('button');
      btn.className = 'choice';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => { soundFor('choose'); chooseEncounter(state, i); render(state); });
      box.appendChild(btn);
    });
  } else enc.style.display = 'none';
  if (state.over) {
    $('banner').style.display = 'block';
    $('banner').textContent = state.won
      ? '🏆 HOME WITH THE STAR BELL — ' + state.turns + ' turns · ' + state.deeds.length + ' deeds remembered'
      : '💀 THE PASS KEEPS YOU — region ' + state.region + ' · ' + state.deeds.length + ' deeds in the snow';
  } else $('banner').style.display = 'none';
}
