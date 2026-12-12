// audio.js — wind, bells and wolf-distance, synthesized live.
'use strict';
let audioCtx = null;
function tone(freq, dur, type, gain) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), amp = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.06, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) { /* the mountain is quiet */ }
}
function soundFor(event) {
  if (event === 'bell') [880, 1174, 1568].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.1), i * 160));
  else if (event === 'encounter') tone(196, 0.35, 'triangle', 0.1);
  else if (event === 'choose') tone(660, 0.14, 'triangle', 0.08);
  else if (event === 'hazard') tone(150, 0.25, 'square', 0.06);
  else if (event === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.11), i * 140));
  else if (event === 'move') tone(300 + Math.random() * 80, 0.05, 'sine', 0.015);
}
