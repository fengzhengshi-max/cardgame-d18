// Renderer: turns duel state into the table you see. Pure DOM + CSS —
// cards are elements with suit colour, glyph, cost, attack and health,
// so every value is readable without zooming.

import { SUITS } from './cards.js';
import { boardPower } from './engine.js';
import { wardenIntent } from './ai.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};

export function cardFace(inst, opts = {}) {
  const c = inst.card ?? inst;
  const suit = SUITS[c.suit];
  const card = el('div', `card suit-${c.suit}${opts.cls ? ' ' + opts.cls : ''}`);
  card.style.setProperty('--suit', suit.color);
  card.style.setProperty('--deep', suit.deep);
  card.dataset.uid = inst.uid ?? '';

  const top = el('div', 'card-top');
  top.append(el('span', 'cost', String(c.cost)), el('span', 'card-name', c.name));
  card.append(top);
  card.append(el('div', 'card-art', suit.glyph));
  card.append(el('div', 'card-suit', `${suit.name} · ${c.kind === 'creature' ? 'Creature' : 'Spell'}`));
  card.append(el('div', 'card-text', c.text));
  if (c.kind === 'creature') {
    const hp = opts.hp ?? c.hp;
    const atk = c.atk + (opts.atkBonus ?? 0);
    const stats = el('div', 'card-stats');
    stats.append(el('span', 'atk', `⚔ ${atk}`), el('span', `hp${hp < c.hp ? ' hurt' : ''}`, `♥ ${hp}`));
    if (c.guard) stats.append(el('span', 'tag', 'GUARD'));
    if (c.rush) stats.append(el('span', 'tag', 'RUSH'));
    card.append(stats);
  } else {
    card.append(el('div', 'card-stats spell', '✦ cast'));
  }
  if (opts.key != null) card.append(el('div', 'key-hint', String(opts.key)));
  return card;
}

function cardBack() {
  const back = el('div', 'card back');
  back.append(el('div', 'back-glyph', '◆'));
  return back;
}

function laneRow(who, side, state) {
  const row = el('div', `lanes ${side}`);
  who.lanes.forEach((creature, i) => {
    const lane = el('div', `lane${creature ? ' filled' : ''}`);
    lane.dataset.side = side; lane.dataset.lane = i;
    if (creature) {
      const face = cardFace(creature, { hp: creature.hp, atkBonus: creature.atkBonus, cls: 'on-table' });
      if (creature.ready && side === 'player' && state.phase === 'play') face.classList.add('ready');
      if (creature.justPlayed) face.classList.add('just-played');
      lane.append(face);
    } else {
      lane.append(el('div', 'lane-empty', side === 'player' ? 'lane' : '·'));
    }
    row.append(lane);
  });
  return row;
}

function duelistBar(who, side, state) {
  const bar = el('div', `duelist ${side}`);
  const portrait = el('div', 'portrait', side === 'player' ? '☀' : '☾');
  const info = el('div', 'duelist-info');
  info.append(el('div', 'duelist-name', who.name));
  const life = el('div', 'life-row');
  life.append(el('span', 'life', `♥ ${Math.max(0, who.life)} / 30`));
  if (who.ward > 0) life.append(el('span', 'ward', `⛨ ward ${who.ward}`));
  life.append(el('span', 'deck-count', `deck ${who.deck.length}`));
  life.append(el('span', 'power', `board ⚔ ${boardPower(who)}`));
  info.append(life);
  const hpBar = el('div', 'hp-bar');
  const fill = el('div', 'hp-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (who.life / 30) * 100))}%`;
  hpBar.append(fill);
  info.append(hpBar);
  bar.append(portrait, info);
  if (side === 'player') {
    const energy = el('div', 'energy');
    energy.append(el('div', 'energy-label', `ENERGY ${who.energy}/${who.maxEnergy}`));
    const pips = el('div', 'pips');
    for (let i = 0; i < 6; i++) pips.append(el('span', `pip${i < who.energy ? ' on' : i < who.maxEnergy ? ' spent' : ''}`, '◆'));
    energy.append(pips);
    bar.append(energy);
  } else {
    const intent = wardenIntent(state);
    const box = el('div', 'intent');
    box.append(el('div', 'intent-label', 'WARDEN INTENT'), el('div', 'intent-text', `${intent.icon} ${intent.label}`));
    bar.append(box);
  }
  return bar;
}

export function renderTable(root, state, ui) {
  root.replaceChildren();
  const table = el('div', 'table');

  table.append(duelistBar(state.warden, 'warden', state));
  const wardenHand = el('div', 'hand warden-hand');
  state.warden.hand.forEach(() => wardenHand.append(cardBack()));
  wardenHand.append(el('div', 'hand-count', `Warden hand: ${state.warden.hand.length}`));
  table.append(wardenHand);
  table.append(laneRow(state.warden, 'warden', state));

  const middle = el('div', 'middle');
  const banner = el('div', 'banner', state.phase === 'play' ? `— Turn ${state.turn}: your move —` : state.phase === 'warden' ? '— The Ash Warden moves —' : '');
  const logBox = el('div', 'log');
  state.log.slice(0, 3).forEach((line) => logBox.append(el('div', 'log-line', line)));
  middle.append(banner, logBox);
  table.append(middle);

  table.append(laneRow(state.player, 'player', state));
  table.append(duelistBar(state.player, 'player', state));

  const hand = el('div', 'hand player-hand');
  state.player.hand.forEach((inst, i) => {
    const playable = state.phase === 'play' && inst.card.cost <= state.player.energy
      && (inst.card.kind !== 'creature' || state.player.lanes.some((l) => l === null));
    const face = cardFace(inst, { key: i + 1, cls: playable ? 'playable' : 'dim' });
    if (ui.selected === i) face.classList.add('selected');
    face.dataset.handIndex = i;
    face.title = `${inst.card.name} — click or press ${i + 1} to play`;
    hand.append(face);
  });
  table.append(hand);

  const controls = el('div', 'controls');
  const endBtn = el('button', 'end-turn', 'End Turn ⏎');
  endBtn.id = 'end-turn';
  endBtn.disabled = state.phase !== 'play';
  const hint = el('div', 'hint', 'Click a glowing card (or keys 1–8) to play · Enter ends turn · R restarts · H help');
  controls.append(hint, endBtn);
  table.append(controls);

  root.append(table);
}

export function renderTitle(root) {
  root.replaceChildren();
  const screen = el('div', 'screen title-screen');
  screen.append(el('div', 'title-glyphs', '◆ ● ■ ▲'));
  screen.append(el('h1', 'game-title', 'EMBERFALL DUELS'));
  screen.append(el('p', 'subtitle', 'A card duel against the Ash Warden — four suits, three lanes, thirty life.'));
  const suits = el('div', 'suit-legend');
  for (const suit of Object.values(SUITS)) {
    const chip = el('div', 'suit-chip', `${suit.glyph} ${suit.name} — ${suit.job}`);
    chip.style.setProperty('--suit', suit.color);
    suits.append(chip);
  }
  screen.append(suits);
  screen.append(el('p', 'how', 'Play creatures into lanes and cast spells with energy. End your turn and your ready creatures strike: Guards intercept, lane-mates trade, empty lanes mean the Warden takes it. The Warden telegraphs its intent — read it, counter it, burn it down to 0 before it does the same to you.'));
  const btn = el('button', 'big-btn', '▶  Start Duel');
  btn.id = 'start-btn';
  screen.append(btn);
  screen.append(el('p', 'keys', 'Mouse: click cards · Keyboard: 1–8 play · Enter end turn · R restart'));
  root.append(screen);
}

export function renderEnd(root, state) {
  root.replaceChildren();
  const won = state.phase === 'won';
  const screen = el('div', `screen end-screen ${won ? 'won' : 'lost'}`);
  screen.append(el('div', 'end-glyph', won ? '☀' : '☾'));
  screen.append(el('h1', 'game-title', won ? 'VICTORY!' : 'DEFEAT'));
  screen.append(el('p', 'subtitle', won
    ? `The Ash Warden crumbles to cinders on turn ${state.turn}. Your ember burns on.`
    : `Your ember gutters out on turn ${state.turn}. The Warden keeps the ash.`));
  const score = el('div', 'final-score');
  score.append(
    el('span', '', `You ♥ ${Math.max(0, state.player.life)}`),
    el('span', 'vs', '—'),
    el('span', '', `Ash Warden ♥ ${Math.max(0, state.warden.life)}`),
  );
  screen.append(score);
  const btn = el('button', 'big-btn', '↻  Duel Again');
  btn.id = 'again-btn';
  screen.append(btn);
  screen.append(el('p', 'keys', 'Press R or Enter to duel again'));
  root.append(screen);
}

export function renderHelp(root) {
  const overlay = el('div', 'help-overlay');
  overlay.id = 'help';
  const box = el('div', 'help-box');
  box.append(el('h2', '', 'How to duel'));
  const lines = [
    '◆ Ember burns: rush creatures and direct damage.  ● Tide flows: draw, heal, Guard.',
    '■ Stone holds: huge Guards and ward.  ▲ Gale dances: free draw, chain bonuses, rally.',
    'Energy grows by 1 each turn (max 6). Creatures wait a turn unless they have Rush.',
    'Ending your turn strikes with every ready creature. Enemy Guards intercept first,',
    'then the creature in the same lane trades blows, otherwise the duelist takes it.',
    'Chain: Gale Dancer gains +2 ATK if another Gale card was played this turn.',
    'Watch the Warden Intent box — it tells you what is coming. Press H to close.',
  ];
  lines.forEach((l) => box.append(el('p', '', l)));
  overlay.append(box);
  root.append(overlay);
}
