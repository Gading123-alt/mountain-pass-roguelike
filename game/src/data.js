// data.js — nine regions, gear, quests, clues and the deed ledger.
'use strict';
const REGIONS = [
  { name: 'Pinefoot', glyph: '♣', ground: '#12351f', ink: '#7ae08a', hazard: 'wolf' },
  { name: 'The Salt Flats', glyph: '·', ground: '#3a3423', ink: '#e8d9a0', hazard: 'wolf' },
  { name: 'Mirror Ice', glyph: '=', ground: '#16324a', ink: '#aee6ff', hazard: 'ice' },
  { name: 'The Dark Galleries', glyph: '░', ground: '#14101f', ink: '#8a7ab5', hazard: 'dark' },
  { name: 'Ropefall Cliffs', glyph: '^', ground: '#2c2118', ink: '#d9a05e', hazard: 'cliff' },
  { name: 'The Howling Saddle', glyph: '~', ground: '#1c2c3f', ink: '#9fd8ff', hazard: 'wolf' },
  { name: 'Glass Snowfield', glyph: '*', ground: '#22384f', ink: '#ffffff', hazard: 'ice' },
  { name: 'The Bell Stairs', glyph: '≡', ground: '#2a1c3f', ink: '#c9b8ff', hazard: 'cliff' },
  { name: 'Summit of the Star Bell', glyph: '✦', ground: '#10203a', ink: '#ffd97a', hazard: 'dark' },
];
const GEAR = [
  { id: 'crampons', art: '🥾', name: 'Crampons', opens: 'ice', text: 'cross Mirror Ice without sliding' },
  { id: 'lantern', art: '🏮', name: 'Lantern', opens: 'dark', text: 'see in the Dark Galleries' },
  { id: 'rope', art: '🪢', name: 'Rope', opens: 'cliff', text: 'climb Ropefall Cliffs' },
  { id: 'salt', art: '🧂', name: 'Salt pouch', opens: 'wolf', text: 'wolves keep their distance' },
];
const QUESTS = [
  { item: 'Star Bell', clue: 'The clue is true: the Bell hangs where the ninth region thins into stars.' },
  { item: 'Star Bell', clue: 'The clue is true: follow your own footprints home; the pass changed around them.' },
];
const NPCS = [
  { glyph: 'M', name: 'Mira the muleteer', want: 'food' },
  { glyph: 'H', name: 'Old Hask the hermit', want: 'warmth' },
  { glyph: 'P', name: 'Pip the lost courier', want: 'escort' },
];
const TUNING = { cols: 45, rows: 23, tile: 19, startHp: 22, startFood: 7, startWarmth: 12 };
function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
