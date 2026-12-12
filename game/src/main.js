// main.js — input, autopilot and staged screenshot scenes.
'use strict';
const bctx = document.getElementById('board').getContext('2d');
let seed = 20261213;
let state = newRun(seed);
let auto = false;
function act(result) { soundFor(result); render(state); }
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (state.encounter && ['1', '2', '3'].includes(k)) { act(chooseEncounter(state, Number(k) - 1)); return; }
  if (k === 'arrowup' || k === 'w') act(movePlayer(state, 0, -1));
  else if (k === 'arrowdown' || k === 's') act(movePlayer(state, 0, 1));
  else if (k === 'arrowleft' || k === 'a') act(movePlayer(state, -1, 0));
  else if (k === 'arrowright' || k === 'd') act(movePlayer(state, 1, 0));
  else return;
  e.preventDefault();
});
document.getElementById('btn-auto').addEventListener('click', () => {
  auto = !auto;
  document.getElementById('btn-auto').textContent = auto ? '⏸ Stop the climb' : '▶ Autopilot the climb';
});
document.getElementById('btn-new').addEventListener('click', () => {
  seed++; state = newRun(seed); auto = false; render(state);
});
setInterval(() => { if (auto && !state.over) act(autopilotStep(state)); }, 130);
function frame(t) {
  drawBoard(bctx, state, t);
  requestAnimationFrame(frame);
}
// Staged scenes: #shot1 early climb with gear, #shot2 an encounter
// choice, #shot3 the changed pass on the way home, #shot4 the end.
const shot = location.hash.match(/shot(\d)/);
if (shot) {
  const stage = Number(shot[1]);
  let guard = 0;
  if (stage === 1) {
    while (!state.over && state.turns < 55 && guard++ < 300) autopilotStep(state);
  } else if (stage === 2) {
    while (!state.over && !state.encounter && guard++ < 400) {
      if (state.encounter) break;
      const before = state.encounter;
      autopilotStep(state);
      if (!before && state.encounter) break;
    }
    // Autopilot resolves encounters instantly; re-open one for the shot
    // by stepping until the next trigger without resolving it.
    guard = 0;
    while (!state.over && !state.encounter && guard++ < 400) {
      const step = bfsStep(state, [[TUNING.cols - 2, 11]]);
      if (!step) break;
      movePlayer(state, step[0], step[1]);
    }
  } else if (stage === 3) {
    while (!state.over && !state.returning && guard++ < 2500) autopilotStep(state);
    guard = 0;
    while (!state.over && state.region > 6 && guard++ < 900) autopilotStep(state);
  } else {
    while (!state.over && guard++ < 4000) autopilotStep(state);
  }
}
render(state);
requestAnimationFrame(frame);
