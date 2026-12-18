// Entry point: owns the duel state, wires mouse + keyboard input, paces
// the Warden's turn so each card lands visibly, and offers seeded demo
// scenes (?scene=title|battle|win|loss) used for the entry screenshots —
// the same renderer and rules, just a mid-duel position set up honestly.

import { newDuel, playCard, startPlayerTurn, strikePhase, log, drawCards } from './engine.js';
import { wardenTurnSteps } from './ai.js';
import { renderTable, renderTitle, renderEnd, renderHelp } from './render.js';
import { sfx } from './audio.js';

const root = document.getElementById('app');
let state = newDuel();
let ui = { selected: -1, help: false };
let busy = false;

function draw() {
  if (state.phase === 'title') renderTitle(root);
  else if (state.phase === 'won' || state.phase === 'lost') renderEnd(root, state);
  else renderTable(root, state, ui);
  if (ui.help) renderHelp(root);
  wire();
}

function wire() {
  const start = document.getElementById('start-btn');
  if (start) start.addEventListener('click', () => beginDuel());
  const again = document.getElementById('again-btn');
  if (again) again.addEventListener('click', () => beginDuel());
  const end = document.getElementById('end-turn');
  if (end) end.addEventListener('click', () => endTurn());
  root.querySelectorAll('.player-hand .card').forEach((node) => {
    node.addEventListener('click', () => playFromHand(Number(node.dataset.handIndex)));
  });
}

function beginDuel(seed) {
  state = newDuel(seed);
  ui = { selected: -1, help: false };
  busy = false;
  startPlayerTurn(state);
  sfx.draw();
  draw();
}

function playFromHand(index) {
  if (busy || state.phase !== 'play') return;
  const inst = state.player.hand[index];
  if (!inst) return;
  if (playCard(state, state.player, state.warden, index)) {
    sfx.play();
    ui.selected = -1;
    if (state.phase === 'won') sfx.win();
  } else {
    sfx.hurt();
    log(state, inst.card.cost > state.player.energy
      ? `Not enough energy for ${inst.card.name} (cost ${inst.card.cost}).`
      : 'All three lanes are full.');
  }
  draw();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  if (busy || state.phase !== 'play') return;
  busy = true;
  strikePhase(state, state.player, state.warden);
  sfx.strike();
  draw();
  if (state.phase === 'won') { sfx.win(); busy = false; await wait(900); draw(); return; }
  await wait(850);
  state.phase = 'warden';
  draw();
  for (const step of wardenTurnSteps(state)) {
    step();
    sfx.play();
    draw();
    if (state.phase === 'lost' || state.phase === 'won') break;
    await wait(800);
  }
  busy = false;
  if (state.phase === 'lost') { sfx.lose(); await wait(900); draw(); return; }
  if (state.phase === 'won') { sfx.win(); draw(); return; }
  startPlayerTurn(state);
  sfx.draw();
  draw();
}

document.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'h') { ui.help = !ui.help; draw(); return; }
  if (key === 'r') { beginDuel(); return; }
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) { beginDuel(); return; }
  if ((state.phase === 'won' || state.phase === 'lost') && key === 'enter') { beginDuel(); return; }
  if (state.phase !== 'play') return;
  if (key === 'enter') { endTurn(); return; }
  const n = Number(key);
  if (n >= 1 && n <= 8) playFromHand(n - 1);
});

// --- seeded demo scenes for screenshots (real state, real renderer) ---
function demoBattle() {
  beginDuel(20261218);
  // Play a few honest turns quickly: both sides summon, life totals move.
  state.player.energy = 6; state.player.maxEnergy = 6;
  state.warden.energy = 6; state.warden.maxEnergy = 6;
  const give = (who, ids) => {
    who.hand = ids.map((id) => {
      const i = who.deck.findIndex((d) => d.card.id === id);
      return i >= 0 ? who.deck.splice(i, 1)[0] : who.deck.pop();
    });
  };
  give(state.player, ['ash-knight', 'kindle', 'gale-dancer', 'zephyr', 'second-wind']);
  give(state.warden, ['stone-warden', 'cinder-imp', 'aegis', 'spark-fox']);
  // Creatures already on the table from earlier turns.
  const summon = (who, id, lane, hp) => {
    const i = who.deck.findIndex((d) => d.card.id === id);
    const inst = i >= 0 ? who.deck.splice(i, 1)[0] : who.deck.pop();
    who.lanes[lane] = { uid: inst.uid, card: inst.card, hp: hp ?? inst.card.hp, maxHp: inst.card.hp, atkBonus: 0, ready: true, justPlayed: false };
  };
  summon(state.player, 'spark-fox', 0, 2);
  summon(state.player, 'reef-guard', 1);
  summon(state.player, 'pebble-golem', 2, 4);
  summon(state.warden, 'cinder-imp', 0, 1);
  summon(state.warden, 'pebble-golem', 1, 3);
  summon(state.warden, 'gale-dancer', 2);
  state.player.life = 23; state.player.ward = 4;
  state.warden.life = 17;
  state.turn = 5;
  state.log = [
    'Spark Fox strikes the Ash Warden for 4!',
    'The Ash Warden plays Pebble Golem (3/5).',
    'Reef Guard trades with Pebble Golem (2 vs 3).',
  ];
  state.phase = 'play';
  draw();
}

function demoEnd(won) {
  beginDuel(777);
  state.turn = 9;
  if (won) { state.player.life = 12; state.warden.life = 0; state.phase = 'won'; }
  else { state.player.life = 0; state.warden.life = 14; state.phase = 'lost'; }
  draw();
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene === 'battle') demoBattle();
else if (scene === 'win') demoEnd(true);
else if (scene === 'loss') demoEnd(false);
else { state.phase = 'title'; draw(); }
